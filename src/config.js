// عنوان الـ API: يُقرأ من EXPO_PUBLIC_API_URL في ملف .env، وإلا فخادم الإنتاج.
const RAW_API_URL = process.env.EXPO_PUBLIC_API_URL || "https://mushka.abdullahdev.cloud/api";

const trimmed = RAW_API_URL.replace(/\/+$/, "");

export const API_URL = /\/api$/i.test(trimmed) ? trimmed : `${trimmed}/api`;

export const APP_TIMEZONE = "Asia/Riyadh";
