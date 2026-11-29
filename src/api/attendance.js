import { api } from "@/api/client";

export const getAttendance = async (params = {}) => (await api.get("Attendance/All", { params })).data;
export const getAttendanceHalaqas = async () => (await api.get("Attendance/Halaqas")).data;
export const getStudentsByHalaqa = async (halaqaId) =>
  (await api.get(`Attendance/Halaqas/${halaqaId}/Students`)).data;
// offDayReason: سبب التسجيل في يوم ليس من أيام الحلقة. يرفض الخادم بدونه،
// ويقيّده في سجل التدقيق معه.
export const saveAttendance = async (records, offDayReason) =>
  (await api.post("Attendance/Bulk", records, {
    params: offDayReason ? { offDayReason } : undefined,
  })).data;
