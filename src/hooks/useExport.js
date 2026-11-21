import { useState } from "react";
import { shareTable } from "@/lib/share";
import { useToast } from "@/lib/toast";

// زر تصدير موحّد: يدير حالة الانتظار، والخطأ يظهر كإشعار أعلى الشاشة.
export function useExport() {
  const toast = useToast();
  const [exporting, setExporting] = useState(false);

  async function exportTable(options) {
    setExporting(true);
    try {
      await shareTable(options);
    } catch (e) {
      toast.error(e?.message || "تعذّر تصدير الملف.");
    } finally {
      setExporting(false);
    }
  }

  return { exporting, exportTable };
}
