// نظام تصميم مطابق لموقع الويب: ألوان Tailwind نفسها، وخط Tajawal، وخلفية #f6f8f6.
const palette = {
  slate50: "#F8FAFC",
  slate100: "#F1F5F9",
  slate200: "#E2E8F0",
  slate300: "#CBD5E1",
  slate400: "#94A3B8",
  slate500: "#64748B",
  slate600: "#475569",
  slate700: "#334155",
  slate800: "#1E293B",
  slate900: "#0F172A",
  emerald50: "#ECFDF5",
  emerald100: "#D1FAE5",
  emerald200: "#A7F3D0",
  emerald600: "#059669",
  emerald700: "#047857",
  emerald800: "#065F46",
  emerald900: "#064E3B",
  teal700: "#0F766E",
  rose50: "#FFF1F2",
  rose100: "#FFE4E6",
  rose600: "#E11D48",
  rose700: "#BE123C",
  red50: "#FEF2F2",
  red700: "#B91C1C",
  amber50: "#FFFBEB",
  amber100: "#FEF3C7",
  amber500: "#F59E0B",
  amber700: "#B45309",
  amber800: "#92400E",
  sky50: "#F0F9FF",
  sky100: "#E0F2FE",
  sky500: "#0EA5E9",
  sky700: "#0369A1",
  sky800: "#075985",
  violet50: "#F5F3FF",
  violet700: "#6D28D9",
  white: "#FFFFFF",
};

export const lightColors = {
  ...palette,

  // أسماء دلالية مطابقة لاستخدام الويب
  primary: palette.emerald800, // خلفيات خضراء: لا تتغير في الوضع الليلي
  primaryPressed: palette.emerald900,
  accentSolid: palette.emerald700,
  dangerSolid: palette.rose700,
  primaryText: palette.emerald800, // نص أخضر
  focus: palette.emerald600,
  borderAccent: palette.emerald100,
  borderDanger: palette.rose100,
  borderWarning: palette.amber100,
  borderInfo: palette.sky100,
  accentSolidWarning: palette.amber700,
  accentSolidInfo: palette.sky700,
  primaryStrong: palette.emerald900,
  primaryMid: palette.emerald700,
  primarySoft: palette.emerald50,
  onPrimary: palette.white,

  background: "#F6F8F6", // خلفية الصفحة في :root
  surface: palette.white,
  surfaceAlt: palette.slate50,
  border: palette.slate100, // حدود البطاقات
  borderStrong: palette.slate200, // حدود الحقول

  text: palette.slate800,
  textStrong: palette.slate900,
  textBody: palette.slate600,
  textMuted: palette.slate500,
  textFaint: palette.slate400,

  success: palette.emerald700,
  successSoft: palette.emerald50,
  danger: palette.rose700,
  dangerSoft: palette.rose50,
  warning: palette.amber700,
  warningSoft: palette.amber50,
  info: palette.sky700,
  infoSoft: palette.sky50,
  violet: palette.violet700,
  violetSoft: palette.violet50,

  overlay: "rgba(15,23,42,0.4)", // bg-slate-900/40
};

// الوضع الليلي: نفس القيم الموجودة في html.dark داخل styles.css في الويب حرفياً.
const darkPalette = {
  ...palette,
  slate50: "#0F1915", // bg-slate-50 / #f6f8f6
  slate100: "#1D2A24", // bg-slate-100
  slate200: "#26352D",
  slate300: "#64748B", // text-slate-300
  slate400: "#8494A5",
  slate500: "#A3B1BF",
  slate600: "#CBD5E1",
  slate700: "#CBD5E1",
  slate800: "#F1F5F9",
  slate900: "#F1F5F9",
  emerald50: "#12291F",
  emerald100: "#D1FAE5", // كنص
  emerald700: "#34D399",
  emerald800: "#6EE7B7",
  emerald900: "#6EE7B7",
  rose50: "#2C1518",
  rose600: "#FB7185",
  rose700: "#FDA4AF",
  red50: "#2C1518",
  red700: "#FCA5A5",
  amber50: "#2B2410",
  amber700: "#FCD34D",
  amber800: "#FDE68A",
  sky50: "#10222D",
  sky700: "#7DD3FC",
  sky800: "#BAE6FD",
  violet50: "#1F1A33",
  violet700: "#C4B5FD",
};

export const darkColors = {
  ...darkPalette,

  primary: "#065F46", // bg-emerald-800 لا يُستبدل في الويب
  primaryPressed: "#064E3B",
  accentSolid: "#047857",
  dangerSolid: "#BE123C",
  primaryText: "#6EE7B7", // text-emerald-800
  primaryStrong: "#064E3B",
  primaryMid: "#34D399",
  primarySoft: "#12291F",
  focus: "#059669",
  onPrimary: "#FFFFFF",

  background: "#0C1411", // html.dark
  surface: "#15201B", // bg-white
  surfaceAlt: "#0F1915", // bg-slate-50
  border: "#26352D", // border-slate-100/200/300
  borderStrong: "#2A3B32", // حدود الحقول
  borderAccent: "#1F4A37", // border-emerald-100/200
  borderDanger: "#5A2A30", // border-rose-100/200
  borderWarning: "#5A4A1C", // border-amber-200
  borderInfo: "#1F4558", // border-sky-200
  accentSolidWarning: "#B45309",
  accentSolidInfo: "#0369A1",

  text: "#F1F5F9",
  textStrong: "#F1F5F9",
  textBody: "#CBD5E1",
  textMuted: "#A3B1BF",
  textFaint: "#8494A5",

  success: "#34D399",
  successSoft: "#12291F",
  danger: "#FDA4AF",
  dangerSoft: "#2C1518",
  warning: "#FCD34D",
  warningSoft: "#2B2410",
  info: "#7DD3FC",
  infoSoft: "#10222D",
  violet: "#C4B5FD",
  violetSoft: "#1F1A33",

  overlay: "rgba(0,0,0,0.6)",
};


// ترويسة لوحة المعلومات في الويب: bg-gradient-to-l from-emerald-900 via-emerald-800 to-teal-700
export const gradients = {
  hero: "linear-gradient(to left, #064E3B 0%, #065F46 50%, #0F766E 100%)",
};

// خط Tajawal، نفس أوزان الويب
export const fonts = {
  regular: "Tajawal_400Regular",
  medium: "Tajawal_500Medium",
  // Tajawal لا يملك وزن 600؛ والويب يرقّي font-semibold إلى 700 لأن
  // styles.css فيه font-synthesis:none. نطابق ذلك هنا.
  semibold: "Tajawal_700Bold",
  bold: "Tajawal_700Bold",
  extrabold: "Tajawal_800ExtraBold",
  // خط اسم «وِرْد» في الشعار فقط
  brand: "ReemKufi_700Bold",
};

// مقاسات Tailwind بالبكسل
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export const radius = { sm: 6, md: 8, lg: 12, xl: 16, xxl: 24, pill: 9999 };

// ظلال Tailwind
export const elevation = {
  none: {},
  low: { boxShadow: "0px 1px 2px 0px rgba(0,0,0,0.05)" }, // shadow-sm
  card: { boxShadow: "0px 1px 2px 0px rgba(0,0,0,0.05)" }, // shadow-sm
  raised: { boxShadow: "0px 10px 15px -3px rgba(0,0,0,0.1), 0px 4px 6px -4px rgba(0,0,0,0.1)" }, // shadow-lg
  float: { boxShadow: "0px 25px 50px -12px rgba(0,0,0,0.25)" }, // shadow-2xl
};
