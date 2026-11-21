import { getSurahMeta } from "quran-meta/hafs";
import ayahLines from "@/data/ayahLines.json";
import { createLineCalculator, linesToPages } from "@/lib/quranLines";

export const lineCalculator = createLineCalculator(ayahLines);

// بيانات السور الـ114 (رواية حفص، مصحف المدينة).
export const SURAHS = Array.from({ length: 114 }, (_, index) => {
  const id = index + 1;
  const meta = getSurahMeta(id);
  return { id, name: meta.name, ayahs: meta.ayahCount };
});

export const surahName = (id) => SURAHS[Number(id) - 1]?.name ?? `سورة ${id}`;

// مقدار القراءة بالأسطر والصفحات (لا يُحتسب سطر اسم السورة ولا البسملة).
export function getReading(fromSurah, fromAyah, toSurah, toAyah) {
  if (!fromSurah || !fromAyah || !toSurah || !toAyah) return null;
  try {
    const lines = lineCalculator.linesBetween(Number(fromSurah), Number(fromAyah), Number(toSurah), Number(toAyah));
    return { lines, ...linesToPages(lines) };
  } catch {
    return null;
  }
}

export const fmtNumber = (n) => new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(n);

// اسم السورة بلا تشكيل: أوضح في العناوين والجداول الضيقة.
export const plainSurahName = (id) => String(surahName(id)).replace(/[ً-ْٰۖ-ۭ]/g, "");

// التقييم مخزّن داخل الملاحظات بالصيغة: "التقييم: ممتاز — ملاحظة".
export const gradeFromNotes = (notes) => String(notes || "").match(/التقييم:\s*(.*?)(?:\s+—\s+|$)/)?.[1] || "";
export const noteWithoutGrade = (notes) => String(notes || "").replace(/التقييم:\s*.*?(?:\s+—\s+|$)/, "").trim();
