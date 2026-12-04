import { useEffect, useSyncExternalStore } from "react";
import { getPlatformSettings } from "@/api/account";
import { supportsHijri } from "@/lib/calendar";

/**
 * تقويم العرض الفعلي للمستخدم: تقويم مركزه إن اختاره مسؤول المركز، وإلا تقويم المنصّة
 * (الخادم يحسمه في Settings/platform). مخزَّن مرة واحدة للتطبيق كله، ويُحدَّث بعد
 * دقيقة أو فور حفظ الإعدادات، فلا يُطلب مع كل شاشة.
 */
let calendar = "gregorian";
let loadedAt = 0;
let pending = null;
const listeners = new Set();
const STALE_MS = 60_000;

export const getAppCalendar = () => calendar;

/** لغة Intl لعرض التواريخ بتقويم التطبيق (أرقام عربية). */
export const appDateLocale = () => (calendar === "hijri" && supportsHijri() ? "ar-SA-u-ca-islamic-umalqura" : "ar");

export function setAppCalendar(value) {
  const next = value === "hijri" ? "hijri" : "gregorian";
  loadedAt = Date.now();
  if (next === calendar) return;
  calendar = next;
  listeners.forEach((listener) => listener());
}

export function refreshAppCalendar() {
  if (pending) return pending;
  pending = getPlatformSettings()
    .then((data) => setAppCalendar(data?.calendar))
    .catch(() => {})
    .finally(() => {
      pending = null;
    });
  return pending;
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** يعيد "hijri" أو "gregorian" ويُعيد رسم المكوّن عند تغيّره. */
export function useAppCalendar() {
  const value = useSyncExternalStore(subscribe, getAppCalendar, getAppCalendar);
  useEffect(() => {
    if (Date.now() - loadedAt > STALE_MS) refreshAppCalendar();
  }, []);
  return value;
}
