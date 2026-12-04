import { ActivityIndicator, Pressable, View } from "react-native";
import AppText from "@/components/AppText";
import Hero from "@/components/Hero";
import { formatTodayLine } from "@/lib/format";
import { makeStyles } from "@/lib/appearance";
import { fonts } from "@/theme";

// الترحيب + التاريخ الهجري والميلادي + سطر إحصاءات قصير.
// stats: { loading, error, reload, items: [{ value, label }] } أو null لمن لا يرى إحصاءات (الطالب).
export default function WelcomeBanner({ user, stats, children }) {
  const styles = useStyles();
  return (
    <Hero contentStyle={styles.content}>
      <AppText style={styles.hello} numberOfLines={1}>مرحباً {user?.fullName || "بك"}</AppText>
      <AppText style={styles.date} numberOfLines={1}>{formatTodayLine()}</AppText>
      {stats ? <StatsLine stats={stats} styles={styles} /> : null}
      {children ? <View style={styles.actions}>{children}</View> : null}
    </Hero>
  );
}

function StatsLine({ stats, styles }) {
  const { items, loading, error, reload } = stats;

  if (loading) {
    return (
      <View style={styles.stats}>
        <ActivityIndicator size="small" color="#FFFFFF" />
      </View>
    );
  }

  if (error || !items) {
    return (
      <Pressable onPress={reload} accessibilityRole="button" style={styles.stats}>
        <AppText style={styles.statLabel}>تعذّر تحميل الإحصاءات · اضغط للإعادة</AppText>
      </Pressable>
    );
  }

  return (
    <View style={styles.stats}>
      {items.map((item) => (
        <AppText key={item.label} style={styles.statLabel} accessibilityLabel={`${item.value} ${item.label}`}>
          <AppText style={styles.statValue}>{item.value}</AppText> {item.label}
        </AppText>
      ))}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  content: { paddingVertical: 16, paddingHorizontal: 18, gap: 0 },
  hello: { fontFamily: fonts.extrabold, fontSize: 20, lineHeight: 30, color: colors.onPrimary },
  date: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.emerald100, marginTop: 2 },
  stats: { flexDirection: "row", alignItems: "center", gap: 18, marginTop: 12, minHeight: 22 },
  statLabel: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 22, color: "rgba(236,253,245,0.85)" },
  statValue: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.onPrimary },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
}));
