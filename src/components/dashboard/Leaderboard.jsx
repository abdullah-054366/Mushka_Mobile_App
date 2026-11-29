import { useState } from "react";
import { View } from "react-native";
import { getLeaderboard } from "@/api/leaderboard";
import AppText from "@/components/AppText";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import { ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius, spacing } from "@/theme";

const PERIODS = [
  { value: "currentWeek", label: "هذا الأسبوع" },
  { value: "lastWeek", label: "الأسبوع الماضي" },
  { value: "lastMonth", label: "الشهر الماضي" },
];

// الثلاثة الأوائل بلون؛ الرابع والخامس رقم عادي حتى لا يفقد التمييز معناه.
const MEDALS = ["amber", "slate", "orange"];

function Row({ entry, last }) {
  const colors = useColors();
  const styles = useStyles();
  const medal = MEDALS[entry.rank - 1];
  const tone =
    medal === "amber" ? colors.amber50 :
    medal === "orange" ? colors.amber50 :
    medal === "slate" ? colors.slate100 : colors.surfaceAlt;

  return (
    <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
      <View style={[styles.rank, { backgroundColor: tone }]}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 13 }} color={medal ? colors.accentSolidWarning : colors.slate400}>
          {entry.rank}
        </AppText>
      </View>

      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} numberOfLines={1}>{entry.name}</AppText>
        <AppText variant="caption" color={colors.slate400} numberOfLines={1}>
          {entry.pages > 0 ? `${entry.pages} صفحة` : "بلا تسميع"}
          {entry.sessionDays > 0 ? ` · حضر ${entry.attendedDays} من ${entry.sessionDays}` : ""}
        </AppText>
      </View>

      <View style={[styles.score, { backgroundColor: colors.primarySoft }]}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} color={colors.primaryText}>{entry.score}</AppText>
      </View>
    </View>
  );
}

export default function Leaderboard({ refreshKey }) {
  const [period, setPeriod] = useState("lastWeek");
  const colors = useColors();
  const styles = useStyles();

  const { data, error, loading, reload } = useApi(
    () => getLeaderboard(period),
    [period, refreshKey],
    { fallbackError: "تعذّر تحميل قائمة المتميّزين." },
  );

  const boards = Array.isArray(data) ? data : [];

  // المركز الذي أطفأ اللوحة يرجع قائمة فارغة: لا نعرض بطاقة فارغة.
  if (!loading && !error && boards.length === 0) return null;

  return (
    <Card title="المتميّزون" icon="star">
      <Chips
        options={PERIODS}
        value={period}
        onChange={setPeriod}
        variant="segmented"
        size="sm"
        style={{ marginBottom: spacing.md }}
      />

      {loading ? <LoadingView /> : null}
      {error ? <ErrorState message={error} onRetry={reload} /> : null}

      {!loading && !error
        ? boards.map((board, boardIndex) => (
            <View key={board.halaqaId} style={boardIndex > 0 ? { marginTop: spacing.lg } : null}>
              {boards.length > 1 ? (
                <AppText style={{ fontFamily: fonts.bold, fontSize: 13, marginBottom: spacing.xs }}>
                  {board.halaqaName}
                </AppText>
              ) : null}

              {board.top.length === 0 ? (
                <AppText variant="caption" color={colors.slate400}>
                  {board.notice || "لا نشاط مسجّل في هذه الفترة."}
                </AppText>
              ) : (
                board.top.map((entry, index) => (
                  <Row key={entry.studentId} entry={entry} last={index === board.top.length - 1} />
                ))
              )}
            </View>
          ))
        : null}
    </Card>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rank: {
    width: 32,
    height: 32,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  score: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
}));
