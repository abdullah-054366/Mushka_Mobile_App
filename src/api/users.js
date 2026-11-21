import { api } from "@/api/client";

export const getUsers = async () => (await api.get("Users")).data;
export const getRoles = async () => (await api.get("Users/Roles")).data;
export const createUser = async (payload) => (await api.post("Users", payload)).data;
export const updateUser = async (userId, payload) => (await api.put(`Users/${userId}`, payload)).data;
export const setUserActive = async (userId, isActive) =>
  (await api.put(`Users/${userId}/status`, { isActive })).data;
export const resetUserPassword = async (userId, newPassword) =>
  (await api.put(`Users/${userId}/password`, { newPassword })).data;
export const deleteUser = async (userId) => {
  await api.delete(`Users/${userId}`);
};
