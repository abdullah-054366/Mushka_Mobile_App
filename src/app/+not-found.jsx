import { Link, Stack } from "expo-router";
import AppText from "@/components/AppText";
import Screen from "@/components/Screen";
import { EmptyState } from "@/components/StateViews";
import { useColors } from "@/lib/appearance";
import { fonts } from "@/theme";

export default function NotFoundScreen() {
  const colors = useColors();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "صفحة غير موجودة" }} />
      <Screen edges={[]} contentStyle={{ flex: 1, justifyContent: "center" }}>
        <EmptyState
          icon="search"
          title="هذه الصفحة غير موجودة"
          message="الرابط الذي فتحته غير صحيح أو لم يعد متاحاً."
          action={
            <Link href="/" style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.primaryText }}>
              العودة إلى الرئيسية
            </Link>
          }
        />
        <AppText variant="micro" color={colors.textFaint} style={{ textAlign: "center" }}>
          وِرْد · منصة إدارة حلقات القرآن الكريم
        </AppText>
      </Screen>
    </>
  );
}
