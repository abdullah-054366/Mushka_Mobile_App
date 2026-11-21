import { api } from "@/api/client";

export const getMemorizationRecords = async (params = {}) => (await api.get("Memorization/All", { params })).data;
export const getMemorizationStudents = async () => (await api.get("Memorization/Students")).data;
export const saveMemorizationRecords = async (records) => (await api.post("Memorization/Bulk", records)).data;
export const getMemorizationDailyUsage = async (studentId, date) =>
  (await api.get("Memorization/DailyUsage", { params: { studentId, date } })).data;
