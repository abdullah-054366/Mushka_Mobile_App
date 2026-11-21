import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { getPlatformOverview } from "@/api/centers";
import AppText from "@/components/AppText";
import Card from "@/components/Card";
import CardRow from "@/components/CardRow";
import StatCard from "@/components/StatCard";
import { ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { formatDate } from "@/lib/format";
import { IMPLEMENTED } from "@/lib/navigation";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const monthLabel = (key) => MONTHS[Number(String(key).split("-")[1]) - 1] ?? key;

function GrowthChart({ points }) {
  const colors = useColors();
  const styles = useStyles();
  const max = Math.max(1, ...points.flatMap((p) => [p.centers, p.students]));
  const CHART_HEIGHT = 140;
  return (
    <Card title="نمو المنصة (تراكمي)" hint="آخر 6 أشهر">
      <View style={styles.legend}>
        <Legend color={colors.primaryText} label="طلاب" />
        <Legend color={colors.info} label="مراكز" />
      </View>
      <View style={[styles.chart, { height: CHART_HEIGHT + 40 }]} accessible accessibilityLabel="رسم بياني لنمو الطلاب والمراكز">
        {points.map((p) => (
          <View key={p.month} style={styles.col}>
            <View style={[styles.bars, { height: CHART_HEIGHT }]}>
              <Bar value={p.students} max={max} height={CHART_HEIGHT} color={colors.primaryText} />
              <Bar value={p.centers} max={max} height={CHART_HEIGHT} color={colors.info} />
            </View>
            <AppText variant="caption" color={colors.textMuted}>
              {monthLabel(p.month)}
            </AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}

function Bar({ value, max, height, color }) {
  const styles = useStyles();
  const h = value ? Math.max(3, (value / max) * (height - 18)) : 0;
  return (
    <View style={styles.barWrap}>
      <AppText style={styles.barValue}>{value}</AppText>
      <View style={{ height: h, backgroundColor: color, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
    </View>
  );
}

function Legend({ color, label }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <AppText variant="caption" color={colors.textMuted}>
        {label}
      </AppText>
    </View>
  );
}

// لوحة مسؤول المنصة (مطابقة لـ PlatformOverview في الويب).
export default function PlatformOverview({ refreshKey }) {
  const colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { data, error, loading, reload } = useApi(getPlatformOverview, [refreshKey], {
    fallbackError: "تعذّر تحميل إحصاءات المنصة.",
  });

  if (loading) return <LoadingView />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const rate = data.monthAttendanceRecords
    ? Math.round((data.monthAttendedRecords / data.monthAttendanceRecords) * 100)
    : null;
  const maxActivity = Math.max(1, ...data.topCenters.map((c) => c.monthActivity));
  const canOpenCenter = IMPLEMENTED.has("centers");
  const openCenter = (id) => canOpenCenter && router.push(`/centers/${id}`);

  return (
    <View style={{ gap: spacing.lg }}>
      <CardRow itemWidth={245}>
        <StatCard icon="center" label="المراكز النشطة" value={data.activeCenters} note={`من أصل ${data.totalCenters}`} tone="green" />
        <StatCard icon="student" label="الطلاب النشطون" value={data.activeStudents} note={`من أصل ${data.totalStudents}`} tone="sky" />
        <StatCard icon="person" label="المعلمون" value={data.totalTeachers} tone="violet" />
        <StatCard icon="groups" label="الحلقات" value={data.totalHalaqat} tone="amber" />
        <StatCard icon="shield" label="إجمالي المستخدمين" value={data.totalUsers} tone="slate" />
        <StatCard
          icon="attendance"
          label="الحضور هذا الشهر"
          value={rate === null ? "—" : `${rate}٪`}
          note={`${data.monthAttendedRecords} من ${data.monthAttendanceRecords} تسجيل`}
          tone="rose"
        />
      </CardRow>

      <GrowthChart points={data.growth} />

      <Card title="أكثر المراكز نشاطاً هذا الشهر">
        {data.topCenters.length === 0 ? (
          <AppText variant="body" color={colors.textMuted}>لا نشاط مسجّل هذا الشهر بعد.</AppText>
        ) : (
          <View style={{ gap: 14 }}>
            {data.topCenters.map((c) => (
              <Pressable key={c.centerId} onPress={() => openCenter(c.centerId)} disabled={!canOpenCenter}>
                <View style={styles.activityHead}>
                  <AppText variant="bodyBold" style={{ flex: 1 }} numberOfLines={1}>
                    {c.centerName}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {c.monthActivity} عملية · {c.activeStudents} طالب
                  </AppText>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${(c.monthActivity / maxActivity) * 100}%` }]} />
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </Card>

      <Card title="مراكز بلا نشاط" hint="مراكز نشطة لم تسجّل حضوراً أو حفظاً منذ 14 يوماً أو أكثر.">
        {data.idleCenters.length === 0 ? (
          <AppText variant="body" color={colors.success}>كل المراكز النشطة تعمل بانتظام.</AppText>
        ) : (
          data.idleCenters.map((c, i) => (
            <Pressable
              key={c.centerId}
              onPress={() => openCenter(c.centerId)}
              disabled={!canOpenCenter}
              style={[styles.idleRow, i > 0 && styles.divider]}
            >
              <AppText variant="bodyBold" style={{ flex: 1 }} numberOfLines={1}>
                {c.centerName}
              </AppText>
              <AppText variant="caption" color={colors.warning}>
                {c.lastActivityDate ? `آخر نشاط ${formatDate(c.lastActivityDate)}` : "لم يبدأ بعد"}
              </AppText>
            </Pressable>
          ))
        )}
      </Card>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  legend: { flexDirection: "row", gap: 14, marginBottom: 8 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 3 },
  chart: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  col: { flex: 1, alignItems: "center", gap: 6 },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 3, alignSelf: "stretch", justifyContent: "center" },
  barWrap: { width: 14, justifyContent: "flex-end", alignItems: "center" },
  barValue: { fontSize: 9, lineHeight: 14, color: colors.textMuted },
  activityHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, overflow: "hidden" },
  fill: { height: 8, borderRadius: radius.pill, backgroundColor: colors.primary },
  idleRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
}));
