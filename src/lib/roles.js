export const ADMINS = ["PlatformAdmin", "Admin"];

// بيانات المركز التشغيلية (طلاب، مدرسون، حضور، خطط، سجلات، حلقات) ملك المركز
// لا المنصّة، فلا تظهر لمدير المنصّة. إدارته: المراكز والحسابات والتدقيق والنظام.
export const CENTER_ONLY = ["CenterAdmin", "Teacher"];

export const ROLE_TITLES = {
  PlatformAdmin: "مسؤول المنصة",
  Admin: "مسؤول المنصة",
  CenterAdmin: "مدير المركز",
  Teacher: "معلم",
  Student: "طالب",
};

export const hasRole = (role, roles) => Boolean(role) && roles.includes(role);

// الأدوار التي تُنشأ من شاشة المستخدمين؛ المعلم والطالب لهما شاشتاهما.
export const CREATABLE_ROLES = ["CenterAdmin", "Admin", "PlatformAdmin"];

const PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
export const generatePassword = (length = 12) =>
  Array.from({ length }, () => PASSWORD_CHARS[Math.floor(Math.random() * PASSWORD_CHARS.length)]).join("");

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const generateCenterCode = (length = 6) =>
  Array.from({ length }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
