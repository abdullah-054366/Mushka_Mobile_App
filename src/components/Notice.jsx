import { StyleSheet, View } from "react-native";
import AppText from "@/components/AppText";
import { makeTokens } from "@/lib/appearance";
import { radius } from "@/theme";

// مطابق لتنبيهات الويب: rounded-xl p-3 text-sm بخلفية فاتحة
const useTones = makeTokens((colors) => ({
  error: { bg: colors.red50, fg: colors.red700 },
  success: { bg: colors.emerald50, fg: colors.primaryText },
  info: { bg: colors.sky50, fg: colors.sky800 },
  warning: { bg: colors.amber50, fg: colors.amber800 },
}));

export default function Notice({ tone = "error", children, style }) {
  const TONES = useTones();
  if (!children) return null;
  const t = TONES[tone] ?? TONES.error;
  return (
    <View
      style={[styles.box, { backgroundColor: t.bg }, style]}
      accessibilityRole={tone === "error" ? "alert" : undefined}
      accessibilityLiveRegion="polite"
    >
      <AppText variant="body" color={t.fg}>
        {children}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 12, borderRadius: radius.lg },
});
