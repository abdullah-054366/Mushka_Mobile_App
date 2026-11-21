import { useState } from "react";
import { Modal, Platform, Pressable, View } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

// القيمة نص "HH:mm" (أو "HH:mm:ss" كما يرجعها الـ API).
const toDate = (value) => {
  const [h, m] = String(value || "00:00").split(":").map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
};
const toValue = (date) => `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

export function formatTime(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("ar", { hour: "2-digit", minute: "2-digit" }).format(toDate(value));
}

export default function TimeField({ label, value, onChange, disabled = false, style }) {
  const colors = useColors();
  const styles = useStyles();
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState(null);

  function open() {
    if (disabled) return;
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: toDate(value),
        mode: "time",
        is24Hour: true,
        onValueChange: (_event, date) => date && onChange(toValue(date)),
      });
    } else {
      setDraft(toDate(value));
      setIosOpen(true);
    }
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
        accessibilityLabel={`${label ?? "الوقت"}: ${formatTime(value)}`}
        style={[styles.field, disabled && { opacity: 0.6 }]}
      >
        <Icon name="history" size={19} color={colors.primaryText} />
        <AppText variant="body" style={{ flex: 1 }}>
          {formatTime(value)}
        </AppText>
      </Pressable>

      {Platform.OS === "ios" ? (
        <Modal visible={iosOpen} transparent animationType="fade" onRequestClose={() => setIosOpen(false)}>
          <View style={styles.backdrop}>
            <View style={styles.card}>
              {draft ? (
                <DateTimePicker
                  value={draft}
                  mode="time"
                  display="spinner"
                  locale="ar"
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
                    if (draft) onChange(toValue(draft));
                    setIosOpen(false);
                  }}
                />
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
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
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: "center", padding: spacing.lg },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.md },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
}));
