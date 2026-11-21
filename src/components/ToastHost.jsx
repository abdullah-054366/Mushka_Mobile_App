import { useEffect, useState } from "react";
import { Animated, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "@/components/AppText";
import Icon from "@/components/Icon";
import { makeStyles, makeTokens } from "@/lib/appearance";
import { useToast } from "@/lib/toast";
import { elevation, radius, spacing } from "@/theme";

const useTones = makeTokens((colors) => ({
  error: { bg: colors.dangerSoft, fg: colors.danger, icon: "close" },
  success: { bg: colors.emerald50, fg: colors.success, icon: "checkCircle" },
  info: { bg: colors.infoSoft, fg: colors.info, icon: "info" },
  warning: { bg: colors.warningSoft, fg: colors.warning, icon: "info" },
}));

// يُركَّب مرّة واحدة في الجذر فوق شجرة التنقّل.
export default function ToastHost() {
  const styles = useStyles();
  const TONES = useTones();
  const insets = useSafeAreaInsets();
  const { toast, hide } = useToast();
  // useState لا useRef: قراءة ref أثناء العرض تخالف قواعد الخطافات،
  // والمُهيّئ الكسول يضمن إنشاء القيمة مرّة واحدة فقط.
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(anim, {
      toValue: toast ? 1 : 0,
      duration: toast ? 220 : 160,
      useNativeDriver: true,
    }).start();
  }, [toast, anim]);

  if (!toast) return null;
  const tone = TONES[toast.tone] ?? TONES.error;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        { top: insets.top + spacing.sm },
        {
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }],
        },
      ]}
    >
      <Pressable
        onPress={hide}
        accessibilityRole="button"
        accessibilityLabel={`${toast.message}. اضغط للإخفاء`}
        accessibilityLiveRegion="polite"
        style={[styles.toast, { backgroundColor: tone.bg }]}
      >
        <Icon name={tone.icon} size={18} color={tone.fg} />
        <AppText variant="bodyBold" color={tone.fg} style={{ flex: 1 }}>
          {toast.message}
        </AppText>
      </Pressable>
    </Animated.View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { position: "absolute", left: spacing.lg, right: spacing.lg, zIndex: 100, elevation: 100 },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
    ...elevation.raised,
  },
}));
