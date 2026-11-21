import { useState } from "react";
import { KeyboardAvoidingView, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import AppText from "@/components/AppText";
import Icon from "@/components/Icon";
import { useAuth } from "@/auth/AuthContext";
import { isSecondaryRoute } from "@/lib/navigation";
import { useKeyboardAwareScroll } from "@/hooks/useKeyboardAwareScroll";
import { makeStyles, useColors } from "@/lib/appearance";
import { spacing } from "@/theme";

// ترويسة الصفحة مطابقة للويب: h1 text-2xl font-extrabold text-slate-800
// وتحتها text-sm text-slate-400، والخلفية #f6f8f6.
export default function Screen({
  title,
  subtitle,
  titleVariant = "title", // display | title | heading | subheading
  subtitleVariant = "body", // body | caption | micro
  right,
  hero,
  back, // true/false لتجاوز السلوك التلقائي، أو نصّاً لتغيير الكلمة
  footer, // شريط ثابت أسفل الشاشة، خارج منطقة التمرير
  children,
  onRefresh,
  scroll = true,
  edges = ["top"],
  contentStyle,
}) {
  const colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const pathname = usePathname();
  const { role } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useKeyboardAwareScroll();

  async function handleRefresh() {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }

  // الشاشات التي تُفتح من «المزيد» ليست ظاهرة في الشريط السفلي،
  // فتحتاج طريق رجوع واضحاً مثل روابط الرجوع في الويب.
  const showBack = back ?? isSecondaryRoute(role, pathname);
  const backLink = showBack ? (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/more"))}
      accessibilityRole="button"
      accessibilityLabel={typeof back === "string" ? back : "رجوع"}
      style={styles.back}
      hitSlop={8}
    >
      <Icon name="chevronBack" size={16} color={colors.primaryText} />
      <AppText variant="bodyBold" color={colors.primaryText}>
        {typeof back === "string" ? back : "رجوع"}
      </AppText>
    </Pressable>
  ) : null;

  const header = title ? (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <AppText variant={titleVariant}>{title}</AppText>
        {subtitle ? (
          <AppText variant={subtitleVariant} color={colors.slate400} style={{ marginTop: 4 }}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  ) : null;

  const body = (
    <>
      {backLink}
      {hero}
      {header}
      {children}
    </>
  );

  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {/* السلوك صريح على المنصّتين: منذ أن صار edge-to-edge افتراضياً على أندرويد
          لم تعد النافذة تُصغَّر عند ظهور لوحة المفاتيح، فترك behavior فارغاً
          يجعل المكوّن بلا أثر وتغطّي اللوحة المحتوى. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={[styles.content, contentStyle]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  tintColor={colors.primaryText}
                  colors={[colors.primaryText]}
                />
              ) : undefined
            }
          >
            {body}
          </ScrollView>
        ) : (
          <View style={[styles.content, { flex: 1 }, contentStyle]}>{body}</View>
        )}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.xxl, paddingBottom: 36 },
  back: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" },
  footer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderStrong,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
}));
