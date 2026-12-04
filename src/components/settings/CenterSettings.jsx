import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { getCenterSettings, regenerateMyCenterCode, setSelfRegistration, updateCenterSettings } from "@/api/account";
import { getCenters } from "@/api/centers";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import Icon from "@/components/Icon";
import SelectField from "@/components/SelectField";
import { ErrorState, LoadingView } from "@/components/StateViews";
import SwitchRow from "@/components/SwitchRow";
import TextField from "@/components/TextField";
import { useApi } from "@/hooks/useApi";
import { setAppCalendar } from "@/lib/appCalendar";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { WEEKDAYS } from "@/lib/planSchedule";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius, spacing } from "@/theme";

// إعدادات المركز: لمدير المركز مركزه، ولمسؤول المنصة أي مركز يختاره.
export default function CenterSettings({ isAdmin }) {
  const colors = useColors();
  const styles = useStyles();
  const [centerId, setCenterId] = useState("");
  const [form, setForm] = useState(null);
  const [code, setCode] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busyCode, setBusyCode] = useState(false);
  const toast = useToast();

  const { data: centers } = useApi(getCenters, [], { enabled: isAdmin, fallbackError: "" });

  useEffect(() => {
    if (isAdmin && !centerId && centers?.length) setCenterId(String(centers[0].centerId));
  }, [isAdmin, centerId, centers]);

  const target = isAdmin ? centerId : undefined;
  const ready = !isAdmin || Boolean(centerId);

  const { data, error: loadError, loading, reload } = useApi(() => getCenterSettings(target), [target], {
    enabled: ready,
    fallbackError: "تعذّر تحميل إعدادات المركز.",
  });

  useEffect(() => {
    if (!data) return;
    setForm({
      centerName: data.centerName ?? "",
      phone: data.phone ?? "",
      address: data.address ?? "",
      defaultDays: String(data.defaultDays ?? "").split(",").filter(Boolean).map(Number),
      // لا أثر له في النظام فلا يظهر؛ نعيد القيمة المخزّنة كما هي لأن الخادم يطلبها.
      lateAfterMinutes: Number(data.lateAfterMinutes ?? 10),
      excusedCountsAsAttended: Boolean(data.excusedCountsAsAttended),
      leaderboardEnabled: data.leaderboardEnabled !== false,
      // null من الخادم = يتبع تقويم المنصّة
      calendar: data.calendar === "hijri" || data.calendar === "gregorian" ? data.calendar : "platform",
    });
    setCode({ centerCode: data.centerCode, codeEnabled: data.codeEnabled });
  }, [data]);

  const centerOptions = useMemo(
    () => (centers ?? []).map((c) => ({ value: String(c.centerId), label: c.centerName })),
    [centers],
  );

  const set = (name) => (value) => setForm((cur) => ({ ...cur, [name]: value }));
  const toggleDay = (day) =>
    setForm((cur) => ({
      ...cur,
      defaultDays: cur.defaultDays.includes(day)
        ? cur.defaultDays.filter((d) => d !== day)
        : [...cur.defaultDays, day].sort(),
    }));

  async function save() {
    toast.error("");
    toast.success("");
    if (!form.centerName.trim()) return toast.error("اسم المركز مطلوب.");
    if (!form.defaultDays.length) return toast.error("اختر يوماً واحداً على الأقل للحلقات.");

    setSaving(true);
    try {
      const saved = await updateCenterSettings(
        {
          centerName: form.centerName.trim(),
          phone: form.phone.trim() || null,
          address: form.address.trim() || null,
          defaultDays: form.defaultDays.join(","),
          lateAfterMinutes: form.lateAfterMinutes,
          excusedCountsAsAttended: form.excusedCountsAsAttended,
          // يجب إرساله دائماً: غيابه يجعل الخادم يعيده "مفعّلاً" فيلغي اختيار الويب.
          leaderboardEnabled: form.leaderboardEnabled,
          calendar: form.calendar,
        },
        target,
      );
      // مسؤول المركز يرى أثر اختياره فوراً؛ مدير المنصّة يعدّل مركزاً غير مركزه.
      if (!isAdmin && saved) setAppCalendar(saved.calendar ?? saved.platformCalendar);
      toast.success("تم حفظ إعدادات المركز.");
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function toggleRegistration(enabled) {
    toast.error("");
    toast.success("");
    setBusyCode(true);
    try {
      await setSelfRegistration(enabled, target);
      setCode((cur) => ({ ...cur, codeEnabled: enabled }));
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setBusyCode(false);
    }
  }

  function askRegenerate() {
    Alert.alert("توليد رمز جديد", "الرمز القديم لن يعمل في التسجيل بعد ذلك. متابعة؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "توليد",
        style: "destructive",
        onPress: async () => {
          toast.error("");
          toast.success("");
          setBusyCode(true);
          try {
            const res = await regenerateMyCenterCode(target);
            setCode((cur) => ({ ...cur, centerCode: res.centerCode }));
            toast.success("تم توليد رمز جديد. الرمز القديم لم يعد يعمل.");
          } catch (e) {
            toast.error(apiErrorMessage(e));
          } finally {
            setBusyCode(false);
          }
        },
      },
    ]);
  }

  return (
    <View style={{ gap: spacing.lg }}>
      {isAdmin ? (
        <Card title="اختر المركز" icon="center">
          <SelectField
            value={centerId}
            options={centerOptions}
            onChange={setCenterId}
            searchable
            placeholder={centerOptions.length ? "اختر المركز" : "لا توجد مراكز"}
          />
        </Card>
      ) : null}

      {!ready ? null : loading && !form ? (
        <LoadingView />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={reload} />
      ) : form ? (
        <>
          <Card title="رمز الانضمام" hint="يستخدمه الطالب لإنشاء حسابه في هذا المركز." icon="key">
            <View style={styles.codeBox}>
              <Icon name="key" size={16} color={code?.codeEnabled ? colors.primary : colors.textFaint} />
              <AppText selectable style={[styles.code, !code?.codeEnabled && styles.codeOff]}>
                {code?.centerCode ?? "—"}
              </AppText>
            </View>
            <AppText variant="micro" color={colors.textFaint} style={{ marginTop: 6 }}>
              اضغط مطولاً على الرمز لنسخه.
            </AppText>
            <SwitchRow
              label="التسجيل الذاتي"
              hint="عند إيقافه لا يستطيع الطلاب إنشاء حساب بالرمز."
              value={code?.codeEnabled}
              onValueChange={toggleRegistration}
              disabled={busyCode}
              style={{ marginTop: spacing.md }}
            />
            <Button
              title="توليد رمز جديد"
              icon="refresh"
              tone="ghost"
              size="sm"
              loading={busyCode}
              onPress={askRegenerate}
              style={{ marginTop: spacing.md }}
            />
          </Card>

          <Card title="بيانات المركز" icon="center">
            <View style={{ gap: spacing.md }}>
              <TextField label="اسم المركز" value={form.centerName} onChangeText={set("centerName")} maxLength={100} />
              <TextField label="هاتف المركز" icon="phone" value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" maxLength={20} />
              <TextField label="العنوان" value={form.address} onChangeText={set("address")} maxLength={200} multiline />
            </View>
          </Card>

          <Card title="أيام الحلقات" hint="الأيام الافتراضية لكل حلقة جديدة، ولكل حلقة بعدها أيامها الخاصة." icon="attendance">
            <View style={{ gap: spacing.md }}>
              <View>
                <AppText variant="bodyBold" style={{ marginBottom: 6 }}>
                  أيام الدراسة
                </AppText>
                <View style={styles.days}>
                  {WEEKDAYS.map((day, index) => {
                    const active = form.defaultDays.includes(index);
                    return (
                      <Pressable
                        key={day}
                        onPress={() => toggleDay(index)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: active }}
                        accessibilityLabel={day}
                        style={[styles.day, active && styles.dayActive]}
                      >
                        <AppText variant="micro" color={active ? colors.onPrimary : colors.textMuted}>
                          {day}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              <SwitchRow
                label="احتساب المستأذن حاضراً"
                hint="يُحسب المستأذن حاضراً في نقاط قائمة المتميّزين."
                value={form.excusedCountsAsAttended}
                onValueChange={set("excusedCountsAsAttended")}
              />
              <SwitchRow
                label="إظهار قائمة المتميّزين"
                hint="أفضل خمسة طلاب في كل حلقة، تظهر في الصفحة الرئيسية للمعلمين والطلاب."
                value={form.leaderboardEnabled}
                onValueChange={set("leaderboardEnabled")}
              />
            </View>
          </Card>

          <Card
            title="التقويم"
            hint="تقويم عرض التواريخ وحدود أشهر التقارير لحلقات هذا المركز."
            icon="calendar"
          >
            <Chips
              options={[
                { value: "platform", label: `المنصة (${data?.platformCalendar === "hijri" ? "هجري" : "ميلادي"})` },
                { value: "gregorian", label: "ميلادي" },
                { value: "hijri", label: "هجري" },
              ]}
              value={form.calendar}
              onChange={set("calendar")}
              variant="segmented"
              size="sm"
            />
          </Card>

          <Button title="حفظ إعدادات المركز" icon="check" loading={saving} onPress={save} />
        </>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  codeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.emerald50,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.borderAccent,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  code: { fontFamily: fonts.extrabold, fontSize: 20, letterSpacing: 4, color: colors.primaryText },
  codeOff: { color: colors.textFaint, textDecorationLine: "line-through" },
  days: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  day: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dayActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  row: { flexDirection: "row", gap: spacing.sm },
}));
