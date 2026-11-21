import { api } from "@/api/client";

const BASE = "Teachers";

export const getTeachers = async () => (await api.get(`${BASE}/All`)).data;
export const addTeacher = async (payload) => (await api.post(BASE, payload)).data;
export const updateTeacher = async (teacherId, payload) => (await api.put(`${BASE}/${teacherId}`, payload)).data;
export const deleteTeacher = async (teacherId) => {
  await api.delete(`${BASE}/${teacherId}`);
};
