import { api } from "@/api/client";

export const getStudents = async () => (await api.get("Students/All")).data;
export const getStudentById = async (studentId) => (await api.get(`Students/${studentId}`)).data;

/**
 * إنشاء حساب طالب من المعلّم أو مسؤول المركز. المركز لا يُرسل من العميل بل
 * يُشتقّ في الخادم من الحلقة بعد التحقّق من أنها ضمن نطاق المنشئ.
 */
export const createStudent = async (payload) => (await api.post("Students", payload)).data;
