import { useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { changePassword, getProfile, logoutEverywhere, updateProfile } from "@/api/account";
import { useAuth } from "@/auth/AuthContext";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import Screen from "@/components/Screen";
import { ErrorState, LoadingView } from "@/components/StateViews";
import TextField from "@/components/TextField";
import Appearance from "@/components/settings/Appearance";
import CenterSettings from "@/components/settings/CenterSettings";
import PlatformSettings from "@/components/settings/PlatformSettings";
import SystemStatus from "@/components/settings/SystemStatus";
import { useApi } from "@/hooks/useApi";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { ADMINS, hasRole, ROLE_TITLES } from "@/lib/roles";
import { useColors } from "@/lib/appearance";
import { spacing } from "@/theme";

function ProfileSection() {
  const colors = useColors();
  const { setDisplayName } = useAuth();
  const { data, error: loadError, loading, reload } = useApi(getProfile, [], { fallbackError: "تعذّر تحميل الملف الشخصي." });
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (data) {
      setForm({ firstName: data.firstName ?? "", lastName: data.lastName ?? "", phoneNumber: data.phoneNumber ?? "" });
    }
  }, [data]);

  if (loading) return <LoadingView />;
  if (loadError || !form) return <ErrorState message={loadError} onRetry={reload} />;

  const set = (name) => (value) => setForm((cur) => ({ ...cur, [name]: value }));

  async function save() {
    toast.error("");
    toast.success("");
    if (!form.firstName.trim() || !form.lastName.trim()) return toast.error("الاسم الأول واسم العائلة مطلوبان.");
    setSaving(true);
    try {
      const saved = await updateProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phoneNumber: form.phoneNumber.trim(),
      });
      setDisplayName(`${saved.firstName} ${saved.lastName}`.trim());
      toast.success("تم حفظ الملف الشخصي.");
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="الملف الشخصي" hint="بياناتك كما تظهر داخل النظام." icon="person">
      <View style={{ gap: spacing.md }}>
        <View style={styles.row}>
          <TextField style={{ flex: 1 }} label="الاسم الأول" value={form.firstName} onChangeText={set("firstName")} maxLength={50} />
          <TextField style={{ flex: 1 }} label="اسم العائلة" value={form.lastName} onChangeText={set("lastName")} maxLength={50} />
        </View>
        <TextField label="رقم الجوال" icon="phone" value={form.phoneNumber} onChangeText={set("phoneNumber")} keyboardType="phone-pad" maxLength={20} />
        <TextField label="البريد الإلكتروني" icon="mail" value={data.email ?? ""} editable={false} />
        <AppText variant="caption" color={colors.textMuted}>
          {ROLE_TITLES[data.roleName] ?? data.roleName}
          {data.centerName ? ` · ${data.centerName}` : ""}. البريد والدور لا يُعدَّلان من هنا.
        </AppText>
        <Button title="حفظ" icon="check" loading={saving} onPress={save} />
      </View>
    </Card>
  );
}

function SecuritySection() {
  const { logout } = useAuth();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [allBusy, setAllBusy] = useState(false);
  const toast = useToast();

  const set = (name) => (value) => setForm((cur) => ({ ...cur, [name]: value }));

  async function submit() {
    toast.error("");
    if (!form.currentPassword) return toast.error("أدخل كلمة المرور الحالية.");
    if (form.newPassword.length < 8) return toast.error("كلمة المرور الجديدة يجب ألا تقل عن 8 أحرف.");
    if (form.newPassword !== form.confirm) return toast.error("تأكيد كلمة المرور غير مطابق.");
    setSaving(true);
    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      // تُنهى كل الجلسات بعد التغيير، فنخرج ونطلب الدخول من جديد.
      await logout();
    } catch (e) {
      toast.error(apiErrorMessage(e));
      setSaving(false);
    }
  }

  function everywhere() {
    Alert.alert("الخروج من كل الأجهزة", "سيتم إلغاء جلساتك على جميع الأجهزة. متابعة؟", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "خروج من الكل",
        style: "destructive",
        onPress: async () => {
          toast.error("");
          setAllBusy(true);
          try {
            await logoutEverywhere();
            await logout();
          } catch (e) {
            toast.error(apiErrorMessage(e));
            setAllBusy(false);
          }
        },
      },
    ]);
  }

  return (
    <View style={{ gap: spacing.lg }}>
      <Card title="تغيير كلمة المرور" hint="بعد التغيير تُنهى جميع الجلسات وتسجّل الدخول من جديد." icon="key">
        <View style={{ gap: spacing.md }}>
          <TextField label="كلمة المرور الحالية" icon="lock" secure value={form.currentPassword} onChangeText={set("currentPassword")} autoCapitalize="none" autoComplete="current-password" />
          <TextField label="كلمة المرور الجديدة" hint="8 أحرف على الأقل" icon="lock" secure value={form.newPassword} onChangeText={set("newPassword")} autoCapitalize="none" autoComplete="new-password" />
          <TextField label="تأكيد كلمة المرور الجديدة" icon="lock" secure value={form.confirm} onChangeText={set("confirm")} autoCapitalize="none" autoComplete="new-password" />
          <Button title="تغيير كلمة المرور" icon="key" loading={saving} onPress={submit} />
        </View>
      </Card>

      <Card
        title="الخروج من كل الأجهزة"
        hint="يُلغي جلسات الدخول المحفوظة على جميع أجهزتك. قد تبقى جلسة مفتوحة صالحة حتى 30 دقيقة ثم تُطلب كلمة المرور."
        icon="logout"
      >
        <View style={{ gap: spacing.md }}>
          <Button title="خروج من كل الأجهزة" icon="logout" tone="danger" loading={allBusy} onPress={everywhere} />
        </View>
      </Card>
    </View>
  );
}

export default function SettingsScreen() {
  const { role } = useAuth();
  const isAdmin = hasRole(role, ADMINS);
  const hasCenter = isAdmin || role === "CenterAdmin";

  const tabs = useMemo(
    () => [
      { value: "profile", label: "حسابي" },
      { value: "security", label: "الأمان" },
      { value: "appearance", label: "المظهر" },
      ...(hasCenter ? [{ value: "center", label: "المركز" }] : []),
      ...(isAdmin ? [{ value: "system", label: "النظام" }] : []),
    ],
    [hasCenter, isAdmin],
  );

  const [tab, setTab] = useState("profile");

  return (
    <Screen title="الإعدادات" subtitle="حسابك والمركز والنظام">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        <Chips
          options={tabs}
          value={tab}
          onChange={setTab}
          columns={tabs.length}
          size="sm"
          style={{ width: tabs.length * 92, gap: 6 }}
        />
      </ScrollView>

      {tab === "profile" ? <ProfileSection /> : null}
      {tab === "security" ? <SecuritySection /> : null}
      {tab === "appearance" ? <Appearance /> : null}
      {tab === "center" && hasCenter ? <CenterSettings isAdmin={isAdmin} /> : null}
      {tab === "system" && isAdmin ? (
        <View style={{ gap: spacing.lg }}>
          <PlatformSettings />
          <SystemStatus />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm },
  tabs: { paddingVertical: 2 },
});
