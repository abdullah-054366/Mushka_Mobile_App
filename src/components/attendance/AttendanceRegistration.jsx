import { useEffect, useMemo, useState } from "react";
import { useRefocus } from "@/hooks/useRefocus";
import { useAppCalendar } from "@/lib/appCalendar";
import { Alert, Pressable, View } from "react-native";
import { getAttendance, getAttendanceHalaqas, getStudentsByHalaqa, saveAttendance } from "@/api/attendance";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import AttendanceRow from "@/components/attendance/AttendanceRow";
import RollCall from "@/components/attendance/RollCall";
import Icon from "@/components/Icon";
import ProgressBar from "@/components/ProgressBar";
import Screen from "@/components/Screen";
import SelectField from "@/components/SelectField";
import { EmptyState, LoadingView } from "@/components/StateViews";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { ATTENDANCE_STATUSES, asList, statusTone } from "@/lib/attendance";
import DateField, { formatShortDate } from "@/components/DateField";
import { parseDays } from "@/components/DaysPicker";
import Notice from "@/components/Notice";
import TextField from "@/components/TextField";
import { todayISO } from "@/lib/format";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const WEEKDAY_NAMES = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

// تسجيل الحضور لحلقة في يوم محدد (مطابق لصفحة الويب AttendanceRegistration).
export default function AttendanceRegistration() {
  useAppCalendar(); // تواريخ الحضور بتقويم المركز
  const colors = useColors();
  const styles = useStyles();
  const today = todayISO();
  const [halaqas, setHalaqas] = useState([]);
  const [halaqaId, setHalaqaId] = useState("");
  const [date, setDate] = useState(today);
  const [offDayReason, setOffDayReason] = useState("");
  const [students, setStudents] = useState([]);
  const [statusBy, setStatusBy] = useState({});
  const [notesBy, setNotesBy] = useState({});
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const toast = useToast();
  const [tick, setTick] = useState(0);
  const [callOpen, setCallOpen] = useState(false);
  const [callIndex, setCallIndex] = useState(0);
  const [openNote, setOpenNote] = useState(null);

  async function loadHalaqas() {
    setLoadingOptions(true);
    try {
      const list = asList(await getAttendanceHalaqas());
      setHalaqas(list);
      setHalaqaId((cur) => (list.some((h) => String(h.halaqaId) === cur) ? cur : list[0] ? String(list[0].halaqaId) : ""));
    } catch (e) {
      toast.error(apiErrorMessage(e, "تعذّر تحميل الحلقات المسموح بها لحسابك."));
    } finally {
      setLoadingOptions(false);
    }
  }

  useEffect(() => {
    loadHalaqas();
  }, []);

  // حلقة أُضيفت أو عُدّلت في تبويب آخر تظهر عند العودة هنا.
  useRefocus(loadHalaqas);

  // طلاب الحلقة + حضور هذا اليوم فقط.
  useEffect(() => {
    let alive = true;
    if (!halaqaId || !date) {
      setStudents([]);
      setStatusBy({});
      setNotesBy({});
      setDirty(false);
      return undefined;
    }
    setLoadingStudents(true);
    setLoadFailed(false);
    Promise.all([getStudentsByHalaqa(halaqaId), getAttendance({ halaqaId, from: date, to: date })])
      .then(([roster, attendance]) => {
        if (!alive) return;
        const existing = asList(attendance).filter(
          (r) => String(r.halaqaId) === halaqaId && String(r.attendanceDate).slice(0, 10) === date,
        );
        setStudents(asList(roster));
        setStatusBy(Object.fromEntries(existing.map((r) => [r.studentId, Number(r.status)])));
        setNotesBy(Object.fromEntries(existing.map((r) => [r.studentId, r.notes || ""])));
        setDirty(false);
      })
      .catch((e) => {
        if (!alive) return;
        setStudents([]);
        setStatusBy({});
        setNotesBy({});
        // لا نسمح بالحفظ بعد فشل التحميل حتى لا نكتب فوق سجلات موجودة.
        setLoadFailed(true);
        toast.error(`تعذّر تحميل طلاب الحلقة أو حضور هذا اليوم: ${apiErrorMessage(e)}`);
      })
      .finally(() => alive && setLoadingStudents(false));
    return () => {
      alive = false;
    };
  }, [halaqaId, date, tick]);

  function guarded(action) {
    if (!dirty) return action();
    Alert.alert("تغييرات غير محفوظة", "لديك تغييرات لم تُحفظ. هل تريد تجاهلها والمتابعة؟", [
      { text: "إلغاء", style: "cancel" },
      { text: "تجاهل", style: "destructive", onPress: action },
    ]);
  }

  const changeHalaqa = (v) =>
    String(v) !== halaqaId &&
    guarded(() => {
      toast.error("");
      toast.success("");
      setHalaqaId(String(v));
    });
  const changeDate = (v) =>
    v !== date &&
    guarded(() => {
      toast.error("");
      toast.success("");
      setDate(v);
    });

  const counts = useMemo(() => {
    const result = Object.fromEntries(ATTENDANCE_STATUSES.map((s) => [s.value, 0]));
    students.forEach((s) => {
      const st = statusBy[s.studentId];
      if (result[st] !== undefined) result[st] += 1;
    });
    return result;
  }, [students, statusBy]);

  const marked = Object.values(counts).reduce((a, b) => a + b, 0);
  const allMarked = students.length > 0 && marked === students.length;

  function setStatus(studentId, status) {
    setStatusBy((cur) => ({ ...cur, [studentId]: status }));
    setDirty(true);
  }

  function openRollCall() {
    const next = students.findIndex((s) => !statusBy[s.studentId]);
    setCallIndex(next === -1 ? 0 : next);
    setCallOpen(true);
  }

  // في المناداة: الاختيار ينقل تلقائياً للتالي، وآخر طالب يُنهي الوضع.
  function callStatus(studentId, status) {
    setStatus(studentId, status);
    setCallIndex((i) => {
      if (i + 1 < students.length) return i + 1;
      setCallOpen(false);
      return i;
    });
  }

  function markAllPresent() {
    setStatusBy(Object.fromEntries(students.map((s) => [s.studentId, 1])));
    setDirty(true);
  }

  async function save() {
    toast.error("");
    toast.success("");
    if (loadFailed) return toast.error("لم يكتمل تحميل بيانات الحلقة. أعد المحاولة قبل الحفظ.");
    if (!date || date > today) return toast.error("اختر تاريخاً صحيحاً لا يتجاوز اليوم.");
    if (!allMarked) return toast.error("حدّد حالة كل طالب قبل الحفظ.");
    const halaqa = halaqas.find((h) => String(h.halaqaId) === halaqaId);
    if (!halaqa) return toast.error("اختر الحلقة أولاً.");
    if (isOffDay && offDayReason.trim().length < 3)
      return toast.error("اكتب سبب التسجيل في يوم ليس من أيام الحلقة.");

    setSaving(true);
    try {
      const payload = students.map((s) => ({
        centerId: halaqa.centerId,
        halaqaId: halaqa.halaqaId,
        studentId: s.studentId,
        attendanceDate: date,
        status: statusBy[s.studentId],
        notes: notesBy[s.studentId]?.trim() || null,
      }));
      const result = await saveAttendance(payload, isOffDay ? offDayReason.trim() : undefined);
      toast.success(`تم حفظ حضور ${result?.savedCount ?? payload.length} طالباً بتاريخ ${date}.`);
      setDirty(false);
      setOffDayReason("");
      setTick((t) => t + 1);
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const halaqaOptions = halaqas.map((h) => ({
    value: String(h.halaqaId),
    label: h.halaqaName,
    description: h.centerName || undefined,
  }));

  const halaqa = halaqas.find((h) => String(h.halaqaId) === halaqaId);

  // يوم ليس من أيام الحلقة: الخادم يرفضه إلا بسبب مكتوب.
  const halaqaDays = parseDays(halaqa?.days);
  const weekday = date ? new Date(`${date}T00:00:00Z`).getUTCDay() : null;
  const isOffDay = Boolean(halaqa) && halaqaDays.length > 0 && weekday !== null && !halaqaDays.includes(weekday);
  const callDone = students.filter((st) => statusBy[st.studentId]).length;

  return (
    <>
      <Screen
        title="تسجيل الحضور"
        subtitle="الحلقات المسموح بها لحسابك"
        subtitleVariant="caption"
        right={<DateField pill today={today} value={date} onChange={changeDate} maximumDate={today} />}
        onRefresh={async () => {
          await loadHalaqas();
          setTick((t) => t + 1);
        }}
        contentStyle={{ gap: spacing.md }}
        footer={
          <View style={styles.footer}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <ProgressBar value={students.length ? Math.round((marked / students.length) * 100) : 0} height={5} />
              <AppText variant="captionBold" color={colors.textMuted} style={{ marginTop: 6 }} numberOfLines={1}>
                {students.length
                  ? `${marked} من ${students.length}${dirty ? " · غير محفوظة" : ""}`
                  : "لا يوجد طلاب"}
              </AppText>
            </View>
            <Button
              title="حفظ"
              icon="check"
              loading={saving}
              disabled={loadingStudents || loadFailed || !students.length || !allMarked}
              onPress={save}
            />
          </View>
        }
      >
        {halaqas.length > 1 ? (
          <SelectField
            value={halaqaId}
            options={halaqaOptions}
            onChange={changeHalaqa}
            title="اختر الحلقة"
            disabled={loadingOptions}
            placeholder="اختر الحلقة"
            renderTrigger={({ selected, placeholder, open, disabled }) => (
              <Pressable
                onPress={open}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={selected ? `الحلقة: ${selected.label}` : placeholder}
                style={({ pressed }) => [styles.halaqa, pressed && { backgroundColor: colors.emerald50 }]}
              >
                <Icon name="groups" size={19} color={colors.primaryText} />
                <AppText variant="subheading" color={selected ? colors.text : colors.textFaint} numberOfLines={1} style={{ flex: 1 }}>
                  {selected?.label ?? placeholder}
                  {selected && students.length ? (
                    <AppText variant="caption" color={colors.textFaint}>
                      {"  "}· {students.length} طالباً
                    </AppText>
                  ) : null}
                </AppText>
                <Icon name="chevronForward" size={17} color={colors.textFaint} />
              </Pressable>
            )}
          />
        ) : null}

        {isOffDay ? (
          <View style={{ gap: spacing.sm }}>
            <Notice tone="warning">
              {WEEKDAY_NAMES[weekday]} ليس من أيام {halaqa?.halaqaName}. للتسجيل الاستثنائي اكتب السبب؛ يُحفظ في سجل التدقيق.
            </Notice>
            <TextField
              label="سبب التسجيل في هذا اليوم"
              value={offDayReason}
              onChangeText={setOffDayReason}
              maxLength={200}
              placeholder="جلسة تعويضية مثلاً"
            />
          </View>
        ) : null}

        {students.length ? (
          <View style={styles.actions}>
            <Button
              title="تحديد الكل حاضر"
              icon="checkCircle"
              tone="soft"
              style={styles.actionBtn}
              onPress={markAllPresent}
            />
            <Button
              title={callDone && callDone < students.length ? `متابعة المناداة · ${callDone} من ${students.length}` : "المناداة"}
              icon="megaphone"
              style={styles.actionBtn}
              onPress={openRollCall}
            />
          </View>
        ) : null}

        {students.length ? (
          <View style={styles.countsRow}>
            {ATTENDANCE_STATUSES.map((st) => {
              const tone = statusTone(colors, st.value);
              return (
                <View key={st.value} style={[styles.countPill, { backgroundColor: tone.bg }]}>
                  <AppText variant="captionBold" color={tone.fg} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                    {st.label} {counts[st.value]}
                  </AppText>
                </View>
              );
            })}
            {marked < students.length ? (
              <View style={[styles.countPill, { backgroundColor: colors.slate100 }]}>
                <AppText variant="captionBold" color={colors.textMuted} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                  بلا تحديد {students.length - marked}
                </AppText>
              </View>
            ) : null}
          </View>
        ) : null}

        {loadingStudents ? (
          <LoadingView label="جارٍ تحميل طلاب الحلقة…" />
        ) : !students.length ? (
          <EmptyState icon="groups" title="لا يوجد طلاب" message="اختر حلقة بها طلاب نشطون لبدء التسجيل." />
        ) : (
          <View style={{ gap: 7 }}>
            {students.map((st) => (
              <AttendanceRow
                key={st.studentId}
                name={st.studentName || "طالب"}
                status={statusBy[st.studentId]}
                note={notesBy[st.studentId] || ""}
                noteOpen={openNote === st.studentId}
                onToggleNote={() => setOpenNote((cur) => (cur === st.studentId ? null : st.studentId))}
                onStatus={(v) => setStatus(st.studentId, v)}
                onNote={(v) => {
                  setNotesBy((cur) => ({ ...cur, [st.studentId]: v }));
                  setDirty(true);
                }}
              />
            ))}
          </View>
        )}
      </Screen>

      <RollCall
        visible={callOpen}
        students={students}
        statusBy={statusBy}
        index={callIndex}
        onIndex={setCallIndex}
        onStatus={callStatus}
        onClose={() => setCallOpen(false)}
        halaqaName={halaqa?.halaqaName ?? ""}
        dateLabel={date === today ? "اليوم" : formatShortDate(date)}
      />
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  halaqa: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: 14,
  },
  actions: { flexDirection: "row", gap: spacing.sm },
  actionBtn: { flex: 1, paddingHorizontal: 10 },
  // كل الحالات و"بلا تحديد" في سطر واحد؛ الخط يصغر قليلاً إن ضاقت الشاشة.
  countsRow: { flexDirection: "row", gap: 4 },
  countPill: { flexGrow: 1, flexShrink: 1, minWidth: 0, alignItems: "center", borderRadius: radius.pill, paddingHorizontal: 6, paddingVertical: 4 },
  footer: { flexDirection: "row", alignItems: "center", gap: spacing.md },
}));
