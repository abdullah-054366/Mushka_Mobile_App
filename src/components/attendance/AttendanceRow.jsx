import { Pressable, TextInput, View } from "react-native";
import AppText from "@/components/AppText";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { ATTENDANCE_STATUSES, statusTone } from "@/lib/attendance";
import { fonts, radius, spacing } from "@/theme";

/**
 * صفّ طالب مضغوط: اسم وأربعة أزرار حالة بحرف واحد.
 * الصفّ كلّه يأخذ لون حالته الفاتح، فتُقرأ القائمة بنظرة بلا تدقيق.
 * والملاحظة مطويّة لأنها نادرة، وإظهارها دائماً يضاعف طول القائمة.
 */
export default function AttendanceRow({ name, status, note, onStatus, onNote, noteOpen, onToggleNote }) {
  const colors = useColors();
  const styles = useStyles();
  const tone = statusTone(colors, status);

  return (
    <View style={[styles.wrap, { backgroundColor: tone.bg, borderColor: status ? tone.border : colors.border }]}>
      <View style={styles.row}>
        <Avatar name={name} size={34} />
        <AppText variant="bodyBold" numberOfLines={1} style={{ flex: 1 }}>
          {name}
        </AppText>

        {ATTENDANCE_STATUSES.map((option) => {
          const active = status === option.value;
          const optionTone = statusTone(colors, option.value);
          return (
            <Pressable
              key={option.value}
              onPress={() => onStatus(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              accessibilityLabel={`${name}: ${option.label}`}
              style={[
                styles.key,
                active
                  ? { backgroundColor: optionTone.solid, borderColor: optionTone.solid }
                  : { backgroundColor: colors.surface, borderColor: colors.borderStrong },
              ]}
            >
              <AppText style={styles.keyText} color={active ? colors.onPrimary : colors.textFaint}>
                {option.short}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {status ? (
        <Pressable onPress={onToggleNote} accessibilityRole="button" hitSlop={6} style={styles.noteToggle}>
          <Icon name={note ? "edit" : "plus"} size={13} color={colors.primaryText} />
          <AppText variant="micro" color={colors.primaryText} numberOfLines={1} style={{ flex: 1 }}>
            {note || "إضافة ملاحظة"}
          </AppText>
        </Pressable>
      ) : null}

      {noteOpen ? (
        <TextInput
          value={note}
          onChangeText={onNote}
          maxLength={500}
          autoFocus
          placeholder="ملاحظة (اختيارية)"
          placeholderTextColor={colors.textFaint}
          style={styles.noteInput}
          accessibilityLabel={`ملاحظة ${name}`}
        />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { borderRadius: radius.lg, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: 9 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  key: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  keyText: { fontFamily: fonts.extrabold, fontSize: 13, lineHeight: 20 },
  noteToggle: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 7, paddingRight: 44 },
  noteInput: {
    marginTop: 7,
    minHeight: 40,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: 12,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.surface,
  },
}));
