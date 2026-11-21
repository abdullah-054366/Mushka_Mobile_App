import { api } from "@/api/client";

export const getStudents = async () => (await api.get("Students/All")).data;
export const getStudentById = async (studentId) => (await api.get(`Students/${studentId}`)).data;
