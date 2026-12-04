import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { getSystemHealth } from "@/api/account";
import { getCenters, getPlatformOverview } from "@/api/centers";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Card from "@/components/Card";
import Icon from "@/components/Icon";
import { ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { arDigits, formatDate } from "@/lib/format";
import { IMPLEMENTED } from "@/lib/navigation";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius, spacing } from "@/theme";

// لوحة مدير المنصة: (ج) حالة الخادم وما يحتاج متابعة أولاً، ثم (أ) المؤشرات والنمو والمراكز الأنشط.
// أهم رقمين (المراكز النشطة وحضور الشهر) في بطاقة الترحيب، فلا نكرّرهما هنا.

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const monthLabel = (key) => MONTHS[Number(String(key).split("-")[1]) - 1] ?? key;

const pct = (used, total) => (total > 0 ? Math.round((used / total) * 100) : null);
// نفس حدود الويب (PlatformHealth): انتباه ثم مضغوط.
const levelOf = (value, warn, high) => (value == null ? null : value >= high ? "high" : value >= warn ? "warn" : "ok");
const LEVEL_LABEL = { ok: "النظام سليم", warn: "يحتاج انتباه", high: "الخادم مضغوط", down: "قاعدة البيانات متوقفة" };
const LEVEL_BADGE = { ok: "green", warn: "amber", high: "rose", down: "rose" };

const formatBytes = (n) => {
  if (n == null) return "—";
  if (n < 1024 ** 3) return `${arDigits((n / 1024 ** 2).toFixed(0))} م.ب`;
  return `${arDigits((n / 1024 ** 3).toFixed(1))} ج.ب`;
};

// بيانات اللوحة تُجلب في الصفحة الرئيسية لأن بطاقة الترحيب تحتاجها أيضاً.
export function usePlatformOverview(refreshKey, enabled = true) {
  return useApi(getPlatformOverview, [refreshKey], {
    fallbackError: "تعذّر تحميل إحصاءات المنصة.",
    enabled,
  });
}

function readHealth(status) {
  if (!status) return null;
  const memUsed =
    status.hostMemoryTotalBytes != null && status.hostMemoryAvailableBytes != null
      ? status.hostMemoryTotalBytes - status.hostMemoryAvailableBytes
      : null;
  const diskUsed =
    status.diskTotalBytes != null && status.diskFreeBytes != null ? status.diskTotalBytes - status.diskFreeBytes : null;
  const cores = status.processorCount || 1;
  const gauges = [
    {
      key: "load",
      label: "الحمل",
      percent: status.loadAverage1 == null ? null : Math.round((status.loadAverage1 / cores) * 100),
      warn: 80,
      high: 120,
    },
    { key: "memory", label: "الذاكرة", percent: memUsed == null ? null : pct(memUsed, status.hostMemoryTotalBytes), warn: 80, high: 92 },
    { key: "disk", label: "القرص", percent: diskUsed == null ? null : pct(diskUsed, status.diskTotalBytes), warn: 80, high: 92 },
  ].map((g) => ({ ...g, level: levelOf(g.percent, g.warn, g.high) }));

  const requests = status.requests;
  const errorRate = requests && requests.requests > 0 ? Math.round((requests.serverErrors / requests.requests) * 100) : 0;
  const levels = [
    ...gauges.map((g) => g.level),
    levelOf(status.databaseLatencyMs, 150, 500),
    levelOf(errorRate, 1, 5),
  ].filter(Boolean);
  const overall = !status.databaseOk ? "down" : levels.includes("high") ? "high" : levels.includes("warn") ? "warn" : "ok";
  return { gauges, overall, status };
}

function Gauge({ gauge }) {
  const colors = useColors();
  const styles = useStyles();
  const barColor =
    gauge.level === "high" ? colors.danger : gauge.level === "warn" ? colors.warning : colors.primary;
  return (
    <View style={styles.gauge} accessible accessibilityLabel={`${gauge.label} ${gauge.percent ?? "غير معروف"}٪`}>
      <AppText variant="micro" color={colors.textMuted}>{gauge.label}</AppText>
      <AppText style={styles.gaugeValue}>{gauge.percent == null ? "—" : `${arDigits(gauge.percent)}٪`}</AppText>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.min(100, gauge.percent ?? 0)}%`, backgroundColor: barColor }]} />
      </View>
    </View>
  );
}

function AlertRow({ alert, first }) {
  const colors = useColors();
  const styles = useStyles();
  const tint = alert.tone === "danger" ? colors.danger : colors.warning;
  return (
    <Pressable
      onPress={alert.onPress}
      disabled={!alert.onPress}
      accessibilityRole="button"
      accessibilityLabel={`${alert.title}، ${alert.detail}`}
      style={({ pressed }) => [styles.alertRow, !first && styles.divider, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      <Icon name={alert.icon} size={19} color={tint} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="bodyBold" numberOfLines={1}>{alert.title}</AppText>
        <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>{alert.detail}</AppText>
      </View>
      {alert.onPress ? (
        <AppText variant="captionBold" color={colors.primaryText}>{alert.action}</AppText>
      ) : null}
    </Pressable>
  );
}

function Kpi({ icon, value, label, bg, fg }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.kpi} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={[styles.kpiIcon, { backgroundColor: bg }]}>
        <Icon name={icon} size={17} color={fg} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText style={styles.kpiValue} numberOfLines={1}>{value}</AppText>
        <AppText variant="micro" color={colors.textMuted} numberOfLines={1}>{label}</AppText>
      </View>
    </View>
  );
}

function GrowthChart({ points }) {
  const colors = useColors();
  const styles = useStyles();
  const max = Math.max(1, ...points.map((p) => p.students));
  const last = points[points.length - 1];
  const HEIGHT = 72;
  return (
    <Card title="نمو المنصة" hint="آخر ٦ أشهر">
      <View style={[styles.chart, { height: HEIGHT }]} accessible accessibilityLabel="رسم بياني لنمو عدد الطلاب">
        {points.map((p, i) => (
          <View
            key={p.month}
            style={[
              styles.bar,
              {
                height: p.students ? Math.max(4, (p.students / max) * HEIGHT) : 2,
                backgroundColor: colors.primary,
                opacity: i === points.length - 1 ? 1 : 0.55,
              },
            ]}
          />
        ))}
      </View>
      <View style={styles.chartLabels}>
        {points.map((p) => (
          <AppText key={p.month} variant="micro" color={colors.textMuted} style={styles.chartLabel} numberOfLines={1}>
            {monthLabel(p.month)}
          </AppText>
        ))}
      </View>
      {last ? (
        <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.sm }}>
          الطلاب {arDigits(last.students)} · المراكز {arDigits(last.centers)}
        </AppText>
      ) : null}
    </Card>
  );
}

export default function PlatformOverview({ overview, refreshKey }) {
  const colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const health = useApi(getSystemHealth, [refreshKey], { fallbackError: "تعذّر قراءة حالة الخادم." });
  const centers = useApi(getCenters, [refreshKey], { fallbackError: "تعذّر تحميل المراكز." });

  const { data, error, loading, reload } = overview;
  if (loading) return <LoadingView />;
  if (error || !data) return <ErrorState message={error || "تعذّر تحميل إحصاءات المنصة."} onRetry={reload} />;

  const canOpenCenter = IMPLEMENTED.has("centers");
  const openCenter = canOpenCenter ? (id) => router.push(`/centers/${id}`) : null;
  const openSettings = IMPLEMENTED.has("settings") ? () => router.push("/settings") : null;
  const h = readHealth(health.data);

  // ما يحتاج متابعة: مراكز خاملة، ومراكز موقوفة، وموارد خادم مرتفعة.
  const alerts = [];
  if (h?.overall === "down") {
    alerts.push({ key: "db", icon: "error", tone: "danger", title: "قاعدة البيانات غير متصلة", detail: "المستخدمون لا يستطيعون الحفظ الآن", action: "التفاصيل", onPress: openSettings });
  }
  data.idleCenters.forEach((c) =>
    alerts.push({
      key: `idle-${c.centerId}`,
      icon: "history",
      tone: "warning",
      title: `${c.centerName} بلا نشاط`,
      detail: c.lastActivityDate ? `آخر نشاط ${formatDate(c.lastActivityDate)}` : "لم يبدأ التسجيل بعد",
      action: "فتح",
      onPress: openCenter && (() => openCenter(c.centerId)),
    }),
  );
  (Array.isArray(centers.data) ? centers.data : [])
    .filter((c) => !c.isActive)
    .forEach((c) =>
      alerts.push({
        key: `off-${c.centerId}`,
        icon: "block",
        tone: "danger",
        title: `${c.centerName} موقوف`,
        detail: "مستخدموه لا يستطيعون الدخول",
        action: "تفعيل",
        onPress: openCenter && (() => openCenter(c.centerId)),
      }),
    );
  h?.gauges
    .filter((g) => g.level === "warn" || g.level === "high")
    .forEach((g) =>
      alerts.push({
        key: `res-${g.key}`,
        icon: "info",
        tone: g.level === "high" ? "danger" : "warning",
        title: `${g.label} ${arDigits(g.percent)}٪`,
        detail:
          g.key === "disk"
            ? `تبقّى ${formatBytes(h.status.diskFreeBytes)}`
            : g.key === "memory"
              ? `المتاح ${formatBytes(h.status.hostMemoryAvailableBytes)}`
              : "الخادم مشغول أكثر من المعتاد",
        action: "التفاصيل",
        onPress: openSettings,
      }),
    );

  const maxActivity = Math.max(1, ...data.topCenters.map((c) => c.monthActivity));

  return (
    <View style={{ gap: spacing.lg }}>
      {/* (ج) حالة الخادم */}
      <Card
        title="حالة الخادم"
        right={h ? <Badge label={LEVEL_LABEL[h.overall]} tone={LEVEL_BADGE[h.overall]} /> : null}
      >
        {health.loading ? (
          <LoadingView />
        ) : health.error || !h ? (
          <Pressable onPress={health.reload} accessibilityRole="button">
            <AppText variant="caption" color={colors.textMuted}>{health.error || "تعذّر قراءة حالة الخادم."} اضغط للإعادة.</AppText>
          </Pressable>
        ) : (
          <View style={styles.gauges}>
            {h.gauges.map((g) => (
              <Gauge key={g.key} gauge={g} />
            ))}
          </View>
        )}
      </Card>

      {/* (ج) يحتاج متابعة */}
      <Card title={alerts.length ? `يحتاج متابعة · ${arDigits(alerts.length)}` : "يحتاج متابعة"}>
        {alerts.length === 0 ? (
          <View style={styles.allGood}>
            <Icon name="checkCircle" size={18} color={colors.success} />
            <AppText variant="body" color={colors.success}>كل شيء يعمل بانتظام.</AppText>
          </View>
        ) : (
          alerts.map((alert, i) => <AlertRow key={alert.key} alert={alert} first={i === 0} />)
        )}
      </Card>

      {/* (أ) المؤشرات 2×2 بدل الشريط الأفقي */}
      <View style={styles.kpis}>
        <Kpi icon="student" value={arDigits(data.activeStudents)} label={`طالب نشط من ${arDigits(data.totalStudents)}`} bg={colors.infoSoft} fg={colors.info} />
        <Kpi icon="person" value={arDigits(data.totalTeachers)} label="معلم" bg={colors.violetSoft} fg={colors.violet} />
        <Kpi icon="groups" value={arDigits(data.totalHalaqat)} label="حلقة" bg={colors.warningSoft} fg={colors.warning} />
        <Kpi icon="shield" value={arDigits(data.totalUsers)} label="مستخدم" bg={colors.surfaceAlt} fg={colors.textMuted} />
      </View>

      {/* (أ) النمو */}
      {data.growth?.length ? <GrowthChart points={data.growth} /> : null}

      {/* (أ) الأكثر نشاطاً */}
      <Card title="الأكثر نشاطاً هذا الشهر">
        {data.topCenters.length === 0 ? (
          <AppText variant="body" color={colors.textMuted}>لا نشاط مسجّل هذا الشهر بعد.</AppText>
        ) : (
          <View style={{ gap: 12 }}>
            {data.topCenters.map((c, i) => (
              <Pressable
                key={c.centerId}
                onPress={openCenter ? () => openCenter(c.centerId) : undefined}
                disabled={!openCenter}
                style={styles.activityRow}
                accessibilityLabel={`${c.centerName}: ${c.monthActivity} عملية`}
              >
                <AppText style={[styles.rank, { color: i === 0 ? colors.warning : colors.textMuted }]}>{arDigits(i + 1)}</AppText>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.activityHead}>
                    <AppText variant="bodyBold" style={{ flex: 1 }} numberOfLines={1}>{c.centerName}</AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {arDigits(c.monthActivity)} عملية · {arDigits(c.activeStudents)} طالب
                    </AppText>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${(c.monthActivity / maxActivity) * 100}%`, backgroundColor: colors.primary }]} />
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </Card>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  gauges: { flexDirection: "row", gap: spacing.sm },
  gauge: { flex: 1, minWidth: 0, backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, padding: 10 },
  gaugeValue: { fontFamily: fonts.extrabold, fontSize: 16, lineHeight: 24, color: colors.text },
  track: { height: 5, borderRadius: radius.pill, backgroundColor: colors.border, overflow: "hidden", marginTop: 4 },
  fill: { height: 5, borderRadius: radius.pill },
  alertRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 11 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  allGood: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  kpis: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  kpi: {
    flexBasis: "47%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  kpiIcon: { width: 34, height: 34, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  kpiValue: { fontFamily: fonts.extrabold, fontSize: 17, lineHeight: 24, color: colors.text },
  chart: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  bar: { flex: 1, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  chartLabels: { flexDirection: "row", gap: 8, marginTop: 4 },
  chartLabel: { flex: 1, textAlign: "center" },
  activityRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  rank: { fontFamily: fonts.bold, fontSize: 13, width: 14, textAlign: "center" },
  activityHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 5 },
}));
