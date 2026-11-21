import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const ToastContext = createContext(null);

export const SUCCESS_MS = 4000;
export const ERROR_MS = 8000; // الأخطاء أطول نصاً وتحتاج وقتاً أطول للقراءة

/**
 * إشعار واحد يظهر أعلى الشاشة فوق كل المحتوى.
 * واحد في كل مرّة: الجديد يحلّ محلّ القديم بدل أن يتكدّسا.
 */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const seq = useRef(0);

  const stop = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const hide = useCallback(() => {
    stop();
    setToast(null);
  }, [stop]);

  const show = useCallback(
    (message, tone = "error", ms) => {
      stop();
      const text = String(message ?? "").trim();
      if (!text) {
        setToast(null);
        return;
      }
      seq.current += 1;
      setToast({ id: seq.current, message: text, tone });
      timer.current = setTimeout(() => setToast(null), ms ?? (tone === "error" ? ERROR_MS : SUCCESS_MS));
    },
    [stop],
  );

  const value = useMemo(
    () => ({
      toast,
      hide,
      show,
      error: (message, ms) => show(message, "error", ms),
      success: (message, ms) => show(message, "success", ms),
      info: (message, ms) => show(message, "info", ms),
      warning: (message, ms) => show(message, "warning", ms),
    }),
    [toast, hide, show],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("استخدم useToast داخل ToastProvider.");
  return context;
}
