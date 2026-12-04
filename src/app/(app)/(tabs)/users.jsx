import { useEffect, useMemo, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { getCenters } from "@/api/centers";
import { createUser, deleteUser, getRoles, getUsers, resetUserPassword, setUserActive, updateUser } from "@/api/users";
import AppText from "@/components/AppText";
import Avatar from "@/components/Avatar";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import Dialog from "@/components/Dialog";
import Screen from "@/components/Screen";
import SearchBar from "@/components/SearchBar";
import SelectField from "@/components/SelectField";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import SwitchRow from "@/components/SwitchRow";
import TextField from "@/components/TextField";
import { useApi } from "@/hooks/useApi";
import { useExport } from "@/hooks/useExport";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { arDigits } from "@/lib/format";
import { CREATABLE_ROLES, generatePassword, ROLE_TITLES } from "@/lib/roles";
import { useColors } from "@/lib/appearance";
import { spacing } from "@/theme";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROLE_TONE = { PlatformAdmin: "gold", Admin: "gold", CenterAdmin: "sky", Teacher: "violet", Student: "slate" };

const EMPTY = { firstName: "", lastName: "", email: "", phoneNumber: "", roleId: "", centerId: "", password: "", isActive: true };

export default function UsersScreen() {
  const colors = useColors();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("");
  const toast = useToast();

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const { data, error: loadError, loading, reload, setData } = useApi(getUsers, [], { fallbackError: "تعذّر تحميل المستخدمين." });
  const { exporting, exportTable } = useExport();
  const { data: roles } = useApi(getRoles, [], { fallbackError: "" });
  const { data: centers } = useApi(getCenters, [], { fallbackError: "" });

  // مرجع ثابت ما لم تتغيّر البيانات، وإلا أُعيد حساب كل useMemo يعتمد عليها في كل رندر.
  const users = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const activeCount = users.filter((u) => u.isActive).length;
  const isNew = editing && !editing.userId;
  // المعلم والطالب لا يُغيَّر دورهما من هنا (لهما شاشتاهما).
  const lockedRole = editing && ["Teacher", "Student"].includes(editing.roleName);

  const roleOptions = useMemo(
    () =>
      (roles ?? [])
        .filter((r) => CREATABLE_ROLES.includes(r.roleName))
        .map((r) => ({ value: String(r.roleId), label: ROLE_TITLES[r.roleName] ?? r.roleName })),
    [roles],
  );

  const roleFilterOptions = useMemo(
    () => [{ value: "", label: "كل الأدوار" }, ...(roles ?? []).map((r) => ({ value: r.roleName, label: ROLE_TITLES[r.roleName] ?? r.roleName }))],
    [roles],
  );

  const centerOptions = useMemo(
    () =>
      (centers ?? [])
        .filter((c) => c.isActive || Number(c.centerId) === Number(form.centerId))
        .map((c) => ({ value: String(c.centerId), label: c.centerName })),
    [centers, form.centerId],
  );

  const roleName = (roles ?? []).find((r) => r.roleId === Number(form.roleId))?.roleName;
  const needsCenter = roleName === "CenterAdmin";

  const filtered = useMemo(() => {
    const q = search.trim();
    return users.filter((u) => {
      const name = [u.firstName, u.lastName].filter(Boolean).join(" ");
      return (
        (!q || name.includes(q) || String(u.email ?? "").toLowerCase().includes(q.toLowerCase())) &&
        (filter === "all" || (filter === "active" ? u.isActive : !u.isActive)) &&
        (!roleFilter || u.roleName === roleFilter)
      );
    });
  }, [users, search, filter, roleFilter]);

  useEffect(() => {
    if (!editing) return;
    const defaultRole = (roles ?? []).find((r) => r.roleName === "CenterAdmin")?.roleId;
    setForm({
      firstName: editing.firstName ?? "",
      lastName: editing.lastName ?? "",
      email: editing.email ?? "",
      phoneNumber: editing.phoneNumber ?? "",
      roleId: String(editing.roleId ?? defaultRole ?? ""),
      centerId: editing.centerId ? String(editing.centerId) : "",
      password: editing.userId ? "" : generatePassword(),
      isActive: editing.isActive ?? true,
    });
    setDialogError("");
  }, [editing, roles]);

  const set = (name) => (value) => setForm((cur) => ({ ...cur, [name]: value }));

  async function submit() {
    if (!form.firstName.trim() || !form.lastName.trim()) return setDialogError("الاسم الأول واسم العائلة مطلوبان.");
    if (!EMAIL_RE.test(form.email.trim())) return setDialogError("أدخل بريداً إلكترونياً صحيحاً.");
    if (!form.roleId) return setDialogError("اختر الدور.");
    if (needsCenter && !form.centerId) return setDialogError("مدير المركز يحتاج مركزاً.");
    if (isNew && form.password.length < 8) return setDialogError("كلمة المرور 8 أحرف على الأقل.");

    setDialogBusy(true);
    setDialogError("");
    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim() || null,
        roleId: Number(form.roleId),
        centerId: needsCenter ? Number(form.centerId) || null : lockedRole ? editing.centerId : null,
        isActive: form.isActive,
        ...(isNew ? { password: form.password } : {}),
      };
      if (isNew) {
        const created = await createUser(payload);
        setData((cur) => [created, ...(cur ?? [])]);
        toast.success("تمت إضافة المستخدم.");
      } else {
        const updated = await updateUser(editing.userId, payload);
        setData((cur) => (cur ?? []).map((u) => (u.userId === editing.userId ? updated : u)));
        toast.success("تم تحديث المستخدم.");
      }
      setEditing(null);
    } catch (e) {
      setDialogError(apiErrorMessage(e));
    } finally {
      setDialogBusy(false);
    }
  }

  async function submitPassword() {
    if (newPassword.length < 8) return setDialogError("كلمة المرور 8 أحرف على الأقل.");
    setDialogBusy(true);
    setDialogError("");
    try {
      await resetUserPassword(passwordTarget.userId, newPassword);
      setPasswordTarget(null);
      toast.success("تمت إعادة تعيين كلمة المرور.");
    } catch (e) {
      setDialogError(apiErrorMessage(e));
    } finally {
      setDialogBusy(false);
    }
  }

  async function toggleActive(user) {
    toast.error("");
    try {
      const updated = await setUserActive(user.userId, !user.isActive);
      setData((cur) => (cur ?? []).map((u) => (u.userId === user.userId ? updated : u)));
      toast.success(user.isActive ? "تم تعطيل الحساب." : "تم تفعيل الحساب.");
    } catch (e) {
      toast.error(apiErrorMessage(e));
    }
  }

  function confirmDelete(user) {
    const name = [user.firstName, user.lastName].filter(Boolean).join(" ");
    Alert.alert("حذف المستخدم", `سيُحذف «${name}». لا يمكن التراجع.`, [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: async () => {
          toast.error("");
          try {
            await deleteUser(user.userId);
            setData((cur) => (cur ?? []).filter((u) => u.userId !== user.userId));
            toast.success("تم حذف المستخدم.");
          } catch (e) {
            toast.error(apiErrorMessage(e));
          }
        },
      },
    ]);
  }

  function exportUsers() {
    exportTable({
      fileName: "المستخدمون",
      sheetName: "المستخدمون",
      headers: ["الاسم", "البريد", "الجوال", "الدور", "المركز", "الحالة"],
      rows: filtered.map((u) => [
        [u.firstName, u.lastName].filter(Boolean).join(" "),
        u.email ?? "",
        u.phoneNumber ?? "",
        ROLE_TITLES[u.roleName] ?? u.roleName ?? "",
        u.centerName ?? "",
        u.isActive ? "نشط" : "موقوف",
      ]),
      colWidths: [24, 28, 16, 14, 20, 10],
    });
  }

  return (
    <Screen
      title="المستخدمون"
      subtitle="حسابات المنصة وصلاحياتها"
      onRefresh={reload}
      right={<Button title="مستخدم" icon="plus" size="sm" onPress={() => setEditing({})} />}
    >
      {/* الأعداد داخل أزرار التصفية نفسها بدل بطاقات إحصاء منفصلة */}
      <Chips
        options={[
          { value: "all", label: `الكل ${arDigits(users.length)}` },
          { value: "active", label: `النشطون ${arDigits(activeCount)}` },
          { value: "inactive", label: `الموقوفون ${arDigits(users.length - activeCount)}` },
        ]}
        value={filter}
        onChange={setFilter}
        variant="segmented"
        size="sm"
      />

      <View style={styles.toolbar}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="ابحث بالاسم أو البريد" style={{ flex: 1 }} />
        <Button
          title="Excel"
          icon="download"
          tone="soft"
          size="sm"
          loading={exporting}
          onPress={exportUsers}
          accessibilityLabel="تصدير المستخدمين إلى Excel"
          style={styles.exportBtn}
        />
      </View>
      <SelectField title="الدور" value={roleFilter} options={roleFilterOptions} onChange={setRoleFilter} placeholder="كل الأدوار" />



      {loading ? (
        <LoadingView />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState icon="shield" title="لا يوجد مستخدمون" message="لا يوجد مستخدمون يطابقون البحث." />
      ) : (
        filtered.map((user) => {
          const name = [user.firstName, user.lastName].filter(Boolean).join(" ");
          return (
            <Card key={user.userId} style={!user.isActive && { opacity: 0.72 }}>
              <View style={styles.cardTop}>
                <Avatar name={name} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="heading" numberOfLines={1}>
                    {name}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                    {user.email}
                  </AppText>
                  <View style={styles.badges}>
                    <Badge label={ROLE_TITLES[user.roleName] ?? user.roleName} tone={ROLE_TONE[user.roleName] ?? "slate"} />
                    {user.centerName ? <Badge label={user.centerName} tone="slate" /> : null}
                    {!user.isActive ? <Badge label="موقوف" tone="rose" /> : null}
                  </View>
                </View>
              </View>

              {/* صفّان متساويان: التعديل وكلمة المرور، ثم التعطيل والحذف */}
              <View style={styles.actions}>
                <Button title="تعديل" icon="edit" tone="soft" size="sm" style={styles.actionBtn} onPress={() => setEditing(user)} />
                <Button
                  title="كلمة المرور"
                  icon="key"
                  tone="ghost"
                  size="sm"
                  style={styles.actionBtn}
                  onPress={() => {
                    setPasswordTarget(user);
                    setNewPassword(generatePassword());
                    setDialogError("");
                  }}
                />
              </View>
              <View style={[styles.actions, { marginTop: 6 }]}>
                <Button
                  title={user.isActive ? "تعطيل" : "تفعيل"}
                  icon={user.isActive ? "block" : "checkCircle"}
                  tone="ghost"
                  size="sm"
                  style={styles.actionBtn}
                  onPress={() => toggleActive(user)}
                />
                <Button title="حذف" icon="trash" tone="ghost" size="sm" style={styles.actionBtn} onPress={() => confirmDelete(user)} />
              </View>
            </Card>
          );
        })
      )}

      <Dialog
        visible={Boolean(editing)}
        title={isNew ? "إضافة مستخدم" : "تعديل مستخدم"}
        hint={lockedRole ? "دور هذا الحساب يُدار من شاشة المعلمين أو الطلاب." : undefined}
        error={dialogError}
        busy={dialogBusy}
        onClose={() => setEditing(null)}
        onSubmit={submit}
        submitLabel={isNew ? "إضافة" : "حفظ"}
        submitIcon={isNew ? "personAdd" : "check"}
      >
        <View style={styles.row}>
          <TextField style={{ flex: 1 }} label="الاسم الأول" value={form.firstName} onChangeText={set("firstName")} maxLength={100} />
          <TextField style={{ flex: 1 }} label="اسم العائلة" value={form.lastName} onChangeText={set("lastName")} maxLength={100} />
        </View>
        <TextField
          label="البريد الإلكتروني"
          icon="mail"
          value={form.email}
          onChangeText={set("email")}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TextField label="رقم الجوال (اختياري)" icon="phone" value={form.phoneNumber} onChangeText={set("phoneNumber")} keyboardType="phone-pad" maxLength={20} />
        <SelectField
          label="الدور"
          value={form.roleId}
          options={roleOptions}
          onChange={set("roleId")}
          disabled={Boolean(lockedRole)}
          placeholder={lockedRole ? ROLE_TITLES[editing?.roleName] ?? editing?.roleName : "اختر الدور"}
        />
        {needsCenter ? (
          <SelectField label="المركز" value={form.centerId} options={centerOptions} onChange={set("centerId")} searchable placeholder="اختر المركز" />
        ) : null}
        {isNew ? (
          <>
            <TextField
              label="كلمة المرور"
              icon="lock"
              value={form.password}
              onChangeText={set("password")}
              hint="وُلِّدت تلقائياً. انسخها وسلّمها للمستخدم."
              autoCapitalize="none"
              selectTextOnFocus
            />
            <Button title="توليد كلمة مرور أخرى" icon="refresh" tone="ghost" size="sm" onPress={() => set("password")(generatePassword())} />
          </>
        ) : null}
        <SwitchRow label="الحساب نشط" value={form.isActive} onValueChange={set("isActive")} />
      </Dialog>

      <Dialog
        visible={Boolean(passwordTarget)}
        title="إعادة تعيين كلمة المرور"
        hint={passwordTarget ? [passwordTarget.firstName, passwordTarget.lastName].filter(Boolean).join(" ") : undefined}
        error={dialogError}
        busy={dialogBusy}
        onClose={() => setPasswordTarget(null)}
        onSubmit={submitPassword}
        submitLabel="تعيين"
        submitIcon="key"
      >
        <TextField
          label="كلمة المرور الجديدة"
          icon="lock"
          value={newPassword}
          onChangeText={setNewPassword}
          autoCapitalize="none"
          selectTextOnFocus
          hint="انسخها قبل الحفظ، لن تظهر مرة أخرى."
        />
        <Button title="توليد كلمة مرور أخرى" icon="refresh" tone="ghost" size="sm" onPress={() => setNewPassword(generatePassword())} />
      </Dialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 2 },
  actions: { flexDirection: "row", gap: 6, marginTop: spacing.lg },
  actionBtn: { flex: 1, paddingHorizontal: 8 },
  toolbar: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  exportBtn: { height: 44, paddingHorizontal: 14 },
  row: { flexDirection: "row", gap: spacing.sm },
});
