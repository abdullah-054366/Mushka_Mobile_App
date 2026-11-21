import { Pressable, View } from "react-native";
import AppText from "@/components/AppText";
import Icon from "@/components/Icon";
import { formatMonth, shiftMonth } from "@/lib/month";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius } from "@/theme";

// منتقي شهر بسهمين. في RTL: السهم الأيمن للشهر السابق والأيسر للتالي.
export default function MonthPicker({ value, onChange, maxMonth }) {
  const colors = useColors();
  const styles = useStyles();
  const canNext = !maxMonth || value < maxMonth;
  return (
    <View style={styles.box}>
      <Pressable onPress={() => onChange(shiftMonth(value, -1))} hitSlop={10} accessibilityRole="button" accessibilityLabel="الشهر السابق" style={styles.btn}>
        <Icon name="chevronBack" size={16} color={colors.primaryText} />
      </Pressable>
      <AppText variant="bodyBold" style={{ flex: 1, textAlign: "center" }}>
        {formatMonth(value)}
      </AppText>
      <Pressable
        onPress={() => canNext && onChange(shiftMonth(value, 1))}
        disabled={!canNext}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="الشهر التالي"
        style={[styles.btn, !canNext && { opacity: 0.3 }]}
      >
        <Icon name="chevronForward" size={16} color={colors.primaryText} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  box: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 6,
  },
  btn: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
}));
