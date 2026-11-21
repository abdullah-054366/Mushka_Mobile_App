import { View } from "react-native";
import { getSystemStatus } from "@/api/account";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import { ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return "غير معروف";
  const units = ["بايت", "ك.ب", "م.ب", "ج.ب"];
  let value = Number(bytes);
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

const formatStamp = (value) =>
  value
    ? new Intl.DateTimeFormat("ar", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Riyadh",
      }).format(new Date(value))
    : "—";

export default function SystemStatus() {
  const colors = useColors();
  const styles = useStyles();
  const { data, error, loading, reload } = useApi(getSystemStatus, [], { fallbackError: "تعذّر تحميل حالة النظام." });

  if (loading) return <LoadingView />;
  if (error || !data) return <ErrorState message={error || "تعذّر تحميل حالة النظام."} onRetry={reload} />;

  const items = [
    ["المستخدمون", `${data.activeUsers} / ${data.users}`],
    ["المراكز", `${data.activeCenters} / ${data.centers}`],
    ["المعلمون", data.teachers],
    ["الطلاب", data.students],
    ["الحلقات", data.halaqat],
    ["سجلات الحفظ", data.memorizationRecords],
    ["سجلات الحضور", data.attendanceRecords],
    ["سجلات التدقيق", data.auditEntries],
  ];

  return (
    <Card title="حالة النظام" hint="القيم حيّة من الخادم وقاعدة البيانات." icon="info">
      <View style={styles.badges}>
        <Badge
          label={`قاعدة البيانات: ${data.databaseOk ? "متصلة" : "غير متصلة"}`}
          tone={data.databaseOk ? "green" : "rose"}
        />
        <Badge label={`الحجم: ${formatBytes(data.databaseSizeBytes)}`} tone="slate" />
        <Badge label={`الإصدار: ${data.version}`} tone="slate" />
        <Badge label={`البيئة: ${data.environment}`} tone="slate" />
      </View>

      <View style={styles.grid}>
        {items.map(([label, value]) => (
          <View key={label} style={styles.cell}>
            <AppText variant="micro" color={colors.textMuted} numberOfLines={1}>
              {label}
            </AppText>
            <AppText variant="heading">{value}</AppText>
          </View>
        ))}
      </View>

      <AppText variant="micro" color={colors.textFaint} style={{ marginTop: spacing.md }}>
        تشغيل الخادم منذ {formatStamp(data.startedAtUtc)}
        {data.lastAuditAt ? ` · آخر عملية ${formatStamp(data.lastAuditAt)}` : ""}
      </AppText>

      <Button title="تحديث" icon="refresh" tone="ghost" size="sm" onPress={reload} style={{ marginTop: spacing.md }} />
    </Card>
  );
}

const useStyles = makeStyles((colors) => ({
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: spacing.md },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  cell: {
    flexGrow: 1,
    minWidth: "46%",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
}));
