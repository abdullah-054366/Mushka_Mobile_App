import { Pressable, ScrollView, View } from "react-native";
import AppText from "@/components/AppText";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

// متابعة لا ملاحة: يعرض من سُجّل له في التاريخ المختار، فيعرف المعلم من بقي.
export default function RecordedToday({ students, total, isToday = true, onPressStudent }) {
  const colors = useColors();
  const styles = useStyles();
  if (!students?.length) return null;

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.head}>
        <AppText variant="bodyBold" color={colors.textMuted}>
          {isToday ? "سُجّل لهم اليوم" : "سُجّل لهم في هذا اليوم"}
        </AppText>
        <AppText variant="caption" color={colors.textFaint}>
          {total ? `${students.length} من ${total}` : `${students.length}`}
        </AppText>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -spacing.lg }}
        contentContainerStyle={styles.row}
      >
        {students.map((student) => (
          <Pressable
            key={student.studentId}
            onPress={() => onPressStudent?.(student)}
            accessibilityRole="button"
            accessibilityLabel={`${student.name}: عرض ما سُجّل له`}
            style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}
          >
            <View>
              <Avatar name={student.name} size={44} />
              <View style={styles.check}>
                <Icon name="checkCircle" size={13} color={colors.onPrimary} />
              </View>
            </View>
            <AppText variant="micro" color={colors.textMuted} numberOfLines={1} style={styles.name}>
              {student.name.split(" ")[0]}
            </AppText>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: spacing.sm },
  row: { gap: spacing.md, paddingHorizontal: spacing.lg, alignItems: "flex-start" },
  item: { width: 52, alignItems: "center", gap: 4 },
  check: {
    position: "absolute",
    bottom: -2,
    left: -2,
    width: 19,
    height: 19,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.background,
  },
  name: { textAlign: "center" },
}));
