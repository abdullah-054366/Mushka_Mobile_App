import { Switch, View } from "react-native";
import AppText from "@/components/AppText";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

export default function SwitchRow({ label, hint, value, onValueChange, disabled = false, style }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={[styles.row, style]}>
      <View style={{ flex: 1 }}>
        <AppText variant="bodyBold">{label}</AppText>
        {hint ? (
          <AppText variant="caption" color={colors.textMuted}>
            {hint}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={Boolean(value)}
        onValueChange={onValueChange}
        disabled={disabled}
        accessibilityLabel={label}
        trackColor={{ false: colors.borderStrong, true: colors.emerald600 }}
        thumbColor={colors.onPrimary}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
}));
