import { Stack } from "expo-router";
import { useColors } from "@/lib/appearance";
import { fonts } from "@/theme";

export const unstable_settings = { anchor: "(tabs)" };

// الشاشات الفرعية (التفاصيل) تُفتح فوق التبويبات مع شريط عنوان.
export default function AppLayout() {
  const colors = useColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerTitleAlign: "center",
        headerTintColor: colors.primaryText,
        headerTitleStyle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.slate800 },
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
