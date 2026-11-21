// قيم Type في قاعدة البيانات: 1 = حفظ جديد، 2 = مراجعة.
export const RECORD_TYPE = { حفظ: 1, مراجعة: 2 };
export const TYPE_LABEL = { 1: "حفظ", 2: "مراجعة" };

const iso = (value) => String(value ?? "").slice(0, 10);
const num = (value) => Number(value) || 0;

/**
 * الطلاب الذين سُجّل لهم في تاريخ معيّن، وأنواع ما سُجّل لكل واحد.
 * مرتّبون بترتيب التسجيل (الأحدث أولاً كما يصل من الـ API).
 */
export function recordedOn(records) {
  const byStudent = new Map();
  for (const record of Array.isArray(records) ? records : []) {
    const id = num(record.studentId);
    if (!id) continue;
    const entry = byStudent.get(id) ?? { studentId: id, name: record.studentName || `طالب ${id}`, types: new Set() };
    entry.types.add(num(record.type));
    byStudent.set(id, entry);
  }
  return [...byStudent.values()].map((entry) => ({ ...entry, types: [...entry.types].sort() }));
}
