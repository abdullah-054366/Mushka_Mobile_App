import { Alert, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/auth/AuthContext";
import AppText from "@/components/AppText";
import Card from "@/components/Card";
import ListRow from "@/components/ListRow";
import Screen from "@/components/Screen";
import { getMobileNav } from "@/lib/navigation";
import { ROLE_TITLES } from "@/lib/roles";
import { useColors } from "@/lib/appearance";


export default function MoreScreen() {
  const colors = useColors();
  const { user, logout } = useAuth();
  const router = useRouter();
  const { more } = getMobileNav(user?.role);

  function confirmLogout() {
    Alert.alert("تسجيل الخروج", "هل تريد الخروج من حسابك؟", [
      { text: "إلغاء", style: "cancel" },
      { text: "خروج", style: "destructive", onPress: logout },
    ]);
  }

  return (
    <Screen title="المزيد" subtitle={`${user?.fullName ?? ""} · ${ROLE_TITLES[user?.role] ?? ""}`}>
      <Card padded={false}>
        {more.map((item, index) => (
          <View key={item.name} style={index > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : null}>
            <ListRow icon={item.icon} title={item.label} onPress={() => router.push(item.href)} />
          </View>
        ))}
      </Card>
      <Card padded={false}>
        <ListRow icon="logout" title="تسجيل الخروج" danger showChevron={false} onPress={confirmLogout} />
      </Card>
      <AppText variant="caption" color={colors.textFaint} style={{ textAlign: "center" }}>
        وِرْد · منصة إدارة حلقات القرآن الكريم
      </AppText>
    </Screen>
  );
}
