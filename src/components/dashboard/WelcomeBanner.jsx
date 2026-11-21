import { View } from "react-native";
import AppText from "@/components/AppText";
import Hero from "@/components/Hero";
import { formatLongToday } from "@/lib/format";
import { makeStyles } from "@/lib/appearance";
import { fonts } from "@/theme";

// مطابق لترويسة Dashboard في الويب: التاريخ، ثم "مرحباً {الاسم} 👋"، ثم سطر الوصف.
export default function WelcomeBanner({ user, children }) {
  const styles = useStyles();
  return (
    <Hero>
      <AppText style={styles.date}>{formatLongToday()}</AppText>
      <AppText style={styles.hello}>مرحباً {user?.fullName || "بك"} 👋</AppText>
      <AppText style={styles.note}>إليك ملخص النظام حسب صلاحية حسابك.</AppText>
      {children ? <View style={styles.actions}>{children}</View> : null}
    </Hero>
  );
}

const useStyles = makeStyles((colors) => ({
  date: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.emerald100, marginBottom: 6 },
  hello: { fontFamily: fonts.extrabold, fontSize: 24, lineHeight: 36, color: colors.onPrimary },
  note: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: "rgba(236,253,245,0.8)", marginTop: 6 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
}));
