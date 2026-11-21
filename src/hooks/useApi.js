import { useCallback, useEffect, useRef, useState } from "react";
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
      if (alive.current) setData(result);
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

  return { data, setData, error, loading, reload };
}
