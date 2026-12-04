/** أيام افتراضية (0 = الأحد ... 6 = السبت): السبت إلى الخميس — لطالب بلا حلقة. */
export const DEFAULT_STUDY_DAYS = [6, 0, 1, 2, 3, 4];

/**
 * أيام دراسة الطالب = أيام انعقاد حلقته الحالية (halaqaDays في Students/{id}).
 * وبلا حلقة أو بلا أيام صالحة: الأيام الافتراضية.
 */
export function studyDaysOf(student) {
  const days = String(student?.halaqaDays ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map(Number)
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
  return days.length ? days : DEFAULT_STUDY_DAYS;
}
