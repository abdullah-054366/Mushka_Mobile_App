import { api } from "@/api/client";

// المدى ميلادي دائماً؛ التقويم الهجري عرضٌ في العميل لا في الاستعلام.
export const getHalaqaReport = async (halaqaId, from, to) =>
  (await api.get("Reports/halaqa", { params: { halaqaId, from, to } })).data;

export const getCenterReport = async (from, to) =>
  (await api.get("Reports/center", { params: { from, to } })).data;
