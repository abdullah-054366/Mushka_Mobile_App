import { useMemo, useState } from "react";
import { appDateLocale, useAppCalendar } from "@/lib/appCalendar";
import { View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { getMemorizationRecords } from "@/api/memorization";
import { extendMemorizationPlan, getMemorizationPlan, updateMemorizationPlanStatus } from "@/api/plans";
import { useAuth } from "@/auth/AuthContext";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import Dialog from "@/components/Dialog";
import MonthPicker from "@/components/MonthPicker";
import Notice from "@/components/Notice";
import ProgressBar from "@/components/ProgressBar";
import Screen from "@/components/Screen";
import TextField from "@/components/TextField";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { asList } from "@/lib/attendance";
import { todayISO } from "@/lib/format";
import { amountLabel, buildPlanView, WEEKDAYS } from "@/lib/planSchedule";
import { gradeFromNotes, lineCalculator, plainSurahName } from "@/lib/quran";
import { CENTER_ONLY, hasRole } from "@/lib/roles";
import { makeStyles, useColors, makeTokens } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const useKinds = makeTokens((colors) => ({
  done: { label: "تم", tone: "green", accent: colors.success },
  missed: { label: "فائتة", tone: "rose", accent: colors.danger },
  today: { label: "اليوم", tone: "solid", accent: colors.primary },
  upcoming: { label: "قادمة", tone: "slate", accent: colors.borderStrong },
}));

const formatDay = (date) =>
  new Intl.DateTimeFormat(appDateLocale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

function rangeText(from, to) {
  if (!from || !to) return "—";
  return from.surah === to.surah
    ? `${plainSurahName(from.surah)} ${from.ayah}–${to.ayah}`
    : `${plainSurahName(from.surah)} ${from.ayah} ← ${plainSurahName(to.surah)} ${to.ayah}`;
}

function MiniStat({ label, value, tone }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.miniStat}>
      <AppText variant="micro" color={colors.textMuted} numberOfLines={1}>
        {label}
      </AppText>
      <AppText variant="subheading" color={tone ?? colors.text} numberOfLines={1}>
        {value}
      </AppText>
    </View>
  );
}

export default function PlanScheduleScreen() {
  useAppCalendar(); // تواريخ الخطة بتقويم المركز
  const colors = useColors();
  const styles = useStyles();
  const KINDS = useKinds();
  const { planId } = useLocalSearchParams();
  const router = useRouter();
  const { role } = useAuth();
  const isStaff = hasRole(role, CENTER_ONLY);
  const toast = useToast();
  const today = todayISO();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [busy, setBusy] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const [endReason, setEndReason] = useState("");
  const [extendOpen, setExtendOpen] = useState(false);
  const [extendMonths, setExtendMonths] = useState("1");

  const { data, setData, error, loading, reload } = useApi(
    async () => {
      const plan = await getMemorizationPlan(planId);
      const records = await getMemorizationRecords({
        studentId: plan.studentId,
        from: String(plan.startDate).slice(0, 10),
      });
      return { plan, records: asList(records) };
    },
    [planId],
    { fallbackError: "تعذّر عرض الخطة." },
  );

  const plan = data?.plan;
  const view = useMemo(
    () => (plan ? buildPlanView({ plan, rawRecords: data.records, calculator: lineCalculator, today, monthKey: month }) : null),
    [plan, data, today, month],
  );

  // إنهاء الخطة وإعادة تفعيلها هنا لا في القائمة: القائمة للمسح والتفاصيل للتصرّف.
  async function setStatus(isActive, reason) {
    setBusy(true);
    try {
      const updated = await updateMemorizationPlanStatus(plan.memorizationPlanId, isActive, reason);
      setData((cur) => (cur ? { ...cur, plan: { ...cur.plan, ...updated } } : cur));
      setEndOpen(false);
      setEndReason("");
      toast.success(isActive ? "أُعيد تفعيل الخطة." : "أُنهيت الخطة، وسُجّل ذلك في سجل التدقيق.");
    } catch (e) {
      toast.error(apiErrorMessage(e, "تعذّر تغيير حالة الخطة."));
    } finally {
      setBusy(false);
    }
  }

  async function extend() {
    setBusy(true);
    try {
      const updated = await extendMemorizationPlan(plan.memorizationPlanId, Number(extendMonths));
      setData((cur) => (cur ? { ...cur, plan: { ...cur.plan, ...updated } } : cur));
      setExtendOpen(false);
      toast.success("مُدّدت الخطة وأُعيد تفعيلها.");
    } catch (e) {
      toast.error(apiErrorMessage(e, "تعذّر تمديد الخطة."));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingView label="جارٍ تحميل الخطة…" />;
  if (error || !plan || !view) return <ErrorState message={error || "تعذّر عرض الخطة."} onRetry={reload} />;

  const isReview = plan.type === 1;
  const t = view.totals;
  // «انتهت» = اكتمل نطاقها أو مضى تاريخ نهايتها. قبل ذلك التمديد والإنهاء معطّلان:
  // لا تُمدَّد مدّة لم تنقضِ، ولا تُنهى خطة لم تبدأ تعثّر بعد.
  const planOver = Boolean(t?.completed) || Boolean(t?.closedIncomplete) || !plan.isActive;
  const todayRow = view.rows.find((r) => r.kind === "today");
  const days = (plan.daysOfWeek ?? []).map((d) => WEEKDAYS[d]).filter(Boolean).join("، ");

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: isReview ? "خطة مراجعة" : "خطة حفظ" }} />
      <Screen
        edges={[]}
        onRefresh={reload}
        hero={
          <View style={{ gap: 8 }}>
            <AppText variant="title" color={colors.slate900} numberOfLines={2}>
              {plan.studentName}
            </AppText>
            <View style={styles.metaRow}>
              <Badge label={isReview ? "خطة مراجعة" : "خطة حفظ"} tone={isReview ? "sky" : "green"} />
              {!plan.isActive ? <Badge label="موقوفة" tone="slate" /> : null}
              <AppText variant="body" color={colors.slate500} style={{ flex: 1 }}>
                من سورة {plainSurahName(plan.fromSurah)} إلى سورة {plainSurahName(plan.toSurah)} ·{" "}
                {t.derived
                  ? amountLabel(t.perSessionLines)
                  : plan.pagesPerSession === 1
                    ? "صفحة"
                    : `${plan.pagesPerSession} صفحات`}{" "}
                في الجلسة
                {isReview ? ` · ${plan.targetRounds} دورات` : ""}
              </AppText>
            </View>
            <AppText variant="caption" color={colors.slate400}>
              {days}
              {t.endDate ? ` · ${t.closedIncomplete || t.completed ? "انتهت" : "تنتهي"} ${formatDay(t.endDate)}` : ""}
            </AppText>

            {/* القائمة للمسح والتفاصيل للتصرّف: التعديل والإيقاف هنا لا في البطاقات */}
            {isStaff ? (
              <View style={styles.daysRow}>
                <Button
                  title="تعديل"
                  icon="memorize"
                  tone="soft"
                  size="sm"
                  style={{ flex: 1 }}
                  onPress={() => router.push(`/plans/new?planId=${plan.memorizationPlanId}`)}
                />
                <Button
                  title="تمديد"
                  icon="calendar"
                  tone="ghost"
                  size="sm"
                  disabled={!planOver || !plan.endDate}
                  onPress={() => setExtendOpen(true)}
                />
                <Button
                  title={plan.isActive ? "إنهاء" : "تفعيل"}
                  icon={plan.isActive ? "block" : "checkCircle"}
                  tone="ghost"
                  size="sm"
                  loading={busy}
                  disabled={plan.isActive && !planOver}
                  onPress={plan.isActive ? () => setEndOpen(true) : () => setStatus(true)}
                />
              </View>
            ) : null}

            <Card style={{ marginTop: 8 }}>
              <View style={styles.progressTop}>
                <AppText variant="caption" color={colors.slate500} style={{ flex: 1 }}>
                  تقدّم الخطة كاملة
                </AppText>
                <AppText variant="title" color={colors.primaryText}>
                  {t.progress}%
                </AppText>
              </View>
              <ProgressBar value={t.progress} height={8} style={{ marginTop: 10 }} />
              <AppText variant="caption" color={colors.slate400} style={{ marginTop: 10 }}>
                {amountLabel(t.doneLines)} من {t.planPages * (isReview ? plan.targetRounds : 1)} صفحة
              </AppText>
            </Card>
          </View>
        }
      >
        {t.closedIncomplete ? (
          <Notice tone="warning">
            انتهت مدّة الخطة ولم يكتمل النطاق — أُقفلت على {t.progress}٪، والمتبقّي {amountLabel(t.remainingLines)}. أنشئ
            خطة جديدة بالمتبقّي إن أردت متابعته.
          </Notice>
        ) : null}

        {todayRow && month === today.slice(0, 7) ? (
          <Card style={styles.todayCard}>
            <AppText variant="captionBold" color={colors.primaryText}>
              المطلوب اليوم · {formatDay(todayRow.date)}
            </AppText>
            <AppText variant="title" style={{ marginTop: 4 }}>
              {rangeText(todayRow.from, todayRow.to)}
            </AppText>
            <AppText variant="body" color={colors.textMuted}>
              {amountLabel(todayRow.lines)}
              {todayRow.catchUp ? " · تشمل ما تأخر من الجلسات السابقة" : ""}
            </AppText>
          </Card>
        ) : null}

        <MonthPicker value={month} onChange={setMonth} />

        <Card padded={false} style={{ paddingVertical: spacing.md }}>
          <View style={styles.statsRow}>
            <MiniStat label="المطلوب هذا الشهر" value={amountLabel(t.monthPlannedLines)} />
            <View style={styles.vLine} />
            <MiniStat label="تم" value={amountLabel(t.monthDoneLines)} tone={colors.success} />
            <View style={styles.vLine} />
            <MiniStat label="فائت" value={amountLabel(t.monthMissedLines)} tone={t.monthMissedLines ? colors.danger : colors.text} />
            <View style={styles.vLine} />
            <MiniStat label="متبقٍ" value={amountLabel(t.monthRemainingLines)} />
          </View>
        </Card>

        {view.rows.length === 0 ? (
          <EmptyState
            icon="calendar"
            title={t.completed ? "اكتملت الخطة" : "لا توجد جلسات"}
            message={t.completed ? "لا يوجد مطلوب في هذا الشهر." : "لا توجد جلسات مطلوبة في هذا الشهر."}
          />
        ) : (
          view.rows.map((row, index) => {
            const kind = KINDS[row.kind];
            const grade = gradeFromNotes(row.notes);
            return (
              <View
                key={`${row.date}-${index}`}
                style={[styles.row, row.kind === "today" && styles.rowToday, { borderRightColor: kind.accent }]}
              >
                <View style={styles.rowTop}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyBold">{formatDay(row.date)}</AppText>
                    <AppText variant="micro" color={colors.textFaint}>
                      {WEEKDAYS[row.weekday]}
                    </AppText>
                  </View>
                  <Badge label={kind.label} tone={kind.tone} />
                </View>
                <AppText variant="subheading" style={{ marginTop: 6 }}>
                  {row.kind === "missed" ? "لم تُسمَّع هذه الجلسة" : rangeText(row.from, row.to)}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {amountLabel(row.lines)}
                  {row.catchUp ? " · تشمل المتأخر" : ""}
                  {row.extra ? " · خارج أيام الخطة" : ""}
                  {grade ? ` · التقييم: ${grade}` : ""}
                </AppText>
              </View>
            );
          })
        )}

        <AppText variant="micro" color={colors.textFaint}>
          المطلوب يُحسب من آخر موضع سمّعه الطالب فعلاً؛ فإن فاتت جلسة انتقل مقدارها إلى الجلسة التالية. المقادير حسب مصحف المدينة.
        </AppText>
        <Dialog
        visible={extendOpen}
        title="تمديد الخطة"
        hint={plan?.studentName}
        busy={busy}
        onClose={() => setExtendOpen(false)}
        onSubmit={extend}
        submitLabel="تمديد"
        submitIcon="calendar"
      >
        <AppText variant="body">
          تُضاف المدّة إلى تاريخ النهاية، ويُعاد توزيع المتبقّي على الجلسات القادمة. وتُفعَّل الخطة إن كانت منهاة.
        </AppText>
        <Chips
          options={[
            { value: "1", label: "شهر" },
            { value: "2", label: "شهران" },
            { value: "3", label: "ثلاثة" },
          ]}
          value={extendMonths}
          onChange={setExtendMonths}
          columns={3}
          size="sm"
        />
      </Dialog>

      <Dialog
        visible={endOpen}
        title="إنهاء الخطة"
        hint={plan?.studentName}
        busy={busy}
        onClose={() => setEndOpen(false)}
        onSubmit={() => setStatus(false, endReason)}
        submitLabel="إنهاء"
        submitIcon="block"
        submitTone="danger"
      >
        <AppText variant="body">
          تخرج الخطة من «تحتاج متابعة» ولا تُحذف سجلاتها. يبقى بوسعك إعادة تفعيلها.
        </AppText>
        <TextField
          label="سبب الإنهاء"
          value={endReason}
          onChangeText={setEndReason}
          maxLength={200}
          placeholder="ترك الطالب الحلقة مثلاً"
          hint="اختياري، ويُحفظ في سجل التدقيق."
        />
      </Dialog>
    </Screen>
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  metaRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, flexWrap: "wrap" },
  daysRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: 4 },
  progressTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  todayCard: { borderColor: colors.borderAccent, backgroundColor: colors.emerald50 },
  statsRow: { flexDirection: "row", alignItems: "center" },
  miniStat: { flex: 1, alignItems: "center", gap: 2, paddingHorizontal: 4 },
  vLine: { width: 1, height: 30, backgroundColor: colors.border },
  row: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    borderRightWidth: 4,
    padding: spacing.lg,
  },
  rowToday: { backgroundColor: colors.emerald50, borderColor: colors.borderAccent, borderRightColor: colors.primary },
}));
