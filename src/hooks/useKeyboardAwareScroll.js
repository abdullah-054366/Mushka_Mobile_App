import { useEffect, useRef } from "react";
import { Keyboard, TextInput } from "react-native";

/**
 * يمرّر الحقل المركَّز إلى فوق لوحة المفاتيح.
 *
 * منذ أن صار edge-to-edge افتراضياً على أندرويد لم تعد النافذة تُصغَّر عند ظهور
 * لوحة المفاتيح، فتوقّف التمرير التلقائي إلى الحقل المركَّز. و`KeyboardAvoidingView`
 * يفرّغ المساحة فقط ولا يمرّر إليها، فنتولّى التمرير هنا.
 *
 *   const scrollRef = useKeyboardAwareScroll();
 *   <ScrollView ref={scrollRef} ...>
 */
export function useKeyboardAwareScroll(extraOffset = 24) {
  const ref = useRef(null);

  useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidShow", () => {
      const input = TextInput.State.currentlyFocusedInput?.();
      const responder = ref.current?.getScrollResponder?.();
      if (!input || !responder?.scrollResponderScrollNativeHandleToKeyboard) return;
      // الوسيط الأخير يمنع السحب لأسفل حين يكون الحقل ظاهراً أصلاً.
      responder.scrollResponderScrollNativeHandleToKeyboard(input, extraOffset, true);
    });
    return () => subscription.remove();
  }, [extraOffset]);

  return ref;
}
