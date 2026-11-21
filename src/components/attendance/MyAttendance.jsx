import { useState } from "react";
import { View } from "react-native";
import { getAttendance } from "@/api/attendance";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Card from "@/components/Card";
import MonthPicker from "@/components/MonthPicker";
import Screen from "@/components/Screen";
import CardRow from "@/components/CardRow";
import StatCard from "@/components/StatCard";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { asList, STATUS_BY_ID, STATUS_TONE } from "@/lib/attendance";
import { todayISO } from "@/lib/format";
import { currentMonthKey, formatDayDate, monthRange } from "@/lib/month";
import { makeStyles, useColors } from "@/lib/appearance";
import { spacing } from "@/theme";

// سجل حضور الطالب لنفسه شهراً بشهر (الـ API يقصر النتائج على الطالب تلقائياً).
export default function MyAttendance() {
  const colors = useColors();
  const styles = useStyles();
  const thisMonth = currentMonthKey(todayISO());
  const [month, setMonth] = useState(thisMonth);
  const { from, to } = monthRange(month);

  const { data, error, loading, reload } = useApi(
    async () =>
      asList(await getAttendance({ from, to })).sort((a, b) => String(b.attendanceDate).localeCompare(String(a.attendanceDate))),
    [month],
    { fallbackError: "تعذّر تحميل سجل الحضور." },
  );

  const records = data ?? [];
  const count = (status) => records.filter((r) => Number(r.status) === status).length;

  return (
    <Screen title="حضوري" subtitle="سجل حضورك في الحلقة" onRefresh={reload}>
      <MonthPicker value={month} onChange={setMonth} maxMonth={thisMonth} />
      {loading ? (
        <LoadingView />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          <CardRow itemWidth={245}>
            <StatCard label="حاضر" value={count(1)} icon="checkCircle" tone="green" />
            <StatCard label="غائب" value={count(2)} icon="close" tone="rose" />
            <StatCard label="متأخر" value={count(3)} icon="history" tone="amber" />
            <StatCard label="مستأذن" value={count(4)} icon="info" tone="sky" />
          </CardRow>
          {records.length === 0 ? (
            <EmptyState icon="calendar" title="لا توجد سجلات" message="لم يُسجَّل حضور في هذا الشهر." />
          ) : (
            <Card padded={false}>
              {records.map((r, i) => {
                const { weekday, date } = formatDayDate(r.attendanceDate);
                const status = STATUS_BY_ID[Number(r.status)];
                return (
                  <View key={r.attendanceId ?? `${r.attendanceDate}-${i}`} style={[styles.row, i > 0 && styles.divider]}>
                    <View style={{ flex: 1 }}>
                      <AppText variant="bodyBold">{weekday}</AppText>
                      <AppText variant="caption" color={colors.textMuted}>
                        {date}
                        {r.halaqaName ? ` · ${r.halaqaName}` : ""}
                      </AppText>
                      {r.notes ? (
                        <AppText variant="caption" color={colors.textMuted}>
                          {r.notes}
                        </AppText>
                      ) : null}
                    </View>
                    <Badge label={status?.label ?? "—"} tone={STATUS_TONE[Number(r.status)] ?? "slate"} />
                  </View>
                );
              })}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
}));
