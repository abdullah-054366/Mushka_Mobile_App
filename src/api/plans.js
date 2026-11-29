import { api } from "@/api/client";

const BASE = "MemorizationPlan";

export const getMemorizationPlans = async () => (await api.get(`${BASE}/All`)).data;
export const getMemorizationPlan = async (planId) => (await api.get(`${BASE}/${planId}`)).data;
export const addMemorizationPlan = async (plan) => (await api.post(BASE, plan)).data;
export const updateMemorizationPlan = async (planId, plan) => (await api.put(`${BASE}/${planId}`, plan)).data;
export const updateMemorizationPlanStatus = async (planId, isActive) =>
  (await api.put(`${BASE}/${planId}/status`, { isActive })).data;
