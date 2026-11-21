export const ATTENDANCE_STATUSES = [
  { value: 1, label: "حاضر", short: "ح", tone: "green" },
  { value: 2, label: "غائب", short: "غ", tone: "rose" },
  { value: 3, label: "متأخر", short: "م", tone: "amber" },
  { value: 4, label: "مستأذن", short: "ذ", tone: "sky" },
];

export const STATUS_BY_ID = Object.fromEntries(ATTENDANCE_STATUSES.map((s) => [s.value, s]));

export const STATUS_TONE = { 1: "green", 2: "rose", 3: "amber", 4: "sky" };

/**
 * ألوان الحالة الثلاثة: النصّ والخلفية الفاتحة والحدّ.
 * الصفّ كلّه يأخذ خلفية حالته، فتُقرأ القائمة بنظرة واحدة.
 */
export function statusTone(colors, value) {
  switch (Number(value)) {
    case 1:
      return { fg: colors.success, bg: colors.emerald50, border: colors.borderAccent, solid: colors.accentSolid };
    case 2:
      return { fg: colors.danger, bg: colors.rose50, border: colors.borderDanger, solid: colors.dangerSolid };
    case 3:
      return { fg: colors.warning, bg: colors.amber50, border: colors.borderWarning, solid: colors.accentSolidWarning };
    case 4:
      return { fg: colors.info, bg: colors.sky50, border: colors.borderInfo, solid: colors.accentSolidInfo };
    default:
      return { fg: colors.textFaint, bg: colors.surface, border: colors.border, solid: colors.textMuted };
  }
}

export const asList = (data) => (Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []);
