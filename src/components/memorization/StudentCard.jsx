import { Pressable, View } from "react-native";
import AppText from "@/components/AppText";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { elevation, radius, spacing } from "@/theme";

// مُشغِّل اختيار الطالب: بطاقة بصورة واسم وحلقة، لا حقل قائمة.
export default function StudentCard({ name, group, placeholder, onPress, disabled }) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={name ? `الطالب: ${name}` : placeholder}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, disabled && { opacity: 0.6 }]}
    >
      {name ? (
        <Avatar name={name} size={42} />
      ) : (
        <View style={styles.empty}>
          <Icon name="student" size={20} color={colors.textFaint} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="subheading" color={name ? colors.text : colors.textFaint} numberOfLines={1}>
          {name ?? placeholder}
        </AppText>
        {group ? (
          <AppText variant="caption" color={colors.textFaint} numberOfLines={1} style={{ marginTop: 1 }}>
            {group}
          </AppText>
        ) : null}
      </View>
      <Icon name="chevronForward" size={17} color={colors.textFaint} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: 14,
    ...elevation.low,
  },
  pressed: { backgroundColor: colors.emerald50, borderColor: colors.borderAccent },
  empty: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
}));
