import axios from "axios";
import { API_URL } from "@/config";
import { tokenStore } from "@/auth/tokenStore";

let onAuthFailure = null;

// يُستدعى عندما تفشل الجلسة نهائياً (مثلاً انتهى الـ Refresh Token).
export function setAuthFailureHandler(handler) {
  onAuthFailure = handler;
}

// يدعم camelCase (الافتراضي في ASP.NET Core) و PascalCase.
export function normalizeTokens(data) {
  return {
    accessToken: data?.accessToken ?? data?.AccessToken ?? null,
    refreshToken: data?.refreshToken ?? data?.RefreshToken ?? null,
  };
}

export const api = axios.create({
  baseURL: `${API_URL}/`,
  headers: { "Content-Type": "application/json" },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = tokenStore.getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// تجديد الجلسة: طلب واحد فقط في نفس الوقت، لأن الـ API يغيّر
// الـ Refresh Token مع كل تجديد (Rotation).
let refreshPromise = null;

export function refreshSession() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const { refreshToken, email } = await tokenStore.getSession();
    if (!email || !refreshToken) throw new Error("no-session");

    const { data } = await axios.post(
      `${API_URL}/Auth/refresh`,
      { email, refreshToken },
      { timeout: 20000 },
    );
    const tokens = normalizeTokens(data);
    await tokenStore.set({ ...tokens, email });
    return { accessToken: tokens.accessToken, email };
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

// حلقات المركز المعروضة للطالب أثناء التسجيل (بلا تسجيل دخول).
export async function getCenterHalaqat(centerCode) {
  const { data } = await axios.get(`${API_URL}/Auth/center-halaqat`, {
    params: { code: centerCode },
    timeout: 20000,
  });
  return Array.isArray(data) ? data : [];
}

// عند 401: جدّد التوكن ثم أعد الطلب الأصلي مرة واحدة.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthCall = /\/?auth\//i.test(original?.url ?? "");

    if (status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        const { accessToken } = await refreshSession();
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch {
        await tokenStore.clear();
        onAuthFailure?.();
      }
    }

    return Promise.reject(error);
  },
);
