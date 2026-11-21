import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import { addMemorizationPlan } from "@/api/plans";
import { getStudents } from "@/api/students";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import DateField from "@/components/DateField";
import Notice from "@/components/Notice";
import Screen from "@/components/Screen";
import SelectField from "@/components/SelectField";
import TextField from "@/components/TextField";
import { useApi } from "@/hooks/useApi";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { todayISO } from "@/lib/format";
import { WEEKDAYS } from "@/lib/planSchedule";
import { lineCalculator, plainSurahName, SURAHS } from "@/lib/quran";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const TYPES = [
  { value: "memorization", label: "خطة حفظ" },
  { value: "review", label: "خطة مراجعة" },
];

const surahOptions = (minId = 1) =>
  SURAHS.map((s) => ({ value: String(s.id), label: `${s.id}. ${plainSurahName(s.id)}`, disabled: s.id < minId }));

export default function NewPlanScreen() {
  const colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const today = todayISO();

  const [type, setType] = useState("memorization");
  const [studentId, setStudentId] = useState("");
  const [fromSurah, setFromSurah] = useState("78");
  const [toSurah, setToSurah] = useState("114");
  const [pagesPerSession, setPagesPerSession] = useState("1");
  const [targetRounds, setTargetRounds] = useState("4");
  const [startDate, setStartDate] = useState(today);
  const [days, setDays] = useState([0, 2, 4]);
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const isReview = type === "review";

  const { data: students, loading: loadingStudents } = useApi(getStudents, [], {
    fallbackError: "تعذّر تحميل الطلاب.",
  });

  const studentOptions = useMemo(
    () =>
      (students ?? []).map((s) => ({
        value: String(s.studentId),
        label: [s.firstName, s.lastName].filter(Boolean).join(" ") || `طالب ${s.studentId}`,
        description: s.email,
      })),
    [students],
  );

  // تقدير عدد الجلسات حتى اكتمال الخطة.
  const estimate = useMemo(() => {
    const pages = Number(pagesPerSession);
    if (!Number.isInteger(pages) || pages < 1 || Number(fromSurah) > Number(toSurah)) return null;
    try {
      const lines = lineCalculator.linesBetween(Number(fromSurah), 1, Number(toSurah), SURAHS[Number(toSurah) - 1].ayahs);
      const rounds = isReview ? Math.max(1, Number(targetRounds) || 1) : 1;
      return {
        pages: Math.round((lines / 15) * 10) / 10,
        sessions: Math.max(1, Math.ceil(lines / (pages * 15)) * rounds),
      };
    } catch {
      return null;
    }
  }, [fromSurah, toSurah, pagesPerSession, targetRounds, isReview]);

  function toggleDay(index) {
    setDays((cur) => (cur.includes(index) ? cur.filter((d) => d !== index) : [...cur, index].sort()));
  }

  function changeType(value) {
    setType(value);
    const review = value === "review";
    setFromSurah(review ? "1" : "78");
    setToSurah(review ? "5" : "114");
    setPagesPerSession(review ? "5" : "1");
  }

  async function save() {
    toast.error("");
    if (!studentId) return toast.error("اختر الطالب.");
    if (Number(fromSurah) > Number(toSurah)) return toast.error("سورة البداية يجب أن تسبق سورة النهاية.");
    if (days.length === 0) return toast.error("اختر يوماً واحداً على الأقل.");
    const pages = Number(pagesPerSession);
    if (!Number.isInteger(pages) || pages < 1 || pages > 604) return toast.error("صفحات الجلسة يجب أن تكون عدداً صحيحاً من 1 إلى 604.");
    if (isReview) {
      const rounds = Number(targetRounds);
      if (!Number.isInteger(rounds) || rounds < 1 || rounds > 1000) return toast.error("عدد الدورات يجب أن يكون عدداً صحيحاً من 1 إلى 1000.");
    }

    setSaving(true);
    try {
      await addMemorizationPlan({
        studentId: Number(studentId),
        type: isReview ? 1 : 0,
        fromSurah: Number(fromSurah),
        toSurah: Number(toSurah),
        pagesPerSession: pages,
        targetRounds: isReview ? Number(targetRounds) : 1,
        startDate,
        daysOfWeek: days,
      });
      router.back();
    } catch (e) {
      toast.error(apiErrorMessage(e, "تعذّر حفظ الخطة."));
      setSaving(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "خطة جديدة" }} />
      <Screen edges={[]}>
        <Chips options={TYPES} value={type} onChange={changeType} columns={2} />

        <Card title="الطالب والنطاق" icon="student">
          <View style={{ gap: spacing.md }}>
            <SelectField
              label="الطالب"
              value={studentId}
              options={studentOptions}
              onChange={setStudentId}
              searchable
              disabled={loadingStudents}
              placeholder={loadingStudents ? "جارٍ تحميل الطلاب…" : "اختر الطالب"}
            />
            <View style={styles.row}>
              <SelectField
                style={{ flex: 1 }}
                label="من سورة"
                value={fromSurah}
                options={surahOptions()}
                onChange={(v) => {
                  setFromSurah(v);
                  if (Number(toSurah) < Number(v)) setToSurah(v);
                }}
                searchable
              />
              <SelectField
                style={{ flex: 1 }}
                label="إلى سورة"
                value={toSurah}
                options={surahOptions(Number(fromSurah) || 1)}
                onChange={setToSurah}
                searchable
              />
            </View>
          </View>
        </Card>

        <Card title="الوتيرة" icon="plan">
          <View style={{ gap: spacing.md }}>
            <TextField
              label="صفحات الجلسة"
              value={pagesPerSession}
              onChangeText={setPagesPerSession}
              keyboardType="number-pad"
              maxLength={3}
            />
            {isReview ? (
              <TextField
                label="عدد الدورات"
                hint="كم مرة يراجع الطالب هذا النطاق كاملاً"
                value={targetRounds}
                onChangeText={setTargetRounds}
                keyboardType="number-pad"
                maxLength={4}
              />
            ) : null}
            <DateField label="تاريخ البداية" value={startDate} onChange={setStartDate} />

            <View>
              <AppText variant="bodyBold" style={{ marginBottom: 6 }}>
                أيام الخطة
              </AppText>
              <View style={styles.days}>
                {WEEKDAYS.map((day, index) => {
                  const active = days.includes(index);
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
          </View>
        </Card>

        {estimate ? (
          <Notice tone="info">
            النطاق {estimate.pages} صفحة تقريباً · تحتاج نحو {estimate.sessions} جلسة لإكمال الخطة.
          </Notice>
        ) : null}

        <Button title="حفظ الخطة" icon="check" loading={saving} onPress={save} />
      </Screen>
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: "row", gap: spacing.sm },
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
}));
