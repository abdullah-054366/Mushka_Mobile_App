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

// أوسمة للثلاثة الأوائل؛ الرابع والخامس رقم عادي حتى لا يفقد الوسام معناه.
// ألوان معدنية ثابتة لا تتبع الوضع الليلي: الذهب ذهب في الحالتين.
// شكل الوسام: دائرة بحلقة أغمق وشريط معلّق تحتها، والرقم بالأرقام العربية.
const MEDALS = [
  { name: "ذهبي", bg: "#FDE68A", border: "#FACC15", ribbon: "#EAB308", text: "#B45309", digit: "١" },
  { name: "فضي", bg: "#DCE7F2", border: "#B9CCDF", ribbon: "#A9BFD4", text: "#7D96AF", digit: "٢" },
  { name: "برونزي", bg: "#F8C99A", border: "#E3A266", ribbon: "#D38C4E", text: "#B45F1C", digit: "٣" },
];

function Medal({ medal, label }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View accessibilityLabel={label} style={styles.medal}>
      <View style={[styles.ribbon, { backgroundColor: medal.ribbon }]}>
        {/* شق على شكل V أسفل الشريط بلون البطاقة */}
        <View style={[styles.notch, { borderBottomColor: colors.surface }]} />
      </View>
      <View style={[styles.medalCircle, { backgroundColor: medal.bg, borderColor: medal.border }]}>
        <AppText style={{ fontFamily: fonts.extrabold, fontSize: 12, lineHeight: 16, includeFontPadding: false }} color={medal.text}>
          {medal.digit}
        </AppText>
      </View>
    </View>
  );
}

const ORDINALS = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس"];

// أرقام المراكز كلها بالأرقام العربية (١٢٣…) لتتسق مع الأوسمة.
const toArabicDigits = (n) => String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);

function Row({ entry, last }) {
  const colors = useColors();
  const styles = useStyles();
  const medal = MEDALS[entry.rank - 1];
  const place = ORDINALS[entry.rank - 1] ?? String(entry.rank);

  return (
    <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
      {medal ? (
        <Medal medal={medal} label={`المركز ${place}، وسام ${medal.name}`} />
      ) : (
        <View accessibilityLabel={`المركز ${place}`} style={[styles.rank, { backgroundColor: colors.surfaceAlt }]}>
          <AppText style={{ fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, includeFontPadding: false }} color={colors.slate400}>
            {toArabicDigits(entry.rank)}
          </AppText>
        </View>
      )}

      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }} numberOfLines={1}>{entry.name}</AppText>
        <AppText variant="caption" color={colors.slate400} numberOfLines={1}>
          {medal ? `وسام ${medal.name} · ` : ""}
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
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  medal: {
    width: 26,
    height: 33,
    alignItems: "center",
  },
  medalCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  ribbon: {
    position: "absolute",
    top: 18,
    width: 14,
    height: 15,
    overflow: "hidden",
  },
  notch: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderBottomWidth: 4,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  score: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
}));
