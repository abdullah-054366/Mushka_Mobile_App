import { useMemo, useState } from "react";
import { Share, View } from "react-native";
import { getGroups } from "@/api/groups";
import { createStudent } from "@/api/students";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import Dialog from "@/components/Dialog";
import SelectField from "@/components/SelectField";
import TextField from "@/components/TextField";
import { useApi } from "@/hooks/useApi";
import { apiErrorMessage } from "@/lib/apiError";
import { makeStyles, useColors } from "@/lib/appearance";
import { generatePassword } from "@/lib/roles";
import { useToast } from "@/lib/toast";
import { fonts, radius, spacing } from "@/theme";

const asList = (data) => (Array.isArray(data) ? data : data?.data ?? []);

/**
 * إنشاء حساب طالب من المعلّم أو مسؤول المركز.
 * مرحلتان: نموذج، ثمّ عرض البيانات. كلمة المرور لا تُخزَّن ولا تظهر بعد الإغلاق،
 * فلا نغلق النافذة بعد الحفظ حتى تُسلَّم لوليّ الأمر.
 */
export default function AddStudentDialog({ onClose, onCreated }) {
  const colors = useColors();
  const styles = useStyles();
  const toast = useToast();

  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phoneNumber: "", halaqaId: "" });
  const [password, setPassword] = useState(generatePassword);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);

  const { data: halaqaData } = useApi(getGroups, [], { fallbackError: "تعذّر تحميل الحلقات." });

  const options = useMemo(
    () =>
      asList(halaqaData)
        .filter((item) => item.isActive !== false)
        .map((item) => ({
          value: String(item.halaqaId ?? item.id),
          label: item.halaqaName ?? item.name ?? `حلقة ${item.halaqaId ?? item.id}`,
        })),
    [halaqaData],
  );

  // حلقة واحدة فقط: لا معنى لمطالبة المعلّم باختيارها.
  const halaqaId = form.halaqaId || (options.length === 1 ? options[0].value : "");

  const update = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));

  const invalid = !form.firstName.trim() || !form.email.trim() || !halaqaId || password.length < 8;

  async function submit() {
    if (created) return onClose();
    if (invalid) return setError("أكمل الاسم والبريد والحلقة، وكلمة مرور من 8 أحرف على الأقل.");
    setBusy(true);
    setError("");
    try {
      const student = await createStudent({
        halaqaId: Number(halaqaId),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim() || null,
        password,
        isActive: true,
      });
      setCreated(student);
      onCreated?.();
      toast.success("أُنشئ حساب الطالب.");
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function shareCredentials() {
    const name = [form.firstName.trim(), form.lastName.trim()].filter(Boolean).join(" ");
    try {
      await Share.share({
        message: `بيانات دخول ${name} إلى منصة وِرْد\nالبريد: ${form.email.trim()}\nكلمة المرور: ${password}`,
      });
    } catch {
      setError("تعذّر الإرسال. انسخ البيانات يدوياً.");
    }
  }

  return (
    <Dialog
      visible
      title={created ? "تم إنشاء الطالب" : "إضافة طالب"}
      hint={created ? "سلّم البيانات لوليّ الأمر الآن" : "يُنشأ الحساب في الحلقة مباشرة"}
      error={error}
      busy={busy}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={created ? "تم" : "إضافة"}
      submitIcon={created ? "check" : "personAdd"}
      submitDisabled={!created && invalid}
      hideCancel={Boolean(created)}
    >
      {created ? (
        <View style={styles.card}>
          <AppText variant="captionBold" color={colors.warning}>
            كلمة المرور لن تظهر مرة أخرى بعد إغلاق النافذة.
          </AppText>
          <View style={{ gap: 4 }}>
            <AppText variant="caption" color={colors.textMuted}>
              البريد
            </AppText>
            <AppText selectable style={styles.mono}>
              {form.email.trim()}
            </AppText>
          </View>
          <View style={{ gap: 4 }}>
            <AppText variant="caption" color={colors.textMuted}>
              كلمة المرور
            </AppText>
            <AppText selectable style={styles.mono}>
              {password}
            </AppText>
          </View>
          <Button title="إرسال البيانات" icon="share" tone="ghost" size="sm" onPress={shareCredentials} />
        </View>
      ) : (
        <>
          <TextField label="الاسم الأول" icon="person" value={form.firstName} onChangeText={update("firstName")} />
          <TextField label="اسم العائلة" value={form.lastName} onChangeText={update("lastName")} />
          <SelectField
            label="الحلقة"
            value={halaqaId}
            options={options}
            onChange={update("halaqaId")}
            placeholder={options.length ? "اختر الحلقة" : "لا توجد حلقات"}
            disabled={options.length === 0}
          />
          <TextField
            label="البريد الإلكتروني"
            icon="mail"
            value={form.email}
            onChangeText={update("email")}
            keyboardType="email-address"
            autoCapitalize="none"
            hint="يُستخدم للدخول. للطفل: بريد وليّ الأمر."
          />
          <TextField
            label="جهة التواصل"
            icon="phone"
            value={form.phoneNumber}
            onChangeText={update("phoneNumber")}
            keyboardType="phone-pad"
            hint="جوّال وليّ الأمر للطفل، أو جوّال الطالب نفسه للكبير."
          />
          <TextField
            label="كلمة المرور المبدئية"
            icon="lock"
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            selectTextOnFocus
            hint="تُعرض بعد الحفظ مرة واحدة."
          />
          <Button
            title="توليد كلمة مرور أخرى"
            icon="refresh"
            tone="ghost"
            size="sm"
            onPress={() => setPassword(generatePassword())}
          />
        </>
      )}
    </Dialog>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderWarning,
    backgroundColor: colors.warningSoft,
  },
  mono: { fontFamily: fonts.bold, fontSize: 15, writingDirection: "ltr", textAlign: "left" },
}));
