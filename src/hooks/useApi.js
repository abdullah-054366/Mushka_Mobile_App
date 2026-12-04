import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { apiErrorMessage } from "@/lib/apiError";

// تحميل بيانات من الـ API مع حالة تحميل وخطأ وإعادة تحميل.
export function useApi(loader, deps = [], { fallbackError, enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(enabled);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    if (!enabled) return;
    setError("");
    try {
      const result = await loader();
      // نفس البيانات؟ لا نستبدلها، حتى لا تُعاد تهيئة نموذج يعدّله المستخدم عند العودة للشاشة.
      if (alive.current) {
        setData((current) => (JSON.stringify(current) === JSON.stringify(result) ? current : result));
      }
    } catch (err) {
      if (alive.current) setError(apiErrorMessage(err, fallbackError));
    } finally {
      if (alive.current) setLoading(false);
    }
    // قائمة deps تأتي من موضع النداء وطولها ثابت فيه، فالنشر آمن هنا.
    // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  }, [enabled, ...deps]);

  useEffect(() => {
    setLoading(enabled);
    reload();
  }, [reload, enabled]);

  // التبويبات تبقى محمّلة في الذاكرة، فبلا هذا تبقى البيانات قديمة حتى إعادة فتح التطبيق
  // (مثل معلم أُضيف من تبويب «المدرسون» ولا يظهر في نموذج الحلقة).
  // عند العودة إلى الشاشة نحدّث بصمت؛ أول ظهور يتكفّل به التحميل الأول أعلاه.
  const reloadRef = useRef(reload);
  useEffect(() => {
    reloadRef.current = reload;
  }, [reload]);
  const focusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!focusedOnce.current) {
        focusedOnce.current = true;
        return;
      }
      reloadRef.current();
    }, []),
  );

  return { data, setData, error, loading, reload };
}
