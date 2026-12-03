import { ADMINS, CENTER_ONLY } from "@/lib/roles";

// المصدر الوحيد لعناصر التنقل (مطابق للويب). name = اسم ملف التبويب في (tabs).
export const NAV_ITEMS = [
  { name: "index", href: "/", label: "الرئيسية", icon: "home" },
  { name: "student", href: "/student", label: "ملفي وجدول الحفظ", short: "ملفي", icon: "book", roles: ["Student"] },
  { name: "centers", href: "/centers", label: "المراكز", icon: "center", roles: ADMINS },
  { name: "users", href: "/users", label: "المستخدمون", icon: "shield", roles: ADMINS },
  { name: "groups", href: "/groups", label: "الحلقات", icon: "groups", roles: ["CenterAdmin"] },
  { name: "teachers", href: "/teachers", label: "المدرسون", icon: "person", roles: ["CenterAdmin"] },
  { name: "students", href: "/students", label: "الطلاب", icon: "student", roles: CENTER_ONLY },
  { name: "memorization", href: "/memorization", label: "تسجيل الحفظ", short: "الحفظ", icon: "memorize", roles: ["Teacher"] },
  { name: "attendance", href: "/attendance", label: "الحضور والغياب", short: "الحضور", icon: "attendance", roles: [...CENTER_ONLY, "Student"] },
  { name: "plans", href: "/plans", label: "خطط الحفظ", short: "الخطط", icon: "plan", roles: [...CENTER_ONLY, "Student"] },
  { name: "student-record", href: "/student-record", label: "سجل الطالب", short: "السجل", icon: "record", roles: [...CENTER_ONLY, "Student"] },
  { name: "reports", href: "/reports", label: "تصدير التقارير", short: "التقارير", icon: "record", roles: CENTER_ONLY },
  { name: "audit", href: "/audit", label: "سجل التدقيق", short: "التدقيق", icon: "history", roles: ADMINS },
  { name: "settings", href: "/settings", label: "الإعدادات", icon: "settings" },
];

// كل شاشات الويب منفّذة في تطبيق الجوال.
export const IMPLEMENTED = new Set(NAV_ITEMS.map((item) => item.name));

// ما يظهر مباشرة في الشريط السفلي لكل دور؛ الباقي في «المزيد» (مطابق للويب).
const MOBILE_PRIMARY = {
  Student: ["index", "student", "plans", "attendance"],
  Teacher: ["index", "attendance", "memorization", "plans"],
  CenterAdmin: ["index", "groups", "teachers", "students"],
  Admin: ["index", "centers", "users", "audit"],
  PlatformAdmin: ["index", "centers", "users", "audit"],
};

export function getNavItems(role) {
  return NAV_ITEMS.filter((item) => IMPLEMENTED.has(item.name) && (!item.roles || item.roles.includes(role)));
}

export function getMobileNav(role) {
  const all = getNavItems(role);
  const primaryNames = MOBILE_PRIMARY[role] ?? ["index"];
  const primary = primaryNames.map((name) => all.find((item) => item.name === name)).filter(Boolean);
  const more = all.filter((item) => !primaryNames.includes(item.name));
  return { primary, more };
}

/**
 * هل هذا المسار من شاشات «المزيد» لهذا الدور؟
 * شاشات «المزيد» ليست ظاهرة في الشريط السفلي، فتحتاج رابط رجوع.
 * المسارات الفرعية (تفاصيل طالب، جدول خطة…) ليست عناصر تنقّل ولها ترويسة خاصة بها.
 */
export function isSecondaryRoute(role, pathname) {
  const path = String(pathname || "").split("?")[0].replace(/\/$/, "") || "/";
  const item = NAV_ITEMS.find((nav) => nav.href === path);
  if (!item) return false;
  const { more } = getMobileNav(role);
  return more.some((nav) => nav.name === item.name);
}
