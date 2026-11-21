import { useRef, useState } from "react";
import { View } from "react-native";
import { Link, useLocalSearchParams } from "expo-router";
import AppText from "@/components/AppText";
import AuthShell from "@/components/auth/AuthShell";
import Button from "@/components/Button";
import Notice from "@/components/Notice";
import TextField from "@/components/TextField";
import { useAuth } from "@/auth/AuthContext";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts } from "@/theme";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { login } = useAuth();
  const { message } = useLocalSearchParams();
  const passwordRef = useRef(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const next = {};
    if (!EMAIL_RE.test(email.trim())) next.email = "أدخل بريداً إلكترونياً صحيحاً.";
    if (!password) next.password = "أدخل كلمة المرور.";
    setErrors(next);
    toast.error("");
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await login({ email, password });
      // التوجيه يتم تلقائياً عبر الحماية في التخطيط الجذري.
    } catch (err) {
      toast.error(apiErrorMessage(err, "تعذّر تسجيل الدخول."));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell title="أهلاً بعودتك" subtitle="سجّل الدخول لمتابعة الحفظ والحضور.">
      <Notice tone="success">{typeof message === "string" ? message : ""}</Notice>

      <TextField
        label="البريد الإلكتروني"
        icon="mail"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        placeholder="name@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="كلمة المرور"
        icon="lock"
        secure
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        placeholder="••••••••"
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />


      <Button title="تسجيل الدخول" icon="key" loading={submitting} onPress={submit} style={{ marginTop: 6 }} />

      <View style={styles.footer}>
        <AppText variant="body" color={colors.textMuted}>
          طالب جديد؟
        </AppText>
        <Link href="/register" style={styles.link}>
          أنشئ حساباً برمز المركز
        </Link>
      </View>
    </AuthShell>
  );
}

const useStyles = makeStyles((colors) => ({
  footer: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 10 },
  link: { fontFamily: fonts.bold, fontSize: 14, color: colors.primaryText },
}));
