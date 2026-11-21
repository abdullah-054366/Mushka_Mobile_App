import { View } from "react-native";
import AppText from "@/components/AppText";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { elevation, radius, spacing } from "@/theme";

// مطابق للويب: rounded-2xl border border-slate-100 bg-white p-5 shadow-sm
export default function Card({
  title,
  hint,
  icon,
  right,
  children,
  style,
  padded = true,
  tone,
}) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View
      style={[
        styles.card,
        padded && styles.padded,
        tone === "muted" && styles.muted,
        style,
      ]}
    >
      {title || right ? (
        <View style={styles.header}>
          {icon ? (
            <View style={styles.iconWrap}>
              <Icon name={icon} size={19} color={colors.primaryText} />
            </View>
          ) : null}
          <View style={{ flex: 2 }}>
            {title ? <AppText variant="heading">{title}</AppText> : null}
            {hint ? (
              <AppText
                variant="caption"
                color={colors.textFaint}
                style={{ marginTop: 2 }}
              >
                {hint}
              </AppText>
            ) : null}
          </View>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl, // rounded-2xl
    borderWidth: 1,
    borderColor: colors.border,
    ...elevation.low,
  },
  muted: { backgroundColor: colors.slate50, ...elevation.none },
  padded: { padding: spacing.xl }, // p-5
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: spacing.lg,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.lg, // rounded-xl
    backgroundColor: colors.emerald50,
    alignItems: "center",
    justifyContent: "center",
  },
}));
