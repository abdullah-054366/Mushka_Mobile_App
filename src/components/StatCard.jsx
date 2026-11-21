import { View } from "react-native";
import AppText from "@/components/AppText";
import Icon from "@/components/Icon";
import { makeStyles, makeTokens, useColors } from "@/lib/appearance";
import { elevation, radius, spacing } from "@/theme";

// مطابق لبطاقات الإحصاء في الويب (components/Stats.jsx):
// العنوان text-sm font-semibold text-slate-400، والقيمة text-3xl font-extrabold،
// والأيقونة في مربع h-11 w-11 rounded-xl بلون فاتح.
const useTones = makeTokens((colors) => ({
  green: [colors.emerald50, colors.primaryText],
  gold: [colors.emerald50, colors.primaryText],
  sky: [colors.sky50, colors.sky700],
  amber: [colors.amber50, colors.warning],
  violet: [colors.violet50, colors.violet700],
  rose: [colors.rose50, colors.danger],
  slate: [colors.slate100, colors.slate600],
}));

export default function StatCard({ label, value, note, icon, tone = "green", compact = false, style }) {
  const styles = useStyles();
  const colors = useColors();
  const TONES = useTones();
  const [bg, fg] = TONES[tone] ?? TONES.green;
  return (
    <View style={[styles.card, compact && styles.compact, style]} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.row}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText variant="bodyBold" color={colors.slate400} numberOfLines={1}>
            {label}
          </AppText>
          <AppText variant={compact ? "title" : "stat"} style={{ marginTop: 8 }} numberOfLines={1}>
            {value}
          </AppText>
        </View>
        <View style={[styles.icon, { backgroundColor: bg }, compact && styles.iconCompact]}>
          <Icon name={icon} size={compact ? 18 : 21} color={fg} />
        </View>
      </View>
      {note ? (
        <AppText variant="caption" color={colors.slate400} style={{ marginTop: spacing.lg }} numberOfLines={1}>
          {note}
        </AppText>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    flex: 1,
    minWidth: 155,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    ...elevation.low,
  },
  compact: { minWidth: 140, padding: spacing.lg },
  row: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  icon: { width: 44, height: 44, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  iconCompact: { width: 38, height: 38 },
}));
