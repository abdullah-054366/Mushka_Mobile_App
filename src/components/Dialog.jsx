import { Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import Notice from "@/components/Notice";
import { useKeyboardAwareScroll } from "@/hooks/useKeyboardAwareScroll";
import { useKeyboardHeight } from "@/hooks/useKeyboardHeight";
import { makeStyles, useColors } from "@/lib/appearance";
import { elevation, radius, spacing } from "@/theme";

// نافذة سفلية للنماذج القصيرة والتأكيدات.
export default function Dialog({
  visible,
  title,
  hint,
  error,
  busy = false,
  onClose,
  onSubmit,
  submitLabel = "حفظ",
  submitTone = "primary",
  submitIcon = "check",
  submitDisabled = false,
  hideCancel = false,
  children,
}) {
  const colors = useColors();
  const styles = useStyles();
  const scrollRef = useKeyboardAwareScroll();
  const keyboard = useKeyboardHeight();
  const insets = useSafeAreaInsets();
  // SafeAreaView يضيف هامش أسفل الشاشة؛ حين تظهر اللوحة تغطّيه فنطرحه
  // حتى لا تُرفع الورقة أكثر من اللازم.
  const lift = keyboard > 0 ? Math.max(keyboard - insets.bottom, 0) : 0;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={busy ? undefined : onClose}>
      <Pressable style={styles.backdrop} onPress={busy ? undefined : onClose} accessibilityLabel="إغلاق" />
      <SafeAreaView edges={["bottom"]} style={[styles.sheet, { marginBottom: lift }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <AppText variant="heading">{title}</AppText>
            {hint ? (
              <AppText variant="caption" color={colors.textMuted}>
                {hint}
              </AppText>
            ) : null}
          </View>
          <Pressable onPress={onClose} disabled={busy} hitSlop={12} accessibilityRole="button" accessibilityLabel="إغلاق">
            <Icon name="close" size={20} color={colors.textMuted} />
          </Pressable>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {children}
          <Notice>{error}</Notice>
        </ScrollView>

        <View style={styles.actions}>
          {hideCancel ? null : (
            <Button title="إلغاء" tone="ghost" style={{ flex: 1 }} disabled={busy} onPress={onClose} />
          )}
          <Button
            title={submitLabel}
            icon={submitIcon}
            tone={submitTone}
            style={{ flex: 1.3 }}
            loading={busy}
            disabled={submitDisabled}
            onPress={onSubmit}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    maxHeight: "88%",
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingTop: spacing.sm,
    ...elevation.float,
  },
  handle: { alignSelf: "center", width: 44, height: 5, borderRadius: radius.pill, backgroundColor: colors.borderStrong },
  header: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  body: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md, gap: spacing.md },
  actions: { flexDirection: "row", gap: spacing.sm, padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border },
}));
