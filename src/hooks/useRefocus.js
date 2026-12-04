import { useCallback, useEffect, useRef } from "react";
import { useFocusEffect } from "expo-router";

/**
 * ينفّذ callback عند العودة إلى الشاشة (لا عند أول ظهور).
 * للشاشات التي تحمّل قوائمها يدوياً بلا useApi، حتى لا تبقى قديمة
 * بعد تعديل في تبويب آخر (حلقة جديدة، طالب جديد…).
 */
export function useRefocus(callback) {
  const ref = useRef(callback);
  useEffect(() => {
    ref.current = callback;
  });
  const seen = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!seen.current) {
        seen.current = true;
        return;
      }
      ref.current();
    }, []),
  );
}
