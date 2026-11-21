/** أيام افتراضية (0 = الأحد ... 6 = السبت): السبت إلى الخميس. */
export const DEFAULT_STUDY_DAYS = [6, 0, 1, 2, 3, 4];

/**
 * لا يوجد endpoint لإعدادات أيام الدراسة في الـ API حالياً، فنُرجع الأيام الافتراضية.
 * عند إضافته استبدل الجسم بطلب فعلي.
 */
export async function getStudyDays() {
  return DEFAULT_STUDY_DAYS;
}
