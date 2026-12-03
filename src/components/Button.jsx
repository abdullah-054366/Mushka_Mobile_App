import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import AppText from "@/components/AppText";
import Icon from "@/components/Icon";
import { makeTokens } from "@/lib/appearance";
import { fonts, radius } from "@/theme";

// أزرار الويب: primaryBtn / ghostBtn / dangerBtn في components/AdminUi.jsx
const useTones = makeTokens((colors) => ({
  primary: { bg: colors.primary, fg: colors.onPrimary, pressed: colors.primaryPressed },
  gold: { bg: colors.accentSolid, fg: colors.onPrimary, pressed: colors.primary },
  danger: { bg: colors.dangerSolid, fg: colors.onPrimary, pressed: "#9F1239" },
  ghost: { bg: colors.surface, fg: colors.slate600, border: colors.borderStrong, pressed: colors.slate100 },
  soft: { bg: colors.emerald50, fg: colors.primaryText, pressed: colors.borderAccent },
  light: { bg: colors.surface, fg: colors.primaryText, pressed: colors.emerald50 },
  glass: { bg: "rgba(255,255,255,0.15)", fg: colors.onPrimary, border: "rgba(255,255,255,0.35)", pressed: "rgba(255,255,255,0.25)" },
  // للأسطح الداكنة الثابتة (الترويسة): أبيض في الوضعين، لا يتبع اللوحة.
  onHero: { bg: "#FFFFFF", fg: "#065F46", pressed: "#D1FAE5" },
}));

export default function Button({
  title,
  onPress,
  tone = "primary",
  icon,
  iconAfter,
  loading = false,
  disabled = false,
  size = "md",
  style,
  accessibilityLabel,
}) {
  const TONES = useTones();
  const t = TONES[tone] ?? TONES.primary;
  const isDisabled = disabled || loading;
  const height = size === "sm" ? 40 : size === "lg" ? 52 : 46;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          backgroundColor: pressed && !isDisabled ? t.pressed : t.bg,
          borderWidth: t.border ? 1 : 0,
          borderColor: t.border,
          opacity: isDisabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={t.fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={size === "sm" ? 15 : 17} color={t.fg} /> : null}
          <AppText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={[styles.label, { color: t.fg, fontSize: size === "sm" ? 12 : 14, lineHeight: size === "sm" ? 18 : 20 }]}
          >
            {title}
          </AppText>
          {iconAfter ? <Icon name={iconAfter} size={size === "sm" ? 13 : 15} color={t.fg} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // rounded-xl px-5
  base: { borderRadius: radius.lg, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, maxWidth: "100%" },
  label: { fontFamily: fonts.bold, textAlign: "center", textAlignVertical: "center", includeFontPadding: false, flexShrink: 1 },
});
