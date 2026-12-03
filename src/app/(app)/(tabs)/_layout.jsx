import { Tabs } from "expo-router";
import { useAuth } from "@/auth/AuthContext";
import Icon from "@/components/Icon";
import { getMobileNav, IMPLEMENTED, NAV_ITEMS } from "@/lib/navigation";
import { useColors } from "@/lib/appearance";
import { fonts } from "@/theme";

// الشريط السفلي حسب الدور: أربعة عناصر رئيسية + «المزيد».
// الشاشات غير المسموح بها لهذا الدور محمية فلا تُفتح حتى برابط مباشر.
//
// الشاشات المسموح بها وغير الرئيسية تبقى مسجَّلة في المُوجِّه ويُخفى زرّها فقط،
// حتى تفتحها شاشة «المزيد» بـ router.push. لا تستعمل href: null هنا: في
// expo-router 58 يصير hidden: true، وعندها يعيد المُوجِّه التوجيه إلى أول
// تبويب ظاهر بمجرّد تركيز الشاشة، فلا تُفتح أبداً.
export default function TabsLayout() {
  const colors = useColors();
  const { role } = useAuth();
  const { primary, more } = getMobileNav(role);
  const primaryNames = new Set(primary.map((item) => item.name));

  // ترتيب الشريط = ترتيب التصريح هنا، لا ترتيب NAV_ITEMS. فنُصرّح الأزرار
  // الظاهرة أولاً بترتيب MOBILE_PRIMARY، ثم المخفيّة بعدها (لا مكان لها فيه).
  const ordered = [
    ...primary,
    ...NAV_ITEMS.filter((item) => IMPLEMENTED.has(item.name) && !primaryNames.has(item.name)),
  ];

  const tabIcon = (name) =>
    function TabIcon({ color, focused }) {
      return <Icon name={name} size={focused ? 24 : 22} color={color} />;
    };

  // زر مخفي: الشاشة تبقى قابلة للفتح، ولا تأخذ مكاناً في الشريط.
  const hiddenButton = () => null;
  const hiddenItem = { display: "none", width: 0 };

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryText,
        tabBarInactiveTintColor: colors.slate400,
        tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 10 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {ordered.map((item) => {
        const allowed = !item.roles || item.roles.includes(role);
        const screen = (
          <Tabs.Screen
            key={item.name}
            name={item.name}
            options={{
              title: item.short ?? item.label,
              tabBarIcon: tabIcon(item.icon),
              ...(primaryNames.has(item.name)
                ? null
                : { tabBarButton: hiddenButton, tabBarItemStyle: hiddenItem }),
            }}
          />
        );
        return allowed ? (
          screen
        ) : (
          <Tabs.Protected key={item.name} guard={false} redirectTo="/">
            {screen}
          </Tabs.Protected>
        );
      })}

      <Tabs.Screen
        name="more"
        options={{
          title: "المزيد",
          tabBarIcon: tabIcon("more"),
          ...(more.length ? null : { tabBarButton: hiddenButton, tabBarItemStyle: hiddenItem }),
        }}
      />
    </Tabs>
  );
}
