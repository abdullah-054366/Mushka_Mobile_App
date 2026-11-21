import { forwardRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import AppText from "@/components/AppText";
import Icon from "@/components/Icon";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius } from "@/theme";

// مطابق لحقول الويب:
// العنوان mb-2 text-sm font-semibold text-slate-700
// والحقل rounded-xl border border-slate-200 bg-white، وعند التركيز border-emerald-600
const TextField = forwardRef(function TextField(
  { label, icon, error, hint, secure = false, style, editable = true, multiline, ...inputProps },
  ref,
) {
  const styles = useStyles();
  const colors = useColors();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secure);

  return (
    <View style={style}>
      {label ? (
        <AppText variant="bodyBold" color={colors.slate700} style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.box,
          multiline && styles.multiline,
          focused && styles.focused,
          error && styles.errorBox,
          !editable && styles.readonly,
        ]}
      >
        {icon ? <Icon name={icon} size={18} color={focused ? colors.emerald700 : colors.slate400} /> : null}
        <TextInput
          ref={ref}
          {...inputProps}
          multiline={multiline}
          editable={editable}
          secureTextEntry={hidden}
          placeholderTextColor={colors.slate400}
          onFocus={(e) => {
            setFocused(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            inputProps.onBlur?.(e);
          }}
          style={[styles.input, multiline && styles.inputMultiline]}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((v) => !v)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "إظهار كلمة المرور" : "إخفاء كلمة المرور"}
          >
            <Icon name={hidden ? "eye" : "eyeOff"} size={18} color={colors.slate400} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.rose700} style={styles.below}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={colors.slate400} style={styles.below}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});

export default TextField;

const useStyles = makeStyles((colors) => ({
  label: { marginBottom: 8 },
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: radius.lg, // rounded-xl
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.surface,
  },
  multiline: { minHeight: 86, alignItems: "flex-start", paddingVertical: 10 },
  focused: { borderColor: colors.focus },
  errorBox: { borderColor: colors.rose600 },
  readonly: { backgroundColor: colors.slate50 },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.slate800, paddingVertical: 10 },
  inputMultiline: { textAlignVertical: "top", paddingVertical: 0 },
  below: { marginTop: 6 },
}));
