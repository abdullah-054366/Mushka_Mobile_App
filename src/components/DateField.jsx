import { useState } from "react";
import { Modal, Platform, Pressable, View } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { getAppCalendar, useAppCalendar } from "@/lib/appCalendar";
import { supportsHijri } from "@/lib/calendar";
import { radius, spacing } from "@/theme";

// القيمة نص بصيغة YYYY-MM-DD (كما يتعامل معها الـ API).
const toDate = (iso) => {
  const [y, m, d] = String(iso).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12);
};
const toISO = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// تقويم العرض حسب إعداد المركز/المنصّة. المنتقي نفسه يبقى ميلادياً (منتقي النظام لا يدعم الهجري).
const dateLocale = () => (getAppCalendar() === "hijri" && supportsHijri() ? "ar-SA-u-ca-islamic-umalqura" : "ar");

export function formatISODate(iso) {
  if (!iso) return "";
  return new Intl.DateTimeFormat(dateLocale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(toDate(iso));
}

// صيغة قصيرة للشريحة: "١٩ نوفمبر".
export function formatShortDate(iso) {
  if (!iso) return "";
  return new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "long" }).format(toDate(iso));
}

export default function DateField({
  label,
  value,
  onChange,
  maximumDate,
  minimumDate,
  disabled = false,
  pill = false, // شريحة مختصرة للترويسة بدل الحقل الكامل
  today, // حين يساويه التاريخ تُعرض كلمة "اليوم"
  style,
}) {
  useAppCalendar(); // إعادة الرسم عند تغيّر التقويم
  const colors = useColors();
  const styles = useStyles();
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const max = maximumDate ? toDate(maximumDate) : undefined;
  const min = minimumDate ? toDate(minimumDate) : undefined;
  const isToday = !today || value === today;

  function open() {
    if (disabled) return;
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: toDate(value),
        mode: "date",
        maximumDate: max,
        minimumDate: min,
        onValueChange: (_event, date) => date && onChange(toISO(date)),
      });
    } else {
      setDraft(toDate(value));
      setIosOpen(true);
    }
  }

  // منتقي iOS مشترك بين الصيغتين.
  const picker =
    Platform.OS === "ios" ? (
      <Modal visible={iosOpen} transparent animationType="fade" onRequestClose={() => setIosOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.card}>
            {draft ? (
              <DateTimePicker
                value={draft}
                mode="date"
                display="inline"
                locale="ar"
                maximumDate={max}
                minimumDate={min}
                accentColor={colors.primary}
                onValueChange={(_event, date) => date && setDraft(date)}
              />
            ) : null}
            <View style={styles.actions}>
              <Button title="إلغاء" tone="ghost" size="sm" style={{ flex: 1 }} onPress={() => setIosOpen(false)} />
              <Button
                title="تم"
                size="sm"
                style={{ flex: 1 }}
                onPress={() => {
                  if (draft) onChange(toISO(draft));
                  setIosOpen(false);
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    ) : null;

  if (pill) {
    // التاريخ السابق يُلوَّن كهرمانياً: التسجيل بأثر رجعي خطر صامت.
    const tone = isToday ? colors.textBody : colors.warning;
    return (
      <Pressable
        onPress={open}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`تاريخ الجلسة: ${formatISODate(value)}، اضغط للتغيير`}
        style={[styles.pill, !isToday && styles.pillPast, disabled && { opacity: 0.6 }, style]}
      >
        <Icon name="calendar" size={15} color={tone} />
        <AppText variant="captionBold" color={tone}>
          {isToday ? "اليوم" : formatShortDate(value)}
        </AppText>
        <Icon name="chevronDown" size={13} color={tone} />
        {picker}
      </Pressable>
    );
  }

  return (
    <View style={style}>
      {label ? (
        <AppText variant="bodyBold" style={{ marginBottom: 6 }}>
          {label}
        </AppText>
      ) : null}
      <Pressable
        onPress={open}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label ?? "التاريخ"}: ${formatISODate(value)}`}
        style={[styles.field, disabled && { opacity: 0.6 }]}
      >
        <Icon name="calendar" size={19} color={colors.primaryText} />
        <AppText variant="body" style={{ flex: 1 }}>
          {formatISODate(value)}
        </AppText>
      </Pressable>
      {picker}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  pillPast: { backgroundColor: colors.warningSoft, borderColor: colors.warning },
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.45)", justifyContent: "center", padding: spacing.lg },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.md },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
}));
