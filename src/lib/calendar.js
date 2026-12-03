/**
 * تواريخ التقارير. المدى يُرسل إلى الخادم ميلادياً دائماً؛ الهجري عرضٌ
 * وحدود أشهر، يُحسب هنا بـ Intl بتقويم أم القرى المعتمد في السعودية.
 */

const HIJRI = "islamic-umalqura";

const pad = (n) => String(n).padStart(2, "0");
export const toKey = (date) =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
const fromKey = (key) => new Date(`${key}T00:00:00Z`);

// لغة لاتينية الأرقام عمداً: ar-SA يُخرج أرقاماً عربية-هندية لا يلتقطها \d
// فتصير القيم NaN وتفسد الحدود بصمت.
/** هل يدعم محرّك الجهاز تقويم أم القرى؟ يُفحص مرّة. */
let hijriSupported = null;
export function supportsHijri() {
  if (hijriSupported !== null) return hijriSupported;
  try {
    const sample = new Intl.DateTimeFormat(`en-u-ca-${HIJRI}`, { timeZone: "UTC", year: "numeric" })
      .format(new Date(Date.UTC(2026, 0, 1)));
    hijriSupported = /^1[45]\d\d/.test(sample.replace(/\D/g, ""));
  } catch {
    hijriSupported = false;
  }
  return hijriSupported;
}

const hijriParts = (date) => {
  const parts = new Intl.DateTimeFormat(`en-u-ca-${HIJRI}`, {
    timeZone: "UTC",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const get = (type) => Number(parts.find((part) => part.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
};

const addDays = (date, days) => {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
};

/** تسمية التاريخ بالتقويم المختار. */
export function formatDay(key, calendar) {
  if (!key) return "";
  const date = fromKey(key);
  const locale = calendar === "hijri" && supportsHijri() ? `ar-SA-u-ca-${HIJRI}` : "ar-SA-u-ca-gregory";
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/** اسم الشهر وسنته بالتقويم المختار، من أي يوم داخله. */
export function formatMonth(key, calendar) {
  if (!key) return "";
  const locale = calendar === "hijri" && supportsHijri() ? `ar-SA-u-ca-${HIJRI}` : "ar-SA-u-ca-gregory";
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", month: "long", year: "numeric" })
    .format(fromKey(key));
}

// حدود الشهر الهجري: اليوم الهجري نفسه يعطي البداية مباشرة، والنهاية
// بالمشي للأمام حتى يتغيّر الشهر (29 أو 30 يوماً).
function hijriMonthBounds(key) {
  const anchor = fromKey(key);
  const start = addDays(anchor, -(hijriParts(anchor).day - 1));
  const month = hijriParts(start).month;

  let end = start;
  for (let i = 0; i < 31; i += 1) {
    const next = addDays(end, 1);
    if (hijriParts(next).month !== month) break;
    end = next;
  }

  return { from: toKey(start), to: toKey(end) };
}

function hijriYearBounds(key) {
  // من بداية الشهر الحالي، نقفز شهراً شهراً حتى الشهر 1 ثم حتى الشهر 12.
  let start = fromKey(hijriMonthBounds(key).from);
  for (let i = 0; i < 12 && hijriParts(start).month > 1; i += 1) {
    start = fromKey(hijriMonthBounds(toKey(addDays(start, -1))).from);
  }

  let end = fromKey(hijriMonthBounds(key).to);
  for (let i = 0; i < 12 && hijriParts(end).month < 12; i += 1) {
    end = fromKey(hijriMonthBounds(toKey(addDays(end, 1))).to);
  }

  return { from: toKey(start), to: toKey(end) };
}

/**
 * مدى الفترة بالميلادي. anchor يوم داخل الفترة المطلوبة.
 * period: "week" | "month" | "year". الأسبوع من الأحد إلى السبت في التقويمين.
 */
export function periodRange(period, anchor, calendar) {
  const date = fromKey(anchor);

  if (period === "week") {
    const start = new Date(date);
    start.setUTCDate(start.getUTCDate() - start.getUTCDay());
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 6);
    return { from: toKey(start), to: toKey(end) };
  }

  if (calendar === "hijri" && supportsHijri()) {
    return period === "year" ? hijriYearBounds(anchor) : hijriMonthBounds(anchor);
  }

  if (period === "year") {
    const year = date.getUTCFullYear();
    return { from: `${year}-01-01`, to: `${year}-12-31` };
  }

  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  return {
    from: toKey(new Date(Date.UTC(year, month, 1))),
    to: toKey(new Date(Date.UTC(year, month + 1, 0))),
  };
}

/** تسمية الفترة للعرض وللعنوان في الملف. */
export function periodLabel(period, range, calendar) {
  if (period === "month") return formatMonth(range.from, calendar);
  if (period === "year") {
    const locale = calendar === "hijri" && supportsHijri() ? `ar-SA-u-ca-${HIJRI}` : "ar-SA-u-ca-gregory";
    const year = new Intl.DateTimeFormat(locale, { timeZone: "UTC", year: "numeric" }).format(fromKey(range.from));
    return `سنة ${year}`;
  }
  return `${formatDay(range.from, calendar)} — ${formatDay(range.to, calendar)}`;
}

/** تحريك المرساة بمقدار خطوة كاملة من الفترة. */
export function shiftAnchor(period, anchor, calendar, delta) {
  const range = periodRange(period, anchor, calendar);
  const date = fromKey(delta < 0 ? range.from : range.to);
  date.setUTCDate(date.getUTCDate() + (delta < 0 ? -1 : 1));
  return toKey(date);
}
