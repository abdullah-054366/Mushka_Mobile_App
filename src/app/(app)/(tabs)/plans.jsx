import { useCallback, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { getMemorizationPlans, updateMemorizationPlanStatus } from "@/api/plans";
import { useAuth } from "@/auth/AuthContext";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import Icon from "@/components/Icon";
import ProgressBar from "@/components/ProgressBar";
import Screen from "@/components/Screen";
import SearchBar from "@/components/SearchBar";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { formatDate } from "@/lib/format";
import { targetSessionCount, WEEKDAYS } from "@/lib/planSchedule";
import { lineCalculator, plainSurahName } from "@/lib/quran";
import { STAFF, hasRole } from "@/lib/roles";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const TYPE_FILTERS = [
  { value: "memorization", label: "خطط الحفظ" },
  { value: "review", label: "خطط المراجعة" },
];

const STATE_FILTERS = [
  { value: "all", label: "الكل" },
  { value: "active", label: "نشطة" },
  { value: "paused", label: "موقوفة" },
];

function PlanCard({ plan, canToggle, busy, onToggle, onOpen }) {
  const colors = useColors();
  const styles = useStyles();
  const isReview = plan.type === 1;
  const target = targetSessionCount(plan, lineCalculator);
  const done = Math.min(plan.completedSessions || 0, target);
  const percent = Math.min(100, Math.round((done / target) * 100));
  const range =
    plan.fromSurah === plan.toSurah
      ? `سورة ${plainSurahName(plan.fromSurah)}`
      : `من ${plainSurahName(plan.fromSurah)} إلى ${plainSurahName(plan.toSurah)}`;
  const days = (plan.daysOfWeek ?? []).map((d) => WEEKDAYS[d]).filter(Boolean).join("، ");

  return (
    <Card style={!plan.isActive && { opacity: 0.68 }}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`عرض خطة ${plan.studentName}`}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="heading" numberOfLines={1}>
              {plan.studentName}
            </AppText>
            <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
              {range}
            </AppText>
          </View>
          <View style={{ alignItems: "flex-end", gap: 4 }}>
            <Badge label={isReview ? "مراجعة" : "حفظ"} tone={isReview ? "sky" : "green"} />
            {!plan.isActive ? <Badge label="موقوفة" tone="slate" /> : null}
          </View>
        </View>

        <View style={styles.progressRow}>
          <AppText variant="caption" color={colors.textMuted} style={{ flex: 1 }}>
            {done} من {target} جلسة
          </AppText>
          <AppText variant="captionBold" color={isReview ? colors.info : colors.primary}>
            {percent}٪
          </AppText>
        </View>
        <ProgressBar value={percent} height={8} tone={isReview ? "gold" : "primary"} />

        <View style={styles.metaRow}>
          <Icon name="calendar" size={13} color={colors.textFaint} />
          <AppText variant="micro" color={colors.textMuted} style={{ flex: 1 }} numberOfLines={1}>
            {days || "بلا أيام"} · {plan.pagesPerSession} صفحة في الجلسة
            {isReview ? ` · ${plan.targetRounds} دورات` : ""}
          </AppText>
        </View>
        <AppText variant="micro" color={colors.textFaint}>
          بدأت {formatDate(plan.startDate)}
        </AppText>
      </Pressable>

      <View style={styles.actions}>
        <Button title="عرض الجدول" icon="record" tone="soft" size="sm" style={{ flex: 1 }} onPress={onOpen} />
        {canToggle ? (
          <Button
            title={plan.isActive ? "إيقاف" : "تفعيل"}
            icon={plan.isActive ? "block" : "checkCircle"}
            tone="ghost"
            size="sm"
            loading={busy}
            onPress={onToggle}
          />
        ) : null}
      </View>
    </Card>
  );
}

export default function PlansScreen() {
  const router = useRouter();
  const { role } = useAuth();
  const isStaff = hasRole(role, STAFF);

  const [type, setType] = useState("memorization");
  const [state, setState] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);
  const toast = useToast();

  const { data, error: loadError, loading, reload, setData } = useApi(getMemorizationPlans, [], {
    fallbackError: "تعذّر تحميل الخطط.",
  });

  // تحديث القائمة عند العودة من شاشة إنشاء خطة.
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const plans = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    const q = search.trim();
    return list.filter((p) => {
      const matchType = type === "review" ? p.type === 1 : p.type !== 1;
      const matchState = state === "all" || (state === "active" ? p.isActive : !p.isActive);
      const matchSearch = !q || String(p.studentName ?? "").includes(q);
      return matchType && matchState && matchSearch;
    });
  }, [data, type, state, search]);

  async function toggle(plan) {
    setBusyId(plan.memorizationPlanId);
    toast.error("");
    try {
      const updated = await updateMemorizationPlanStatus(plan.memorizationPlanId, !plan.isActive);
      setData((cur) => (cur ?? []).map((p) => (p.memorizationPlanId === plan.memorizationPlanId ? updated : p)));
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Screen
      title="خطط الحفظ والمراجعة"
      subtitle={isStaff ? "خطط طلابك ونسبة إنجازها" : "خططك ونسبة إنجازها"}
      onRefresh={reload}
      right={isStaff ? <Button title="خطة" icon="plus" size="sm" onPress={() => router.push("/plans/new")} /> : null}
    >
      <Chips options={TYPE_FILTERS} value={type} onChange={setType} columns={2} />
      <View style={{ gap: spacing.md }}>
        <Chips options={STATE_FILTERS} value={state} onChange={setState} columns={3} size="sm" />
        {isStaff ? <SearchBar value={search} onChangeText={setSearch} placeholder="ابحث باسم الطالب" /> : null}
      </View>


      {loading ? (
        <LoadingView />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={reload} />
      ) : plans.length === 0 ? (
        <EmptyState
          icon="plan"
          title="لا توجد خطط"
          message={isStaff ? "أنشئ خطة لأحد طلابك لتظهر هنا." : "لم تُسجَّل لك خطة بعد."}
          action={isStaff ? <Button title="إنشاء خطة" icon="plus" onPress={() => router.push("/plans/new")} /> : null}
        />
      ) : (
        plans.map((plan) => (
          <PlanCard
            key={plan.memorizationPlanId}
            plan={plan}
            canToggle={isStaff}
            busy={busyId === plan.memorizationPlanId}
            onToggle={() => toggle(plan)}
            onOpen={() => router.push(`/plans/${plan.memorizationPlanId}`)}
          />
        ))
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, marginBottom: spacing.md },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: spacing.md },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderRadius: radius.sm,
  },
}));
