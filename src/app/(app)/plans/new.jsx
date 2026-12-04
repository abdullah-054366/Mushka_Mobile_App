import { useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { addMemorizationPlan, getMemorizationPlan, updateMemorizationPlan } from "@/api/plans";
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
import { LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { formatAppDate, todayISO } from "@/lib/format";
import { useAppCalendar } from "@/lib/appCalendar";
import { parseDays } from "@/components/DaysPicker";
import { amountLabel, estimateBoundedPlan, spanEndKey, WEEKDAYS } from "@/lib/planSchedule";
import { LINES_PER_PAGE } from "@/lib/quranLines";
import { lineCalculator, plainSurahName, SURAHS } from "@/lib/quran";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const TYPES = [
  { value: "memorization", label: "خطة حفظ" },
  { value: "review", label: "خطة مراجعة" },
];

// محدّدة بشهر: المدّة مدخل. مفتوحة: المقدار مدخل والنهاية مخرَج.
const DURATION_MODES = [
  { value: "monthly", label: "محدّدة بشهر" },
  { value: "open", label: "مفتوحة بمقدار" },
];

const MONTH_SPANS = [
  { value: "1", label: "شهر" },
  { value: "2", label: "شهران" },
  { value: "3", label: "3 أشهر" },
];

// داخل المدّة المحدّدة: إمّا يُشتقّ المقدار منها، أو يُثبّت فتكون المدّة نافذة
// تُقفل الخطة بانتهائها على ما أُنجز.
const AMOUNT_MODES = [
  { value: "derived", label: "محسوب من المدّة" },
  { value: "fixed", label: "مقدار ثابت" },
];

const surahOptions = (minId = 1) =>
  SURAHS.map((s) => ({ value: String(s.id), label: `${s.id}. ${plainSurahName(s.id)}`, disabled: s.id < minId })).reverse();

/** عدد الأشهر بين بداية ونهاية بالضمّ، مقصوراً على ما تعرضه الخيارات. */
const monthSpan = (start, end) => {
  const [startYear, startMonth] = String(start).split("-").map(Number);
  const [endYear, endMonth] = String(end).split("-").map(Number);
  return Math.min(3, Math.max(1, (endYear - startYear) * 12 + (endMonth - startMonth) + 1));
};

export default function NewPlanScreen() {
  useAppCalendar();
  const colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const today = todayISO();
  const { planId } = useLocalSearchParams();
  const isEdit = Boolean(planId);

  const [type, setType] = useState("memorization");
  const [studentId, setStudentId] = useState("");
  const [fromSurah, setFromSurah] = useState("78");
  const [toSurah, setToSurah] = useState("114");
  // أغلب الحلقات تبدأ من الناس صعوداً، فهو افتراض الخطة الجديدة؛ والقائمة تُقرأ كما خُزّنت.
  const [descending, setDescending] = useState(true);
  const [pagesPerSession, setPagesPerSession] = useState("1");
  const [targetRounds, setTargetRounds] = useState("4");
  const [startDate, setStartDate] = useState(today);
  const [pickedDays, setPickedDays] = useState([0, 2, 4]);
  // المعلّم غيّر الأيام يدوياً: لا نكتب فوق اختياره عند تبديل الطالب.
  const [daysTouched, setDaysTouched] = useState(false);
  const [mode, setMode] = useState("monthly");
  const [months, setMonths] = useState("1");
  const [amountMode, setAmountMode] = useState("derived");
  const [prefilled, setPrefilled] = useState(false);
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const isReview = type === "review";
  const isMonthly = mode === "monthly";
  const isDerived = isMonthly && amountMode === "derived";

  const { data: existing, loading: loadingPlan } = useApi(() => getMemorizationPlan(planId), [planId], {
    enabled: isEdit,
    fallbackError: "تعذّر تحميل الخطة.",
  });

  // تعبئة النموذج من الخطة مرّة واحدة: بعدها التحرير للمعلّم لا للتأثير الجانبي.
  useEffect(() => {
    if (!existing || prefilled) return;
    setPrefilled(true);
    const start = String(existing.startDate).slice(0, 10);
    const end = existing.endDate ? String(existing.endDate).slice(0, 10) : null;
    setType(existing.type === 1 ? "review" : "memorization");
    setStudentId(String(existing.studentId));
    setFromSurah(String(existing.fromSurah));
    setToSurah(String(existing.toSurah));
    setPagesPerSession(String(existing.pagesPerSession));
    setTargetRounds(String(existing.targetRounds));
    setStartDate(start);
    setPickedDays([...(existing.daysOfWeek ?? [])].sort((a, b) => a - b));
    setMode(end ? "monthly" : "open");
    setMonths(end ? String(monthSpan(start, end)) : "1");
    setAmountMode(existing.deriveAmount ? "derived" : "fixed");
    setDescending(Boolean(existing.isDescending));
  }, [existing, prefilled]);

  // آخر يوم في المدّة: نهاية الشهر الذي تبدأ فيه، أو الشهر الذي بعده.
  const endDate = useMemo(
    () => (isMonthly ? spanEndKey(startDate.slice(0, 7), Number(months)) : null),
    [isMonthly, startDate, months],
  );

  const { data: students, loading: loadingStudents } = useApi(getStudents, [], {
    fallbackError: "تعذّر تحميل الطلاب.",
  });

  const selectedStudent = (students ?? []).find((s) => String(s.studentId) === studentId);
  // المفتاح نص لا مصفوفة: مرجع ثابت ما لم تتغيّر حلقة الطالب فعلاً.
  const halaqaDaysText = selectedStudent?.halaqaDays ?? "";
  const halaqaDays = useMemo(() => parseDays(halaqaDaysText), [halaqaDaysText]);

  // خطة جديدة: الأيام المعروضة هي أيام حلقة الطالب حتى يغيّرها المعلّم.
  // اشتقاق لا مزامنة: لا أثر يكتب فوق الحالة، فيتبع تبديلُ الطالب الحلقةَ تلقائياً.
  const days = useMemo(
    () => (!isEdit && !daysTouched && halaqaDays.length > 0 ? halaqaDays : pickedDays),
    [isEdit, daysTouched, halaqaDays, pickedDays],
  );

  const outsideHalaqa = halaqaDays.length > 0 ? days.filter((day) => !halaqaDays.includes(day)) : [];

  // عدد جلسات المدّة ومقدار كلٍّ منها لو اشتُقّ من النطاق.
  const bounded = useMemo(() => {
    if (!isMonthly || Number(fromSurah) > Number(toSurah)) return null;
    return estimateBoundedPlan({
      plan: {
        fromSurah: Number(fromSurah),
        toSurah: Number(toSurah),
        type: isReview ? 1 : 0,
        targetRounds: Number(targetRounds) || 1,
        startDate,
        endDate,
        daysOfWeek: days,
      },
      calculator: lineCalculator,
    });
  }, [isMonthly, fromSurah, toSurah, isReview, targetRounds, startDate, endDate, days]);

  // مقدار مثبّت داخل مدّة: ما يُنجَز من النطاق قبل أن تُقفل الخطة.
  const fixedOutcome = useMemo(() => {
    if (!isMonthly || amountMode !== "fixed" || !bounded) return null;
    const pages = Number(pagesPerSession);
    if (!Number.isInteger(pages) || pages < 1) return null;
    const doneLines = Math.min(bounded.totalLines, pages * LINES_PER_PAGE * bounded.sessions);
    return {
      pages: Math.round((doneLines / LINES_PER_PAGE) * 10) / 10,
      total: bounded.totalPages,
      complete: doneLines >= bounded.totalLines - 1e-6,
    };
  }, [isMonthly, amountMode, bounded, pagesPerSession]);

  const studentOptions = useMemo(
    () =>
      (students ?? []).map((s) => ({
        value: String(s.studentId),
        label: [s.firstName, s.lastName].filter(Boolean).join(" ") || `طالب ${s.studentId}`,
        description: s.email,
      })),
    [students],
  );

  // الخطة المفتوحة: عدد الجلسات حتى اكتمال النطاق بالمقدار المختار.
  const estimate = useMemo(() => {
    const pages = Number(pagesPerSession);
    if (!Number.isInteger(pages) || pages < 1 || Number(fromSurah) > Number(toSurah)) return null;
    try {
      const lines = lineCalculator.linesBetween(Number(fromSurah), 1, Number(toSurah), SURAHS[Number(toSurah) - 1].ayahs);
      const rounds = isReview ? Math.max(1, Number(targetRounds) || 1) : 1;
      return {
        pages: Math.round((lines / LINES_PER_PAGE) * 10) / 10,
        sessions: Math.max(1, Math.ceil(lines / (pages * LINES_PER_PAGE)) * rounds),
      };
    } catch {
      return null;
    }
  }, [fromSurah, toSurah, pagesPerSession, targetRounds, isReview]);

  function toggleDay(index) {
    const next = new Set(days);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setDaysTouched(true);
    setPickedDays(WEEKDAYS.map((_, day) => day).filter((day) => next.has(day)));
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
    if (isMonthly && !bounded) return toast.error("لا توجد جلسة واحدة في هذه المدّة — غيّر الأيام أو مدّد المدّة.");
    // المقدار المخزَّن في الخطة المشتقّة تقريبٌ للعرض؛ الحساب الحقيقي من تاريخ النهاية.
    const pages = isDerived ? bounded.pagesPerSession : Number(pagesPerSession);
    if (!Number.isInteger(pages) || pages < 1 || pages > 604) return toast.error("صفحات الجلسة يجب أن تكون عدداً صحيحاً من 1 إلى 604.");
    if (isReview) {
      const rounds = Number(targetRounds);
      if (!Number.isInteger(rounds) || rounds < 1 || rounds > 1000) return toast.error("عدد الدورات يجب أن يكون عدداً صحيحاً من 1 إلى 1000.");
    }

    const payload = {
      studentId: Number(studentId),
      type: isReview ? 1 : 0,
      fromSurah: Number(fromSurah),
      toSurah: Number(toSurah),
      pagesPerSession: pages,
      targetRounds: isReview ? Number(targetRounds) : 1,
      startDate,
      endDate: isMonthly ? endDate : null,
      deriveAmount: isDerived,
      isDescending: descending,
      daysOfWeek: days,
    };

    setSaving(true);
    try {
      if (isEdit) await updateMemorizationPlan(planId, payload);
      else await addMemorizationPlan(payload);
      router.back();
    } catch (e) {
      toast.error(apiErrorMessage(e, isEdit ? "تعذّر تعديل الخطة." : "تعذّر حفظ الخطة."));
      setSaving(false);
    }
  }

  if (isEdit && loadingPlan) {
    return (
      <>
        <Stack.Screen options={{ headerShown: true, title: "تعديل الخطة" }} />
        <LoadingView label="جارٍ تحميل الخطة…" />
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: isEdit ? "تعديل الخطة" : "خطة جديدة" }} />
      <Screen edges={[]}>
        {isEdit ? (
          <Notice tone="info">
            تعدّل خطة {isReview ? "مراجعة" : "حفظ"} قائمة. النوع والطالب لا يُغيّران بعد الإنشاء — فتغييرهما يجعلها خطة
            أخرى تنقطع عن سجلات الطالب.
          </Notice>
        ) : (
          <Chips options={TYPES} value={type} onChange={changeType} columns={2} />
        )}

        <Card title="الطالب والنطاق" icon="student">
          <View style={{ gap: spacing.md }}>
            <SelectField
              label="الطالب"
              value={studentId}
              options={studentOptions}
              onChange={setStudentId}
              searchable
              disabled={loadingStudents || isEdit}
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
            <Chips
              options={[
                { value: "desc", label: `يبدأ من ${plainSurahName(Number(toSurah) || 114)}` },
                { value: "asc", label: `يبدأ من ${plainSurahName(Number(fromSurah) || 1)}` },
              ]}
              value={descending ? "desc" : "asc"}
              onChange={(v) => setDescending(v === "desc")}
              columns={2}
              size="sm"
            />
            <AppText variant="caption" color={colors.textMuted}>
              النطاق يبقى بترتيب المصحف؛ الاتجاه يحدّد من أين يبدأ الطالب وكيف تُحسب نسبة إنجازه.
            </AppText>
          </View>
        </Card>

        <Card title="مدّة الخطة" icon="plan">
          <View style={{ gap: spacing.md }}>
            <Chips options={DURATION_MODES} value={mode} onChange={setMode} columns={2} size="sm" />

            <DateField label="تاريخ البداية" value={startDate} onChange={setStartDate} />

            {isMonthly ? (
              <View style={{ gap: spacing.md }}>
                <View>
                  <AppText variant="bodyBold" style={{ marginBottom: 6 }}>
                    طول المدّة
                  </AppText>
                  <Chips options={MONTH_SPANS} value={months} onChange={setMonths} columns={3} size="sm" />
                </View>
                <View>
                  <AppText variant="bodyBold" style={{ marginBottom: 6 }}>
                    مقدار الجلسة
                  </AppText>
                  <Chips options={AMOUNT_MODES} value={amountMode} onChange={setAmountMode} columns={2} size="sm" />
                </View>
                {amountMode === "fixed" ? (
                  <TextField
                    label="صفحات الجلسة"
                    value={pagesPerSession}
                    onChangeText={setPagesPerSession}
                    keyboardType="number-pad"
                    maxLength={3}
                  />
                ) : null}
              </View>
            ) : (
              <TextField
                label="صفحات الجلسة"
                value={pagesPerSession}
                onChangeText={setPagesPerSession}
                keyboardType="number-pad"
                maxLength={3}
              />
            )}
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
              {outsideHalaqa.length > 0 ? (
                <Notice tone="warning" style={{ marginTop: spacing.sm }}>
                  {outsideHalaqa.map((day) => WEEKDAYS[day]).join("، ")} ليست من أيام حلقة الطالب،
                  فلن يُسجَّل فيها حضور ولا تسميع.
                </Notice>
              ) : null}
            </View>

            {isDerived && bounded ? (
              <View style={styles.calcBox}>
                <View style={styles.calcTop}>
                  <AppText variant="caption" color={colors.success} style={{ flex: 1 }}>
                    مقدار الجلسة المحسوب
                  </AppText>
                  <AppText variant="captionBold" color={colors.primaryText}>
                    {bounded.sessions} جلسة
                  </AppText>
                </View>
                <AppText variant="title" color={colors.primaryText}>
                  {amountLabel(bounded.linesPerSession)}
                </AppText>
                <AppText variant="caption" color={colors.textBody}>
                  تنتهي {formatAppDate(endDate)} · النطاق {bounded.totalPages} صفحة
                </AppText>
              </View>
            ) : null}

            {fixedOutcome ? (
              <View style={styles.calcBox}>
                <View style={styles.calcTop}>
                  <AppText variant="caption" color={colors.success} style={{ flex: 1 }}>
                    بهذا المقدار في المدّة
                  </AppText>
                  <AppText variant="captionBold" color={colors.primaryText}>
                    {bounded.sessions} جلسة
                  </AppText>
                </View>
                <AppText variant="title" color={colors.primaryText}>
                  {fixedOutcome.complete ? "يكتمل النطاق" : `${fixedOutcome.pages} من ${fixedOutcome.total} صفحة`}
                </AppText>
                <AppText variant="caption" color={colors.textBody}>
                  {fixedOutcome.complete
                    ? `قبل ${formatAppDate(endDate)}`
                    : `وتُقفل الخطة ناقصة في ${formatAppDate(endDate)}`}
                </AppText>
              </View>
            ) : null}
          </View>
        </Card>

        {isDerived ? (
          <Notice tone="info">
            المقدار يُشتقّ من النطاق وعدد أيام الخطة في المدّة. وإن فاتت جلسة انتقل مقدارها إلى التالية دون تمديد
            المدّة؛ وبانتهاء المدّة تُقفل الخطة بما أُنجز.
          </Notice>
        ) : isMonthly ? (
          <Notice tone="info">
            المقدار ثابت والمدّة نافذة: ما لم يُنجَز قبل نهايتها تُقفل الخطة عليه ناقصة، ولا تُمدّ تلقائياً.
          </Notice>
        ) : estimate ? (
          <Notice tone="info">
            النطاق {estimate.pages} صفحة تقريباً · تحتاج نحو {estimate.sessions} جلسة لإكمال الخطة.
          </Notice>
        ) : null}

        <Button
          title={isEdit ? "حفظ التعديل" : "حفظ الخطة"}
          icon="check"
          loading={saving}
          onPress={save}
        />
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
  calcBox: {
    gap: 2,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderAccent,
    backgroundColor: colors.primarySoft,
  },
  calcTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
}));
