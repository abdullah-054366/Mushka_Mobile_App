import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getCenterHalaqat, normalizeTokens, refreshSession, setAuthFailureHandler } from "@/api/client";
import { tokenStore } from "@/auth/tokenStore";
import { buildUser } from "@/auth/jwt";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // استعادة الجلسة المحفوظة عند فتح التطبيق.
  useEffect(() => {
    let alive = true;

    setAuthFailureHandler(() => {
      setUser(null);
      setIsLoading(false);
    });

    (async () => {
      const { refreshToken, email } = await tokenStore.getSession();
      if (!refreshToken || !email) {
        await tokenStore.clear();
        if (alive) setIsLoading(false);
        return;
      }
      try {
        const { accessToken } = await refreshSession();
        const restored = buildUser(accessToken, email);
        if (!restored) throw new Error("invalid-token");
        if (alive) setUser(restored);
      } catch (error) {
        // بلا إنترنت لا نحذف الجلسة، حتى يعيد المستخدم المحاولة لاحقاً.
        if (error?.response) await tokenStore.clear();
        if (alive) setUser(null);
      } finally {
        if (alive) setIsLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const cleanEmail = email.trim();
    const { data } = await api.post("Auth/login", { email: cleanEmail, password });
    const tokens = normalizeTokens(data);
    const currentUser = buildUser(tokens.accessToken, cleanEmail);
    if (!currentUser) throw new Error("تعذّر قراءة بيانات الجلسة.");
    await tokenStore.set({ ...tokens, email: cleanEmail });
    setUser(currentUser);
    return currentUser;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await api.post("Auth/register", payload);
    return data;
  }, []);

  // حلقات المركز المعروضة للطالب أثناء التسجيل (بلا تسجيل دخول).
  const loadCenterHalaqat = useCallback((centerCode) => getCenterHalaqat(centerCode), []);

  const setDisplayName = useCallback((fullName) => {
    setUser((current) => (current ? { ...current, fullName } : current));
  }, []);

  const logout = useCallback(async () => {
    const { refreshToken, email } = await tokenStore.getSession();
    try {
      if (email && refreshToken) await api.post("Auth/logout", { email, refreshToken });
    } catch {
      /* نكمل الخروج محلياً حتى لو فشل الطلب */
    } finally {
      await tokenStore.clear();
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      loadCenterHalaqat,
      logout,
      setDisplayName,
    }),
    [user, isLoading, login, register, loadCenterHalaqat, logout, setDisplayName],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("استخدم useAuth داخل AuthProvider.");
  return context;
}
