import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts } from "@/theme";

// زر بإطار أخضر لشاشات الدخول والتسجيل (تصميم «الهوية»).
// النص في المنتصف تماماً، بسطر واحد، وبارتفاع سطر يتسع للحروف العربية.
export default function OutlineButton({ title, icon, onPress, loading = false, disabled = false, height = 52, style }) {
  const colors = useColors();
  const styles = useStyles();
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        { height, opacity: isDisabled ? 0.55 : 1 },
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primaryText} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={18} color={colors.primaryText} /> : null}
          <Text style={styles.label} numberOfLines={1}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  base: {
    width: "100%",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.primaryText,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  pressed: { backgroundColor: colors.emerald50 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  label: {
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 26,
    color: colors.primaryText,
    textAlign: "center",
    includeFontPadding: false,
    textAlignVertical: "center",
  },
}));
