import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { buildXlsxBytes } from "@/lib/xlsx";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// يكتب ملف Excel في مجلد التطبيق المؤقت ثم يفتح قائمة المشاركة (حفظ، بريد، واتساب…).
export async function shareXlsx({ fileName, sheetName, rows, colWidths }) {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("المشاركة غير متاحة على هذا الجهاز.");
  }
  const safeName = String(fileName).replace(/[\\/:*?"<>|]/g, " ").trim() || "ملف";
  const file = new File(Paths.cache, `${safeName}.xlsx`);
  file.create({ overwrite: true });
  await file.write(buildXlsxBytes({ sheetName, rows, colWidths }));
  await Sharing.shareAsync(file.uri, { mimeType: XLSX_TYPE, UTI: "org.openxmlformats.spreadsheetml.sheet", dialogTitle: safeName });
}

// تصدير جدول بسيط: الصف الأول عناوين عريضة.
export async function shareTable({ fileName, sheetName, headers, rows, colWidths }) {
  await shareXlsx({
    fileName,
    sheetName,
    rows: [headers.map((h) => ({ v: h, b: true })), ...rows],
    colWidths: colWidths ?? headers.map(() => 18),
  });
}
