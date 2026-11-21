import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { StyleSheet, useColorScheme } from "react-native";
import * as SecureStore from "expo-secure-store";
import { darkColors, lightColors } from "@/theme";

const SIZE_KEY = "mishkat_font_scale";
const THEME_KEY = "mishkat_theme";

export const FONT_SCALES = [
  { value: "sm", label: "صغير", scale: 0.92 },
  { value: "md", label: "متوسط", scale: 1 },
  { value: "lg", label: "كبير", scale: 1.12 },
  { value: "xl", label: "أكبر", scale: 1.25 },
];

export const THEMES = [
  { value: "system", label: "تلقائي" },
  { value: "light", label: "فاتح" },
  { value: "dark", label: "ليلي" },
];

const AppearanceContext = createContext({
  size: "md",
  scale: 1,
  setSize: () => {},
  theme: "system",
  setTheme: () => {},
  dark: false,
  colors: lightColors,
});

function read(key, allowed, fallback) {
  try {
    const saved = SecureStore.getItem(key);
    return allowed.includes(saved) ? saved : fallback;
  } catch {
    return fallback; // التخزين غير متاح على هذا الجهاز
  }
}

export function AppearanceProvider({ children }) {
  const system = useColorScheme();
  // قراءة أوّلية كسولة لا داخل useEffect: SecureStore.getItem متزامن،
  // فنتجنّب عرضاً زائداً ووميض المظهر الفاتح قبل تطبيق المحفوظ.
  const [size, setSizeState] = useState(() =>
    read(SIZE_KEY, FONT_SCALES.map((f) => f.value), "md"),
  );
  const [theme, setThemeState] = useState(() =>
    read(THEME_KEY, THEMES.map((t) => t.value), "system"),
  );

  const persist = useCallback((key, value, setState) => {
    setState(value);
    try {
      SecureStore.setItem(key, value);
    } catch {
      /* لا نمنع تغيير المظهر إذا تعذّر الحفظ */
    }
  }, []);

  const setSize = useCallback((value) => persist(SIZE_KEY, value, setSizeState), [persist]);
  const setTheme = useCallback((value) => persist(THEME_KEY, value, setThemeState), [persist]);

  const dark = theme === "dark" || (theme === "system" && system === "dark");

  const value = useMemo(
    () => ({
      size,
      scale: FONT_SCALES.find((f) => f.value === size)?.scale ?? 1,
      setSize,
      theme,
      setTheme,
      dark,
      colors: dark ? darkColors : lightColors,
    }),
    [size, setSize, theme, setTheme, dark],
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export const useAppearance = () => useContext(AppearanceContext);

/** ألوان الوضع الحالي فقط. */
export const useColors = () => useContext(AppearanceContext).colors;

/**
 * يبني أنماط الشاشة من ألوان الوضع الحالي.
 * StyleSheet.create يجمّد القيم عند الاستدعاء، لذا نبني ورقة لكل وضع ونخزّنها.
 *
 *   const useStyles = makeStyles((colors) => ({ box: { backgroundColor: colors.surface } }));
 *   function Screen() { const styles = useStyles(); ... }
 */
export function makeStyles(build) {
  const cache = new Map();
  return function useStyles() {
    const palette = useColors();
    let sheet = cache.get(palette);
    if (!sheet) {
      sheet = StyleSheet.create(build(palette));
      cache.set(palette, sheet);
    }
    return sheet;
  };
}

/**
 * مثل makeStyles لكن لقيم عادية (خرائط ألوان الحالات مثلاً) لا لورقة أنماط.
 *
 *   const useTones = makeTokens((colors) => ({ green: [colors.emerald50, colors.emerald700] }));
 */
export function makeTokens(build) {
  const cache = new Map();
  return function useTokens() {
    const palette = useColors();
    let value = cache.get(palette);
    if (!value) {
      value = build(palette);
      cache.set(palette, value);
    }
    return value;
  };
}
