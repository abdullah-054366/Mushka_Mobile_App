import { api } from "@/api/client";

const BASE = "Halaqat";

export const getGroups = async () => (await api.get(`${BASE}/All`)).data;
export const getGroupById = async (groupId) => (await api.get(`${BASE}/${groupId}`)).data;
export const getGroupStudents = async (groupId) => (await api.get(`${BASE}/${groupId}/Students`)).data;
export const getAvailableStudents = async (groupId) => (await api.get(`${BASE}/${groupId}/AvailableStudents`)).data;
export const assignStudents = async (groupId, studentIds) =>
  (await api.post(`${BASE}/${groupId}/Students`, { studentIds })).data;
export const removeStudentFromGroup = async (groupId, studentId) => {
  await api.delete(`${BASE}/${groupId}/Students/${studentId}`);
};

export const addGroup = async (payload) => (await api.post(BASE, payload)).data;
export const updateGroup = async (groupId, payload) => (await api.put(`${BASE}/${groupId}`, payload)).data;
export const deleteGroup = async (groupId) => {
  await api.delete(`${BASE}/${groupId}`);
};
