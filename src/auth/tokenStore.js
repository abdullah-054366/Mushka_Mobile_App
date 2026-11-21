import * as SecureStore from "expo-secure-store";

const REFRESH_KEY = "halaqa_refresh_token";
const EMAIL_KEY = "halaqa_email";

// الـ Access Token في الذاكرة فقط، والـ Refresh Token في التخزين الآمن للجهاز.
let accessToken = null;

export const tokenStore = {
  getAccessToken: () => accessToken,

  async getSession() {
    try {
      const [refreshToken, email] = await Promise.all([
        SecureStore.getItemAsync(REFRESH_KEY),
        SecureStore.getItemAsync(EMAIL_KEY),
      ]);
      return { refreshToken, email };
    } catch {
      return { refreshToken: null, email: null };
    }
  },

  async set({ accessToken: newAccess, refreshToken, email }) {
    accessToken = newAccess ?? null;
    try {
      if (refreshToken) await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
      if (email) await SecureStore.setItemAsync(EMAIL_KEY, email);
    } catch {
      /* التخزين الآمن غير متاح؛ تبقى الجلسة في الذاكرة فقط */
    }
  },

  async clear() {
    accessToken = null;
    try {
      await Promise.all([
        SecureStore.deleteItemAsync(REFRESH_KEY),
        SecureStore.deleteItemAsync(EMAIL_KEY),
      ]);
    } catch {
      /* لا شيء */
    }
  },
};
