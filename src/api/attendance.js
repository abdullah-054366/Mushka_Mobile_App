import { api } from "@/api/client";

export const getAttendance = async (params = {}) => (await api.get("Attendance/All", { params })).data;
export const getAttendanceHalaqas = async () => (await api.get("Attendance/Halaqas")).data;
export const getStudentsByHalaqa = async (halaqaId) =>
  (await api.get(`Attendance/Halaqas/${halaqaId}/Students`)).data;
export const saveAttendance = async (records) => (await api.post("Attendance/Bulk", records)).data;
