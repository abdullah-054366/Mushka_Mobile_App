import { Pressable, View } from "react-native";
import AppText from "@/components/AppText";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius, spacing } from "@/theme";

const WEEKDAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

// "0,1,2,3,4" ⇄ [0,1,2,3,4]
export const parseDays = (days) =>
  String(days ?? "")
    .split(",")
    .map((part) => Number(part.trim()))
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);

/** اختيار أيام الأسبوع. القيمة نص "0,1,2" لتطابق ما يحفظه الخادم. */
export default function DaysPicker({
  label = "أيام انعقاد الحلقة",
  hint = "لا يُسجَّل حضور ولا غياب في غير هذه الأيام، إلا بتسجيل استثنائي بسبب مكتوب.",
  value,
  onChange,
}) {
  const colors = useColors();
  const styles = useStyles();
  const selected = new Set(parseDays(value));

  const toggle = (day) => {
    const next = new Set(selected);
    if (next.has(day)) next.delete(day);
    else next.add(day);
    onChange([...next].sort((a, b) => a - b).join(","));
  };

  return (
    <View style={{ gap: spacing.sm }}>
      {label ? <AppText style={{ fontFamily: fonts.bold, fontSize: 14 }}>{label}</AppText> : null}

      <View style={styles.row}>
        {WEEKDAYS.map((name, day) => {
          const active = selected.has(day);
          return (
            <Pressable
              key={day}
              onPress={() => toggle(day)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: active }}
              accessibilityLabel={name}
              style={[styles.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}
            >
              <AppText
                style={{ fontFamily: fonts.bold, fontSize: 13 }}
                color={active ? colors.onPrimary : colors.slate600}
              >
                {name}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {hint ? <AppText variant="caption" color={colors.slate400}>{hint}</AppText> : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    minHeight: 40,
    justifyContent: "center",
  },
}));
