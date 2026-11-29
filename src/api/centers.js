import { api } from "@/api/client";

const BASE = "Centers";

export const getCenters = async () => (await api.get(`${BASE}/All`)).data;
export const addCenter = async (centerData) => (await api.post(BASE, centerData)).data;
export const updateCenterStatus = async (centerId, isActive) =>
  (await api.put(`${BASE}/${centerId}/status`, { isActive })).data;
export const updateCenterCodeEnabled = async (centerId, codeEnabled) =>
  (await api.put(`${BASE}/${centerId}/code`, { codeEnabled })).data;
export const renameCenter = async (centerId, centerName) =>
  (await api.put(`${BASE}/${centerId}`, { centerName })).data;
export const regenerateCenterCode = async (centerId) =>
  (await api.post(`${BASE}/${centerId}/regenerate-code`)).data;
export const getCenterDeletionSummary = async (centerId) =>
  (await api.get(`${BASE}/${centerId}/deletion-summary`)).data;
export const deleteCenter = async (centerId) => {
  await api.delete(`${BASE}/${centerId}`);
};
// محو المركز وكل بياناته. لا رجعة فيه؛ الخادم يشترط أن يكون موقوفاً ويطابق الاسم.
export const purgeCenter = async (centerId, centerName) =>
  (await api.delete(`${BASE}/${centerId}/purge`, { params: { confirm: centerName } })).data;
export const getCenterOverview = async (centerId) => (await api.get(`${BASE}/${centerId}/overview`)).data;
export const getPlatformOverview = async () => (await api.get(`${BASE}/Overview`)).data;
