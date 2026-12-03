import { useCallback, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { getMemorizationRecords } from "@/api/memorization";
import { getMemorizationPlans } from "@/api/plans";
import { useAuth } from "@/auth/AuthContext";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import Card from "@/components/Card";
import CardRow from "@/components/CardRow";
import Chips from "@/components/Chips";
import ProgressRing from "@/components/ProgressRing";
import Hero from "@/components/Hero";
import ProgressBar from "@/components/ProgressBar";
import Screen from "@/components/Screen";
import SearchBar from "@/components/SearchBar";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { asList } from "@/lib/attendance";
import { todayISO } from "@/lib/format";
import { amountLabel, buildPlanView, WEEKDAYS } from "@/lib/planSchedule";
import { lineCalculator, plainSurahName } from "@/lib/quran";
import { CENTER_ONLY, hasRole } from "@/lib/roles";
import { makeStyles, makeTokens, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const TYPE_FILTERS = [
  { value: "all", label: "الكل" },
  { value: "memorization", label: "حفظ" },
  { value: "review", label: "مراجعة" },
];

const formatDay = (date) =>
  new Intl.DateTimeFormat("ar", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

function rangeText(from, to) {
  if (!from || !to) return "—";
  return from.surah === to.surah
    ? `${plainSurahName(from.surah)} ${from.ayah}–${to.ayah}`
    : `${plainSurahName(from.surah)} ${from.ayah} ← ${plainSurahName(to.surah)} ${to.ayah}`;
}

// حالة الخطة: تحدّد اللون والعبارة في البطاقة والصفّ معاً.
const useStates = makeTokens((colors) => ({
  closed: { label: "أُقفلت ناقصة", fg: colors.danger, bg: colors.dangerSoft, dot: colors.danger },
  late: { label: "متأخّرة", fg: colors.warning, bg: colors.warningSoft, dot: colors.warning },
  today: { label: "مطلوب اليوم", fg: colors.primaryText, bg: colors.primarySoft, dot: colors.success },
  done: { label: "اكتملت", fg: colors.primaryText, bg: colors.primarySoft, dot: colors.success },
  paused: { label: "موقوفة", fg: colors.textMuted, bg: colors.slate100, dot: colors.textFaint },
  upcoming: { label: "منتظمة", fg: colors.info, bg: colors.infoSoft, dot: colors.info },
}));

/** حالة واحدة لكل خطة من مخرجات المحرّك، تُحسب مرّة وتُستعمل في كل مكان. */
function planState({ plan, view }) {
  const t = view?.totals;
  const todayRow = view?.rows.find((row) => row.kind === "today");
  const missed = view?.rows.filter((row) => row.kind === "missed").length ?? 0;
  const next = view?.rows.find((row) => row.kind === "upcoming");

  const closed = Boolean(t?.closedIncomplete);
  // المتأخّر: جلسة فائتة هذا الشهر، أو جلسة اليوم تحمل مقدار ما تأخّر.
  const late = !closed && (missed > 0 || Boolean(todayRow?.catchUp));
  const key = closed
    ? "closed"
    : late
      ? "late"
      : t?.completed
        ? "done"
        : !plan.isActive
          ? "paused"
          : todayRow
            ? "today"
            : "upcoming";

  return { plan, totals: t, todayRow, next, missed, closed, late, key, needsFollowUp: closed || late };
}

// ثابت لا من colors: الترويسة داكنة في الوضعين، وdarkPalette لا يُعرّف amber100.
const TILE_ACCENT = "#FEF3C7";

/** رقم ثانوي في مربّع شبه شفاف؛ accent للرقم الذي يستدعي عملاً. */
function StatTile({ label, value, accent = false }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.statTile}>
      <AppText variant="subheading" color={accent ? TILE_ACCENT : colors.onPrimary}>
        {value}
      </AppText>
      <AppText variant="micro" color={colors.emerald100} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

function SectionLabel({ text, count, tone }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.sectionLabel}>
      <AppText variant="captionBold" color={tone ?? colors.text}>
        {text}
      </AppText>
      <View style={[styles.countPill, tone ? { backgroundColor: colors.dangerSoft } : null]}>
        <AppText variant="micro" color={tone ?? colors.textMuted}>
          {count}
        </AppText>
      </View>
      <View style={styles.rule} />
    </View>
  );
}

/** بطاقة المتابعة: النسبة والحالة والمطلوب الآن — ما يلزم المعلّم ليتحرّك. */
function FollowUpCard({ item, onOpen }) {
  const colors = useColors();
  const styles = useStyles();
  const STATES = useStates();
  const { plan, totals, todayRow, closed, key } = item;
  const state = STATES[key];

  const headline = closed
    ? amountLabel(totals.remainingLines)
    : todayRow
      ? rangeText(todayRow.from, todayRow.to)
      : amountLabel(totals.perSessionLines);

  return (
    <Card padded={false} style={styles.followCard}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`عرض خطة ${plan.studentName}`}
        style={styles.followInner}
      >
        <View style={styles.followTop}>
          <View style={[styles.dial, { backgroundColor: state.bg, borderColor: state.fg }]}>
            <AppText variant="captionBold" color={state.fg}>
              {totals.progress}٪
            </AppText>
          </View>
          <View style={{ flex: 1, gap: 5 }}>
            <AppText variant="bodyBold" numberOfLines={1}>
              {plan.studentName}
            </AppText>
            <View style={[styles.pill, { backgroundColor: state.bg }]}>
              <AppText variant="micro" color={state.fg} numberOfLines={1}>
                {item.missed > 0 && !closed ? `متأخّر ${item.missed} جلسة` : state.label}
              </AppText>
            </View>
          </View>
        </View>

        <ProgressBar value={totals.progress} height={6} tone={closed ? "danger" : "primary"} />

        <View style={styles.followBody}>
          <AppText variant="micro" color={colors.textMuted}>
            {closed ? "المتبقّي من النطاق" : "المطلوب الآن"}
          </AppText>
          <AppText variant="subheading" numberOfLines={1}>
            {headline}
          </AppText>
          <AppText variant="micro" color={colors.textMuted} numberOfLines={1}>
            {closed
              ? `انتهت ${formatDay(totals.endDate)}`
              : todayRow
                ? `${amountLabel(todayRow.lines)}${todayRow.catchUp ? " · يشمل المتأخّر" : ""}`
                : `القادمة ${WEEKDAYS[item.next?.weekday] ?? "—"}`}
          </AppText>
        </View>
      </Pressable>
    </Card>
  );
}

/** صفّ مضغوط لبقيّة الخطط: اسم وحالة ونسبة، بلا زحام. */
function PlanRow({ item, onOpen }) {
  const colors = useColors();
  const styles = useStyles();
  const STATES = useStates();
  const { plan, totals, todayRow, closed, key } = item;
  const state = STATES[key];
  const isReview = plan.type === 1;

  const detail = closed
    ? `انتهت ${formatDay(totals.endDate)}`
    : todayRow
      ? `اليوم: ${rangeText(todayRow.from, todayRow.to)}`
      : key === "done"
        ? "اكتمل النطاق"
        : key === "paused"
          ? "موقوفة"
          : `القادمة ${WEEKDAYS[item.next?.weekday] ?? "—"}`;

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`عرض خطة ${plan.studentName}`}
      style={styles.row}
    >
      <View style={[styles.dot, { backgroundColor: state.dot }]} />
      <View style={{ flex: 1 }}>
        <AppText variant="bodyBold" numberOfLines={1}>
          {plan.studentName}
        </AppText>
        <AppText variant="micro" color={colors.textMuted} numberOfLines={1}>
          {isReview ? "مراجعة" : "حفظ"} · {detail}
        </AppText>
      </View>
      <AppText variant="captionBold" color={state.fg}>
        {totals.progress}٪
      </AppText>
    </Pressable>
  );
}

export default function PlansScreen() {
  const colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { role } = useAuth();
  const isStaff = hasRole(role, CENTER_ONLY);

  const [type, setType] = useState("all");
  const [search, setSearch] = useState("");

  const today = todayISO();
  const monthKey = today.slice(0, 7);

  // الخطط وسجلات الطلاب في طلبين لا طلب لكل خطة: studentId اختياري في
  // Memorization/All، فنجلب سجلات الجميع مرّة ونوزّعها على الخطط محلياً.
  const { data, error: loadError, loading, reload } = useApi(
    async () => {
      const plans = asList(await getMemorizationPlans());
      const from = plans.reduce((min, plan) => {
        const start = String(plan.startDate).slice(0, 10);
        return !min || start < min ? start : min;
      }, "");
      const records = plans.length ? asList(await getMemorizationRecords(from ? { from } : {})) : [];
      return { plans, records };
    },
    [],
    { fallbackError: "تعذّر تحميل الخطط." },
  );

  // تحديث القائمة عند العودة من شاشة إنشاء خطة.
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const items = useMemo(() => {
    const plans = data?.plans ?? [];
    const byStudent = new Map();
    for (const record of data?.records ?? []) {
      const key = Number(record.studentId);
      if (!byStudent.has(key)) byStudent.set(key, []);
      byStudent.get(key).push(record);
    }

    return plans
      .map((plan) => {
        try {
          const view = buildPlanView({
            plan,
            rawRecords: byStudent.get(Number(plan.studentId)) ?? [],
            calculator: lineCalculator,
            today,
            monthKey,
          });
          return planState({ plan, view });
        } catch {
          return null; // خطة ببيانات غير صالحة لا تُسقط الشاشة
        }
      })
      .filter((item) => item?.totals);
  }, [data, today, monthKey]);

  const shown = useMemo(() => {
    const query = search.trim();
    return items.filter((item) => {
      const isReview = item.plan.type === 1;
      const matchType = type === "all" || (type === "review" ? isReview : !isReview);
      const matchSearch = !query || String(item.plan.studentName ?? "").includes(query);
      return matchType && matchSearch;
    });
  }, [items, type, search]);

  const followUp = useMemo(
    () => shown.filter((item) => item.needsFollowUp).sort((a, b) => b.missed - a.missed),
    [shown],
  );
  const rest = useMemo(() => shown.filter((item) => !item.needsFollowUp), [shown]);

  const summary = useMemo(() => {
    const students = new Set(items.map((item) => item.plan.studentId));
    const dueToday = items.filter((item) => item.todayRow).length;
    const average = items.length
      ? Math.round(items.reduce((sum, item) => sum + item.totals.progress, 0) / items.length)
      : 0;
    const followUp = items.filter((item) => item.needsFollowUp).length;
    return { plans: items.length, students: students.size, dueToday, average, followUp };
  }, [items]);

  const open = (item) => router.push(`/plans/${item.plan.memorizationPlanId}`);

  return (
    <Screen onRefresh={reload}>
      <Hero>
        <View style={styles.heroRow}>
          <ProgressRing percent={summary.average} />

          <View style={{ flex: 1, minWidth: 0, gap: 10 }}>
            <View style={styles.heroTop}>
              <View style={{ flex: 1 }}>
                <AppText variant="heading" color={colors.onPrimary} numberOfLines={2}>
                  خطط الحفظ والمراجعة
                </AppText>
                <AppText variant="micro" color={colors.emerald100} style={{ marginTop: 2 }}>
                  {summary.plans} خطة لـ {summary.students} {summary.students === 1 ? "طالب" : "طالباً"}
                </AppText>
              </View>
              {isStaff ? (
                <Button title="خطة" icon="plus" tone="glass" size="sm" onPress={() => router.push("/plans/new")} />
              ) : null}
            </View>

            <View style={styles.heroTiles}>
              <StatTile label="مطلوب اليوم" value={summary.dueToday} />
              <StatTile label="تحتاج متابعة" value={summary.followUp} accent={summary.followUp > 0} />
            </View>
          </View>
        </View>
      </Hero>

      <View style={{ gap: spacing.md }}>
        <Chips options={TYPE_FILTERS} value={type} onChange={setType} variant="segmented" />
        {isStaff ? <SearchBar value={search} onChangeText={setSearch} placeholder="ابحث باسم الطالب" /> : null}
      </View>

      {loading ? (
        <LoadingView />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={reload} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon="plan"
          title={items.length ? "لا نتائج" : "لا توجد خطط"}
          message={
            items.length
              ? "غيّر المرشّح أو كلمة البحث."
              : isStaff
                ? "أنشئ خطة لأحد طلابك لتظهر هنا."
                : "لم تُسجَّل لك خطة بعد."
          }
          action={
            isStaff && !items.length ? (
              <Button title="إنشاء خطة" icon="plus" onPress={() => router.push("/plans/new")} />
            ) : null
          }
        />
      ) : (
        <>
          {followUp.length ? (
            <View style={{ gap: spacing.md }}>
              <SectionLabel text="تحتاج متابعة" count={followUp.length} tone={colors.danger} />
              <CardRow itemWidth={245}>
                {followUp.map((item) => (
                  <FollowUpCard key={item.plan.memorizationPlanId} item={item} onOpen={() => open(item)} />
                ))}
              </CardRow>
            </View>
          ) : null}

          {rest.length ? (
            <View style={{ gap: spacing.sm }}>
              <SectionLabel text={followUp.length ? "بقيّة الخطط" : "الخطط"} count={rest.length} />
              {rest.map((item) => (
                <PlanRow key={item.plan.memorizationPlanId} item={item} onOpen={() => open(item)} />
              ))}
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  heroRow: { flexDirection: "row", alignItems: "center", gap: 18 },
  heroTop: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  heroTiles: { flexDirection: "row", gap: spacing.sm },
  statTile: {
    flex: 1,
    minWidth: 0,
    gap: 1,
    borderRadius: radius.lg,
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  sectionLabel: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  countPill: {
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.slate100,
    alignItems: "center",
  },
  rule: { flex: 1, height: 1, backgroundColor: colors.border },

  followCard: { padding: spacing.lg },
  followInner: { gap: spacing.md },
  followTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  dial: {
    width: 54,
    height: 54,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  followBody: { gap: 1, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 58,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dot: { width: 9, height: 9, borderRadius: radius.pill },
}));
