import { useState } from "react";
import { resetUserPassword } from "@/api/users";
import Button from "@/components/Button";
import Dialog from "@/components/Dialog";
import TextField from "@/components/TextField";
import { apiErrorMessage } from "@/lib/apiError";
import { generatePassword } from "@/lib/roles";
import { useToast } from "@/lib/toast";

/**
 * إعادة تعيين كلمة مرور حساب. target: { userId, name }.
 * كلمة المرور تُسلَّم باليد ولا تُعرض بعد الإغلاق، فالتوليد قبل الحفظ لا بعده.
 */
export default function ResetPasswordDialog({ target, onClose }) {
  const toast = useToast();
  const [password, setPassword] = useState(generatePassword);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (password.length < 8) return setError("كلمة المرور 8 أحرف على الأقل.");
    setBusy(true);
    setError("");
    try {
      await resetUserPassword(target.userId, password);
      onClose();
      toast.success("تمت إعادة التعيين. جلسات الحساب الأخرى انتهت.");
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      visible={Boolean(target)}
      title="إعادة تعيين كلمة المرور"
      hint={target?.name}
      error={error}
      busy={busy}
      onClose={onClose}
      onSubmit={submit}
      submitLabel="تعيين"
      submitIcon="key"
    >
      <TextField
        label="كلمة المرور الجديدة"
        icon="lock"
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        selectTextOnFocus
        hint="انسخها قبل الحفظ، لن تظهر مرة أخرى."
      />
      <Button
        title="توليد كلمة مرور أخرى"
        icon="refresh"
        tone="ghost"
        size="sm"
        onPress={() => setPassword(generatePassword())}
      />
    </Dialog>
  );
}
