import { StyleSheet, View } from "react-native";
import Gradient from "@/components/Gradient";
import { radius, spacing } from "@/theme";

// مطابق لترويسة لوحة المعلومات في الويب:
// rounded-3xl bg-gradient-to-l from-emerald-900 via-emerald-800 to-teal-700 p-6 text-white
export default function Hero({ children, style, contentStyle, rounded = true }) {
  return (
    <Gradient preset="hero" style={[styles.hero, rounded && styles.rounded, style]}>
      <View style={[styles.content, contentStyle]}>{children}</View>
    </Gradient>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: "hidden" },
  rounded: { borderRadius: radius.xxl }, // rounded-3xl
  content: { padding: spacing.xxl, gap: 6 },
});
