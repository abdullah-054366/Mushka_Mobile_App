import { useMemo, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/auth/AuthContext";
import AppText from "@/components/AppText";
import Screen from "@/components/Screen";
import ActionCard from "@/components/dashboard/ActionCard";
import { useCenterStats } from "@/components/dashboard/CenterStats";
import Leaderboard from "@/components/dashboard/Leaderboard";
import PlatformOverview, { usePlatformOverview } from "@/components/dashboard/PlatformOverview";
import WelcomeBanner from "@/components/dashboard/WelcomeBanner";
import { arDigits } from "@/lib/format";
import { getNavItems } from "@/lib/navigation";
import { ADMINS, CENTER_ONLY, hasRole } from "@/lib/roles";
import { makeStyles } from "@/lib/appearance";
import { spacing } from "@/theme";

export default function HomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const styles = useStyles();
  const [refreshKey, setRefreshKey] = useState(0);

  const role = user?.role;
  const isAdmin = hasRole(role, ADMINS);
  const isCenterStaff = hasRole(role, CENTER_ONLY);
  const canRecordAttendance = hasRole(role, CENTER_ONLY);
  // إحصاءات المركز تظهر داخل بطاقة الترحيب بدل بطاقتين منفصلتين.
  const centerStats = useCenterStats(refreshKey, isCenterStaff);
  const overview = usePlatformOverview(refreshKey, isAdmin);

  // أهم رقمين لكل دور يظهران في سطر داخل بطاقة الترحيب.
  // مدير المنصة: بلا سطر أرقام في الترحيب (تفاصيله في لوحة المنصة تحته).
  const bannerStats = isCenterStaff
      ? toBanner(centerStats, (d) => [
          { value: arDigits(d.activeCount), label: "طالب نشط" },
          { value: `${arDigits(d.rate)}٪`, label: "حضور اليوم" },
        ])
      : null;

  // بطاقات التنقّل السريع. لإضافة واحدة أضف سطراً هنا؛ ولحذفها احذف سطرها.
  // التصفية تعتمد على getNavItems فلا تظهر بطاقة لشاشة لا يملكها هذا الدور.
  const actions = useMemo(() => {
    const allowed = new Set(getNavItems(role).map((item) => item.name));
    return [
      {
        name: "attendance",
        icon: "attendance",
        tone: "sky",
        title: canRecordAttendance ? "تسجيل الحضور" : "سجل الحضور",
        subtitle: canRecordAttendance ? "حضور اليوم" : "حضورك الشهري",
      },
      { name: "student", icon: "book", tone: "green", title: "ملفي", subtitle: "حفظك ومراجعتك" },
      { name: "memorization", icon: "memorize", tone: "green", title: "تسجيل الحفظ", subtitle: "حفظ اليوم ومراجعته" },
      { name: "students", icon: "student", tone: "violet", title: "الطلاب", subtitle: "ملفات الطلاب" },
      { name: "groups", icon: "groups", tone: "amber", title: "الحلقات", subtitle: "حلقات المركز" },
      { name: "plans", icon: "plan", tone: "sky", title: "الخطط", subtitle: "خطط الحفظ والمراجعة" },
      { name: "student-record", icon: "record", tone: "amber", title: "سجل الطالب", subtitle: "السجل الشهري" },
    ].filter((action) => allowed.has(action.name));
  }, [role, canRecordAttendance]);

  return (
    <Screen onRefresh={async () => setRefreshKey((k) => k + 1)}>
      <WelcomeBanner user={user} stats={bannerStats} />

      {isAdmin ? <PlatformOverview overview={overview} refreshKey={refreshKey} /> : null}

      {/* المتميّزون للمعلّم ومسؤول المركز والطالب؛ مدير المنصّة لا يرى بيانات الطلاب. */}
      {!isAdmin ? <Leaderboard refreshKey={refreshKey} /> : null}

      


      {actions.length ? (
        <View style={{ gap: spacing.md }}>
          <AppText variant="heading">تنقّل سريع</AppText>
          <View style={styles.grid}>
            {actions.map((action) => (
              <ActionCard
                key={action.name}
                icon={action.icon}
                tone={action.tone}
                title={action.title}
                subtitle={action.subtitle}
                onPress={() => router.push(`/${action.name}`)}
              />
            ))}
          </View>
        </View>
      ) : null}

  

    </Screen>
  );
}

function toBanner({ data, loading, error, reload }, build) {
  return { loading, error, reload, items: data ? build(data) : null };
}

const useStyles = makeStyles(() => ({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
}));
