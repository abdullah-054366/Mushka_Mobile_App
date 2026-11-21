// أدوات الشهر بصيغة "YYYY-MM".
export const currentMonthKey = (todayIso) => todayIso.slice(0, 7);

export function shiftMonth(monthKey, amount) {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + amount, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthRange(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${monthKey}-01`, to: `${monthKey}-${String(last).padStart(2, "0")}`, days: last };
}

export function formatMonth(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  return new Intl.DateTimeFormat("ar", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
}

export function formatDayDate(iso) {
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00Z`);
  return {
    weekday: new Intl.DateTimeFormat("ar", { weekday: "long", timeZone: "UTC" }).format(d),
    date: new Intl.DateTimeFormat("ar", { day: "numeric", month: "long", timeZone: "UTC" }).format(d),
  };
}
