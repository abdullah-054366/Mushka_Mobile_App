import { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppText from "@/components/AppText";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius, spacing } from "@/theme";

// قائمة اختيار بنمط الجوال: حقل يفتح نافذة سفلية فيها الخيارات وبحث اختياري.
// options: [{ value, label, description?, disabled? }]
export default function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = "اختر",
  disabled = false,
  searchable,
  error,
  style,
  title,
  renderTrigger, // ({ selected, placeholder, open }) => عنصر بديل عن الحقل
}) {
  const colors = useColors();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = options.find((o) => String(o.value) === String(value));
  const canSearch = searchable ?? options.length > 12;

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return options;
    return options.filter((o) => String(o.label).includes(q) || String(o.description ?? "").includes(q));
  }, [options, query]);

  function close() {
    setOpen(false);
    setQuery("");
  }

  const sheet = (
      <Modal visible={open} animationType="slide" transparent onRequestClose={close}>
        <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="إغلاق" />
        <SafeAreaView edges={["bottom"]} style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <AppText variant="heading" style={{ flex: 1 }}>
              {title ?? label ?? placeholder}
            </AppText>
            <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel="إغلاق">
              <Icon name="close" size={20} color={colors.textMuted} />
            </Pressable>
          </View>
          {canSearch ? (
            <View style={styles.search}>
              <Icon name="search" size={18} color={colors.textFaint} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="بحث…"
                placeholderTextColor={colors.textFaint}
                style={styles.searchInput}
                autoCorrect={false}
              />
            </View>
          ) : null}
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.value)}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={20}
            ListEmptyComponent={
              <AppText variant="body" color={colors.textMuted} style={{ textAlign: "center", padding: 24 }}>
                لا توجد نتائج.
              </AppText>
            }
            renderItem={({ item }) => {
              const active = String(item.value) === String(value);
              return (
                <Pressable
                  disabled={item.disabled}
                  onPress={() => {
                    onChange(item.value);
                    close();
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active, disabled: item.disabled }}
                  style={({ pressed }) => [
                    styles.option,
                    active && styles.optionActive,
                    pressed && { backgroundColor: colors.surfaceAlt },
                    item.disabled && { opacity: 0.35 },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <AppText variant={active ? "bodyBold" : "body"} color={active ? colors.primary : colors.text}>
                      {item.label}
                    </AppText>
                    {item.description ? (
                      <AppText variant="caption" color={colors.textMuted}>
                        {item.description}
                      </AppText>
                    ) : null}
                  </View>
                  {active ? <Icon name="check" size={18} color={colors.primaryText} /> : null}
                </Pressable>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
  );

  // مُشغِّل مخصّص (بطاقة الطالب مثلاً) بدل الحقل القياسي.
  if (renderTrigger) {
    return (
      <View style={style}>
        {renderTrigger({ selected, placeholder, open: () => !disabled && setOpen(true), disabled })}
        {sheet}
      </View>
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
        onPress={() => !disabled && setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label ?? title ?? ""}: ${selected?.label ?? placeholder}`}
        style={[styles.field, error && { borderColor: colors.danger }, disabled && styles.disabled]}
      >
        <AppText variant="body" color={selected ? colors.text : colors.textFaint} style={{ flex: 1 }} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </AppText>
        <Icon name="chevronForward" size={14} color={colors.textFaint} style={{ transform: [{ rotate: "-90deg" }] }} />
      </Pressable>
      {error ? (
        <AppText variant="caption" color={colors.danger} style={{ marginTop: 4 }}>
          {error}
        </AppText>
      ) : null}

      {sheet}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  disabled: { backgroundColor: colors.surfaceAlt, opacity: 0.7 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.4)" },
  sheet: {
    maxHeight: "75%",
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: spacing.md,
  },
  sheetHeader: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, paddingVertical: 10, color: colors.text },
  option: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: spacing.lg, paddingVertical: 14 },
  optionActive: { backgroundColor: colors.primarySoft },
}));
