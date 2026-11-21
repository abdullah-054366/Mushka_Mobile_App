import { Stack } from "expo-router";
import { useColors } from "@/lib/appearance";


export const unstable_settings = { anchor: "login" };

export default function AuthLayout() {
  const colors = useColors();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.slate50 } }} />;
}
