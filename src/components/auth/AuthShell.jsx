import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Easing, KeyboardAvoidingView, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppText from "@/components/AppText";
import { useKeyboardAwareScroll } from "@/hooks/useKeyboardAwareScroll";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, spacing } from "@/theme";

// تصميم «الهوية» لوِرْد: خلفية عاجية، الرمز والاسم في الأعلى، والنموذج مباشرة تحته.
const IVORY = "#F7F5EF";
const LIGHT_BG = "#F6F8F6";

export const isLightTheme = (colors) => colors.background === LIGHT_BG;

export default function AuthShell({ title, subtitle, compactHero = false, children }) {
  const colors = useColors();
  const styles = useStyles();
  const scrollRef = useKeyboardAwareScroll();
  const light = isLightTheme(colors);

  // حركة الدخول: الشعار ينزل من الأعلى، والعنوان والنموذج يصعدان من الأسفل،
  // ثم يطفو الرمز بهدوء صعوداً ونزولاً.
  // المُهيّئ الكسول في useState ينشئ القيمة مرّة واحدة فتبقى ثابتة بين العروض،
  // بلا قراءة ‎.current‎ أثناء العرض التي تخالف قواعد الخطافات.
  const [hero] = useState(() => new Animated.Value(0));
  const [body] = useState(() => new Animated.Value(0));
  const [float] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let loop;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          hero.setValue(1);
          body.setValue(1);
          return;
        }
        Animated.stagger(140, [
          Animated.timing(hero, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.spring(body, { toValue: 1, friction: 8, tension: 50, useNativeDriver: true }),
        ]).start();
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(float, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(float, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ])
        );
        loop.start();
      });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [hero, body, float]);

  const heroStyle = {
    opacity: hero,
    transform: [{ translateY: hero.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] }) }],
  };
  const bodyStyle = {
    opacity: body,
    transform: [{ translateY: body.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }],
  };
  const floatStyle = {
    transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }],
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.scroll, compactHero && styles.scrollCompact]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[styles.hero, heroStyle]}>
            <Animated.Image
              source={
                light
                  ? require("../../../assets/images/logo-mark-green.png")
                  : require("../../../assets/images/logo-mark.png")
              }
              style={[compactHero ? styles.markCompact : styles.mark, floatStyle]}
              resizeMode="contain"
              accessibilityRole="image"
              accessibilityLabel="وِرْد"
            />
            <AppText style={[styles.brand, compactHero && styles.brandCompact]}>وِرْد</AppText>
            <AppText style={styles.tagline}>وِردك اليومي مع القرآن</AppText>
          </Animated.View>

          <Animated.View style={[styles.bodyWrap, bodyStyle]}>
          <View style={styles.heading}>
            <AppText variant="title" color={colors.text} style={styles.center}>
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="body" color={colors.textMuted} style={styles.center}>
                {subtitle}
              </AppText>
            ) : null}
          </View>

          <View style={styles.form}>{children}</View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => {
  const bg = isLightTheme(colors) ? IVORY : colors.background;
  return {
    safe: { flex: 1, backgroundColor: bg },
    scroll: { flexGrow: 1, backgroundColor: bg, paddingHorizontal: 28, paddingTop: 48, paddingBottom: 32, gap: 28 },
    scrollCompact: { paddingTop: 24, gap: 22 },
    hero: { alignItems: "center", width: "100%" },
    center: { width: "100%", textAlign: "center", writingDirection: "rtl" },
    mark: { width: 72, height: 72 },
    markCompact: { width: 52, height: 52 },
    brand: { fontFamily: fonts.brand, fontSize: 54, lineHeight: 84, color: colors.primaryText, textAlign: "center", width: "100%" },
    brandCompact: { fontSize: 40, lineHeight: 64 },
    tagline: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 24, color: colors.textMuted, textAlign: "center", width: "100%" },
    bodyWrap: { gap: 28 },
    heading: { gap: 6, alignItems: "center", width: "100%" },
    form: { gap: spacing.xl },
  };
});
