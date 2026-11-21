import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

/**
 * ارتفاع لوحة المفاتيح الظاهرة بالبكسل، و0 إن كانت مخفية.
 *
 * نستعمله حيث لا يصلح KeyboardAvoidingView: داخل Modal على أندرويد يقيس
 * المكوّن موضعه في نافذة أخرى فتخرج الحسبة خاطئة. والورقة السفلية ملتصقة
 * بأسفل الشاشة أصلاً، فرفعها بارتفاع اللوحة حساب مباشر لا يحتاج قياساً.
 */
export function useKeyboardHeight() {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", (e) => setHeight(e.endCoordinates?.height ?? 0));
    const hide = Keyboard.addListener("keyboardDidHide", () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return height;
}
