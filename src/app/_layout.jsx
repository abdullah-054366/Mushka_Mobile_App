import { useEffect } from "react";
import { DevSettings, I18nManager, Platform } from "react-native";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as SecureStore from "expo-secure-store";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  useFonts,
  Tajawal_400Regular,
  Tajawal_500Medium,
  Tajawal_700Bold,
  Tajawal_800ExtraBold,
} from "@expo-google-fonts/tajawal";
import { ReemKufi_700Bold } from "@expo-google-fonts/reem-kufi";
import { AuthProvider, useAuth } from "@/auth/AuthContext";
import ToastHost from "@/components/ToastHost";
import { AppearanceProvider, useAppearance, useColors } from "@/lib/appearance";
import { ToastProvider } from "@/lib/toast";


// التطبيق عربي بالكامل: نفرض اتجاه RTL. يُطبَّق بعد إعادة تحميل واحدة،
// ونحفظ علامة حتى لا تتكرر إعادة التحميل إن لم يدعمها الجهاز.
const RTL_FLAG = "mishkat_rtl_reloaded";
if (Platform.OS !== "web" && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
  try {
    if (!SecureStore.getItem(RTL_FLAG)) {
      SecureStore.setItem(RTL_FLAG, "1");
      DevSettings.reload();
    }
  } catch {
    /* في نسخ الإنتاج يُطبَّق الاتجاه عند التشغيل التالي */
  }
}

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator({ fontsReady }) {
  const colors = useColors();
  const { dark } = useAppearance();
  const { user, isLoading } = useAuth();
  const ready = fontsReady && !isLoading;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  const signedIn = Boolean(user);
  return (
    <>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={signedIn} redirectTo="/login">
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn} redirectTo="/">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Tajawal_400Regular,
    Tajawal_500Medium,
    Tajawal_700Bold,
    Tajawal_800ExtraBold,
    ReemKufi_700Bold,
  });

  return (
    <SafeAreaProvider>
      <AppearanceProvider>
        <AuthProvider>
          <ToastProvider>
            <RootNavigator fontsReady={fontsLoaded || Boolean(fontError)} />
            <ToastHost />
          </ToastProvider>
        </AuthProvider>
      </AppearanceProvider>
    </SafeAreaProvider>
  );
}
