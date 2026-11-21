import { Modal, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppText from "@/components/AppText";
import Avatar from "@/components/Avatar";
import Gradient from "@/components/Gradient";
import Icon from "@/components/Icon";
import ProgressBar from "@/components/ProgressBar";
import { makeStyles, useColors } from "@/lib/appearance";
import { ATTENDANCE_STATUSES, statusTone } from "@/lib/attendance";
import { fonts, radius, spacing } from "@/theme";

/**
 * وضع المناداة: طالب واحد في الشاشة بأزرار كبيرة، والانتقال تلقائي بعد الاختيار.
 * ليس شاشة مستقلّة بل طبقة فوق القائمة تشاركها الحالة، فالخروج منها
 * في منتصفها يُبقي ما سُجّل ويحفظ الموضع.
 */
export default function RollCall({
  visible,
  students,
  statusBy,
  index,
  onIndex,
  onStatus,
  onClose,
  halaqaName,
  dateLabel,
}) {
  const colors = useColors();
  const styles = useStyles();
  const student = students[index];
  const total = students.length;
  const done = students.filter((s) => statusBy[s.studentId]).length;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.screen}>
        <Gradient>
          <SafeAreaView edges={["top"]}>
            <View style={styles.head}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="caption" color={colors.emerald100} numberOfLines={1}>
                  {halaqaName} · {dateLabel}
                </AppText>
                <AppText style={styles.headTitle}>نداء الأسماء</AppText>
              </View>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="العودة إلى القائمة" style={styles.listBtn}>
                <Icon name="groups" size={15} color={colors.onPrimary} />
                <AppText variant="captionBold" color={colors.onPrimary}>
                  القائمة
                </AppText>
              </Pressable>
            </View>
            <ProgressBar value={total ? Math.round((done / total) * 100) : 0} height={5} style={{ marginTop: spacing.md }} />
            <AppText variant="captionBold" color={colors.emerald100} style={{ marginTop: 6, paddingBottom: spacing.md }}>
              {done} من {total}
            </AppText>
          </SafeAreaView>
        </Gradient>

        {student ? (
          <View style={styles.body}>
            <Avatar name={student.studentName} size={96} />
            <AppText variant="display" numberOfLines={2} style={styles.name}>
              {student.studentName || "طالب"}
            </AppText>
            <AppText variant="caption" color={colors.textFaint} style={{ marginTop: 2 }}>
              الطالب {index + 1} من {total}
            </AppText>

            <View style={styles.grid}>
              {ATTENDANCE_STATUSES.map((option) => {
                const tone = statusTone(colors, option.value);
                const active = statusBy[student.studentId] === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => onStatus(student.studentId, option.value)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={option.label}
                    style={[
                      styles.big,
                      { backgroundColor: tone.bg, borderColor: active ? tone.solid : tone.border },
                    ]}
                  >
                    <View style={[styles.dot, { backgroundColor: tone.solid }]} />
                    <AppText style={styles.bigText} color={tone.fg}>
                      {option.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={styles.dots}>
          {students.map((s, i) => {
            const tone = statusTone(colors, statusBy[s.studentId]);
            const current = i === index;
            return (
              <Pressable
                key={s.studentId}
                onPress={() => onIndex(i)}
                accessibilityRole="button"
                accessibilityLabel={`الانتقال إلى ${s.studentName}`}
                hitSlop={6}
                style={[
                  styles.dotSmall,
                  current && styles.dotCurrent,
                  { backgroundColor: statusBy[s.studentId] ? tone.solid : colors.borderStrong },
                ]}
              />
            );
          })}
        </View>

        <SafeAreaView edges={["bottom"]} style={styles.footer}>
          <Pressable
            onPress={() => onIndex(Math.max(0, index - 1))}
            disabled={index === 0}
            accessibilityRole="button"
            accessibilityLabel="الطالب السابق"
            style={[styles.navBtn, index === 0 && { opacity: 0.4 }]}
          >
            <Icon name="chevronForward" size={16} color={colors.textMuted} />
            <AppText variant="bodyBold" color={colors.textMuted}>
              السابق
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => (index + 1 < total ? onIndex(index + 1) : onClose())}
            accessibilityRole="button"
            style={styles.nextBtn}
          >
            <AppText variant="bodyBold" color={colors.onPrimary} numberOfLines={1}>
              {index + 1 < total ? `التالي · ${students[index + 1].studentName?.split(" ")[0] ?? ""}` : "إنهاء المناداة"}
            </AppText>
            <Icon name="chevronBack" size={16} color={colors.onPrimary} />
          </Pressable>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingTop: spacing.md },
  headTitle: { fontFamily: fonts.extrabold, fontSize: 20, lineHeight: 29, color: colors.onPrimary },
  listBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 34,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  body: { flex: 1, alignItems: "center", paddingHorizontal: spacing.lg, paddingTop: spacing.xxl },
  name: { marginTop: spacing.lg, textAlign: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: spacing.xxl, width: "100%" },
  big: {
    width: "47.5%",
    flexGrow: 1,
    height: 68,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  bigText: { fontFamily: fonts.extrabold, fontSize: 17, lineHeight: 26 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  dots: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 7, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  dotSmall: { width: 9, height: 9, borderRadius: 5 },
  dotCurrent: { width: 22 },
  footer: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderStrong,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  navBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 50,
    paddingHorizontal: 18,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  nextBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
  },
}));
