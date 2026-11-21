import { Pressable, View } from "react-native";
import AppText from "@/components/AppText";
import Icon from "@/components/Icon";
import { makeStyles, makeTokens, useColors } from "@/lib/appearance";
import { elevation, radius, spacing } from "@/theme";

// بطاقة تنقّل سريع. نفس هيئة بطاقات الويب:
// rounded-2xl border border-slate-100 bg-white p-5 shadow-sm
// وأيقونة في مربع h-11 w-11 rounded-xl بلون فاتح.
const useTones = makeTokens((colors) => ({
  green: [colors.emerald50, colors.primaryText],
  sky: [colors.sky50, colors.info],
  amber: [colors.amber50, colors.warning],
  violet: [colors.violet50, colors.violet],
  rose: [colors.rose50, colors.danger],
}));

export default function ActionCard({ icon, title, subtitle, tone = "green", onPress }) {
  const styles = useStyles();
  const colors = useColors();
  const TONES = useTones();
  const [bg, fg] = TONES[tone] ?? TONES.green;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}: ${subtitle}` : title}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.icon, { backgroundColor: bg }]}>
        <Icon name={icon} size={21} color={fg} />
      </View>
      <AppText variant="bodyBold" numberOfLines={1} style={{ marginTop: spacing.md }}>
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="caption" color={colors.textFaint} numberOfLines={1} style={{ marginTop: 2 }}>
          {subtitle}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    flex: 1,
    minWidth: 150,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    ...elevation.low,
  },
  pressed: { backgroundColor: colors.emerald50, borderColor: colors.borderAccent },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
}));
