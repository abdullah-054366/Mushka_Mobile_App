import { useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import AppText from "@/components/AppText";
import AuthShell from "@/components/auth/AuthShell";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import OutlineButton from "@/components/auth/OutlineButton";
import Icon from "@/components/Icon";
import Notice from "@/components/Notice";
import TextField from "@/components/TextField";
import { useAuth } from "@/auth/AuthContext";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY = {
  firstName: "",
  lastName: "",
  email: "",
  phoneNumber: "",
  centerCode: "",
  password: "",
  confirmPassword: "",
};

function validate(form, halaqat, halaqaId) {
  const e = {};
  if (!form.firstName.trim()) e.firstName = "الاسم الأول مطلوب.";
  if (!form.lastName.trim()) e.lastName = "اسم العائلة مطلوب.";
  if (!EMAIL_RE.test(form.email.trim())) e.email = "أدخل بريداً إلكترونياً صحيحاً.";
  if (!form.centerCode.trim()) e.centerCode = "رمز المركز مطلوب، اطلبه من إدارة المركز.";
  if (form.password.length < 8) e.password = "كلمة المرور 8 أحرف على الأقل.";
  if (form.password !== form.confirmPassword) e.confirmPassword = "كلمتا المرور غير متطابقتين.";
  if (halaqat.length > 0 && !halaqaId) e.halaqa = "اختر الحلقة التي تريد الانضمام إليها.";
  return e;
}

export default function RegisterScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { register, loadCenterHalaqat } = useAuth();
  const router = useRouter();
  const refs = useRef({});

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  // الحلقات تُحمَّل بعد التحقق من رمز المركز.
  const [halaqat, setHalaqat] = useState([]);
  const [halaqaId, setHalaqaId] = useState(null);
  const [checkedCode, setCheckedCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [codeNotice, setCodeNotice] = useState("");

  const set = (name) => (value) => {
    setForm((current) => ({ ...current, [name]: value }));
    if (name === "centerCode") {
      setHalaqat([]);
      setHalaqaId(null);
      setCheckedCode("");
      setCodeNotice("");
    }
  };
  const focus = (name) => () => refs.current[name]?.focus();
  const bind = (name) => (el) => {
    refs.current[name] = el;
  };

  async function checkCode() {
    const code = form.centerCode.trim();
    setErrors((cur) => ({ ...cur, centerCode: undefined }));
    toast.error("");
    setCodeNotice("");
    if (!code) return setErrors((cur) => ({ ...cur, centerCode: "أدخل رمز المركز أولاً." }));

    setChecking(true);
    try {
      const list = await loadCenterHalaqat(code);
      setHalaqat(list);
      setHalaqaId(null);
      setCheckedCode(code);
      if (list.length === 0) {
        setCodeNotice("الرمز صحيح، ولا توجد حلقات في هذا المركز بعد. ستُضاف إلى حلقة لاحقاً من إدارة المركز.");
      }
    } catch (err) {
      setHalaqat([]);
      setCheckedCode("");
      setErrors((cur) => ({ ...cur, centerCode: apiErrorMessage(err, "تعذّر التحقق من رمز المركز.") }));
    } finally {
      setChecking(false);
    }
  }

  async function submit() {
    const code = form.centerCode.trim();
    if (code !== checkedCode) {
      toast.error("");
      return setErrors({ centerCode: "اضغط «عرض الحلقات» للتحقق من رمز المركز أولاً." });
    }

    const next = validate(form, halaqat, halaqaId);
    setErrors(next);
    toast.error("");
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
        centerCode: code,
        halaqaId: halaqaId ?? null,
        password: form.password,
      });
      router.replace({ pathname: "/login", params: { message: "تم إنشاء حسابك، سجّل الدخول للبدء." } });
    } catch (err) {
      toast.error(apiErrorMessage(err, "تعذّر إنشاء الحساب."));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell compactHero title="إنشاء حساب طالب" subtitle="أدخل بياناتك، ثم اختر حلقتك في المركز.">
      <View style={styles.row}>
        <TextField
          style={styles.half}
          label="الاسم الأول"
          value={form.firstName}
          onChangeText={set("firstName")}
          error={errors.firstName}
          autoComplete="given-name"
          returnKeyType="next"
          onSubmitEditing={focus("lastName")}
        />
        <TextField
          ref={bind("lastName")}
          style={styles.half}
          label="اسم العائلة"
          value={form.lastName}
          onChangeText={set("lastName")}
          error={errors.lastName}
          autoComplete="family-name"
          returnKeyType="next"
          onSubmitEditing={focus("email")}
        />
      </View>
      <TextField
        ref={bind("email")}
        label="البريد الإلكتروني"
        icon="mail"
        value={form.email}
        onChangeText={set("email")}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        returnKeyType="next"
        onSubmitEditing={focus("phoneNumber")}
      />
      <TextField
        ref={bind("phoneNumber")}
        label="رقم الجوال (اختياري)"
        icon="phone"
        value={form.phoneNumber}
        onChangeText={set("phoneNumber")}
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={20}
        returnKeyType="next"
        onSubmitEditing={focus("centerCode")}
      />

      <TextField
        ref={bind("centerCode")}
        label="رمز المركز"
        icon="center"
        value={form.centerCode}
        onChangeText={set("centerCode")}
        error={errors.centerCode}
        hint="يحصل عليه الطالب من إدارة المركز."
        autoCapitalize="none"
        maxLength={10}
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={checkCode}
      />
      <OutlineButton
        title={checkedCode ? "تحديث الحلقات" : "عرض حلقات المركز"}
        icon="groups"
        height={48}
        loading={checking}
        onPress={checkCode}
      />
      <Notice tone="info">{codeNotice}</Notice>

      {halaqat.length > 0 ? (
        <View style={styles.halaqat}>
          <AppText variant="bodyBold">اختر حلقتك</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            لا يمكنك تغييرها بعد التسجيل إلا عن طريق إدارة المركز أو المعلم.
          </AppText>
          {halaqat.map((halaqa) => {
            const selected = halaqaId === halaqa.halaqaId;
            return (
              <Pressable
                key={halaqa.halaqaId}
                onPress={() => setHalaqaId(halaqa.halaqaId)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={halaqa.halaqaName}
                style={({ pressed }) => [
                  styles.halaqa,
                  selected && styles.halaqaActive,
                  pressed && !selected && { backgroundColor: colors.emerald50 },
                ]}
              >
                <View style={[styles.radio, selected && styles.radioActive]}>
                  {selected ? <Icon name="check" size={13} color={colors.onPrimary} /> : null}
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <AppText variant="bodyBold" numberOfLines={1}>
                    {halaqa.halaqaName}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                    {halaqa.teacherName ? `المعلم: ${halaqa.teacherName}` : "بلا معلم بعد"}
                  </AppText>
                  {halaqa.description ? (
                    <AppText variant="micro" color={colors.textFaint} numberOfLines={2}>
                      {halaqa.description}
                    </AppText>
                  ) : null}
                </View>
                <Badge label={`${halaqa.studentCount} طالب`} tone="slate" />
              </Pressable>
            );
          })}
          {errors.halaqa ? (
            <AppText variant="caption" color={colors.danger}>
              {errors.halaqa}
            </AppText>
          ) : null}
        </View>
      ) : null}

      <TextField
        ref={bind("password")}
        label="كلمة المرور"
        icon="lock"
        secure
        value={form.password}
        onChangeText={set("password")}
        error={errors.password}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={focus("confirmPassword")}
      />
      <TextField
        ref={bind("confirmPassword")}
        label="تأكيد كلمة المرور"
        icon="lock"
        secure
        value={form.confirmPassword}
        onChangeText={set("confirmPassword")}
        error={errors.confirmPassword}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={submit}
      />


      <Button title="إنشاء الحساب" icon="personAdd" loading={submitting} onPress={submit} style={{ marginTop: 6 }} />

      <View style={styles.footer}>
        <View style={styles.dividerRow}>
          <View style={styles.line} />
          <AppText variant="caption" color={colors.textMuted}>
            لديك حساب؟
          </AppText>
          <View style={styles.line} />
        </View>
        <OutlineButton
          title="تسجيل الدخول"
          icon="key"
          onPress={() => router.replace("/login")}
        />
      </View>
    </AuthShell>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: "row", gap: spacing.md },
  half: { flex: 1 },
  halaqat: { gap: spacing.sm },
  halaqa: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  halaqaActive: { borderColor: colors.primary, backgroundColor: colors.emerald50 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  radioActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  footer: { gap: 14, marginTop: 18 },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  line: { flex: 1, height: 1, backgroundColor: colors.borderStrong },
}));
