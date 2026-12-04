import { APP_TIMEZONE } from "@/config";
import { appDateLocale } from "@/lib/appCalendar";

// تاريخ اليوم بصيغة YYYY-MM-DD بتوقيت الرياض.
export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIMEZONE }).format(new Date());
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("ar", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: APP_TIMEZONE,
  }).format(date);
}

export function formatLongToday() {
  return new Intl.DateTimeFormat("ar-SA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: APP_TIMEZONE,
  }).format(new Date());
}

// سطر تاريخ بطاقة الترحيب: "الخميس ١٢ جمادى الآخرة · 3 ديسمبر"
// الهجري بتقويم أم القرى، والميلادي يوم وشهر فقط.
export function formatTodayLine() {
  const now = new Date();
  const gregorian = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
    day: "numeric",
    month: "long",
    timeZone: APP_TIMEZONE,
  }).format(now);
  let hijri;
  try {
    hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: APP_TIMEZONE,
    }).format(now);
  } catch {
    return formatLongToday();
  }
  // إن تجاهل المحرّك التقويم الهجري يخرج الشهر ميلادياً: لا نكرّر التاريخ نفسه.
  const gregorianMonth = gregorian.replace(/[0-9\s]/g, "");
  return hijri.includes(gregorianMonth) ? hijri : `${hijri} · ${gregorian}`;
}

// تحويل الأرقام إلى الأرقام العربية (١٢٣) لتتسق مع واجهة التطبيق.
export const arDigits = (value) => String(value ?? "").replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);

// مثل formatDate لكن بتقويم التطبيق (هجري/ميلادي حسب إعداد المركز).
export function formatAppDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(appDateLocale(), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: APP_TIMEZONE,
  }).format(date);
}
