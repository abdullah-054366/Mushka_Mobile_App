import { Image, KeyboardAvoidingView, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppText from "@/components/AppText";
import { useKeyboardAwareScroll } from "@/hooks/useKeyboardAwareScroll";
import { makeStyles, useColors } from "@/lib/appearance";
import { elevation, fonts, radius, spacing } from "@/theme";

// مطابق لصفحة الدخول في الويب:
// خلفية bg-slate-50، وبطاقة rounded-3xl bg-white p-7 shadow-sm،
// ولوحة جانبية bg-emerald-800 (تظهر هنا أعلى الشاشة لأن الجوال عمود واحد).
export default function AuthShell({ title, subtitle, compactHero = false, children }) {
  const colors = useColors();
  const styles = useStyles();
  const scrollRef = useKeyboardAwareScroll();
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
          <View style={[styles.banner, compactHero && styles.bannerCompact]}>
            <Image
              source={require("../../../assets/images/logo-mark.png")}
              style={[styles.mark, compactHero && styles.markCompact]}
              resizeMode="contain"
              accessibilityRole="image"
              accessibilityLabel="مشكاة"
            />
            <AppText style={styles.brand}>حلقات القرآن</AppText>
            <AppText style={styles.brandNote}>تابع الحفظ والمراجعة والحضور من مكان واحد.</AppText>
          </View>

          <View style={styles.wrap}>
            <View style={styles.card}>
              <AppText variant="title" color={colors.slate900}>
                {title}
              </AppText>
              {subtitle ? (
                <AppText variant="body" color={colors.slate500} style={{ marginTop: 8 }}>
                  {subtitle}
                </AppText>
              ) : null}
              <View style={styles.form}>{children}</View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.primary },
  scroll: { flexGrow: 1, backgroundColor: colors.slate50 },
  banner: { backgroundColor: colors.primary, paddingHorizontal: spacing.xxl, paddingTop: spacing.xxl, paddingBottom: 32, alignItems: "center" },
  bannerCompact: { paddingTop: spacing.lg, paddingBottom: spacing.xxl },
  mark: { width: 66, height: 88, marginBottom: spacing.lg },
  markCompact: { width: 48, height: 64, marginBottom: spacing.md },
  brand: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 46, color: colors.onPrimary, textAlign: "center" },
  brandNote: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 26, color: colors.emerald100, textAlign: "center", marginTop: 6 },
  wrap: { flexGrow: 1, backgroundColor: colors.slate50, padding: spacing.xl },
  // rounded-3xl bg-white p-7 shadow-sm
  card: { backgroundColor: colors.surface, borderRadius: radius.xxl, padding: 26, ...elevation.low },
  form: { marginTop: 26, gap: spacing.xl },
}));
