import { useEffect, useMemo, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { getCenters } from "@/api/centers";
import {
  addTeacher,
  deleteTeacher,
  getTeachers,
  updateTeacher,
} from "@/api/teachers";
import { useAuth } from "@/auth/AuthContext";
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
import CardRow from "@/components/CardRow";
import StatCard from "@/components/StatCard";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import SwitchRow from "@/components/SwitchRow";
import TextField from "@/components/TextField";
import ResetPasswordDialog from "@/components/users/ResetPasswordDialog";
import { useApi } from "@/hooks/useApi";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { formatDate } from "@/lib/format";
import { ADMINS, generatePassword, hasRole } from "@/lib/roles";
import { useColors } from "@/lib/appearance";
import { spacing } from "@/theme";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FILTERS = [
  { value: "all", label: "الكل" },
  { value: "active", label: "النشطون" },
  { value: "inactive", label: "الموقوفون" },
];

const EMPTY = {
  firstName: "",
  lastName: "",
  email: "",
  phoneNumber: "",
  password: "",
  centerId: "",
  isActive: true,
};

export default function TeachersScreen() {
  const colors = useColors();
  const { user } = useAuth();
  const [resetTarget, setResetTarget] = useState(null);
  // إعادة التعيين لمسؤول المركز وحده؛ الخادم يفرض النطاق نفسه.
  const canReset = user?.role === "CenterAdmin";
  const isAdmin = hasRole(user?.role, ADMINS);

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const {
    data,
    error: loadError,
    loading,
    reload,
    setData,
  } = useApi(getTeachers, [], {
    fallbackError: "تعذّر تحميل المعلمين.",
  });
  const { data: centers } = useApi(getCenters, [], {
    enabled: isAdmin,
    fallbackError: "",
  });

  // مرجع ثابت ما لم تتغيّر البيانات، وإلا أُعيد حساب كل useMemo يعتمد عليها في كل رندر.
  const teachers = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const activeCount = teachers.filter((t) => t.isActive).length;
  const isNew = editing && !editing.teacherId;

  const filtered = useMemo(() => {
    const q = search.trim();
    return teachers.filter((t) => {
      const name = [t.firstName, t.lastName].filter(Boolean).join(" ");
      return (
        (!q ||
          name.includes(q) ||
          String(t.email ?? "")
            .toLowerCase()
            .includes(q.toLowerCase())) &&
        (filter === "all" || (filter === "active" ? t.isActive : !t.isActive))
      );
    });
  }, [teachers, search, filter]);

  const centerOptions = useMemo(
    () =>
      (centers ?? [])
        .filter((c) => c.isActive)
        .map((c) => ({ value: String(c.centerId), label: c.centerName })),
    [centers],
  );

  useEffect(() => {
    if (!editing) return;
    setForm({
      firstName: editing.firstName ?? "",
      lastName: editing.lastName ?? "",
      email: editing.email ?? "",
      phoneNumber: editing.phoneNumber ?? "",
      password: editing.teacherId ? "" : generatePassword(),
      centerId: String(
        editing.centerId ?? (isAdmin ? "" : (user?.centerId ?? "")),
      ),
      isActive: editing.isActive ?? true,
    });
    setDialogError("");
  }, [editing, isAdmin, user?.centerId]);

  const set = (name) => (value) =>
    setForm((cur) => ({ ...cur, [name]: value }));

  async function submit() {
    if (!form.firstName.trim() || !form.lastName.trim())
      return setDialogError("الاسم الأول واسم العائلة مطلوبان.");
    if (!EMAIL_RE.test(form.email.trim()))
      return setDialogError("أدخل بريداً إلكترونياً صحيحاً.");
    if (isNew) {
      if (isAdmin && !form.centerId) return setDialogError("اختر المركز.");
      if (form.password.length < 8)
        return setDialogError("كلمة المرور 8 أحرف على الأقل.");
    }

    setDialogBusy(true);
    setDialogError("");
    try {
      // المركز وكلمة المرور تُرسل عند الإنشاء فقط (مطابق للويب).
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim() || null,
        isActive: form.isActive,
      };
      if (isNew) {
        payload.centerId = Number(form.centerId) || null;
        payload.password = form.password;
        const created = await addTeacher(payload);
        setData((cur) => [created, ...(cur ?? [])]);
        toast.success("تمت إضافة المعلم.");
      } else {
        const updated = await updateTeacher(editing.teacherId, payload);
        setData((cur) =>
          (cur ?? []).map((t) =>
            t.teacherId === editing.teacherId ? updated : t,
          ),
        );
        toast.success("تم تحديث بيانات المعلم.");
      }
      setEditing(null);
    } catch (e) {
      setDialogError(apiErrorMessage(e));
    } finally {
      setDialogBusy(false);
    }
  }

  function confirmDelete(teacher) {
    const name = [teacher.firstName, teacher.lastName]
      .filter(Boolean)
      .join(" ");
    Alert.alert("حذف المعلم", `سيُحذف «${name}». لا يمكن التراجع.`, [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: async () => {
          toast.error("");
          try {
            await deleteTeacher(teacher.teacherId);
            setData((cur) =>
              (cur ?? []).filter((t) => t.teacherId !== teacher.teacherId),
            );
            toast.success("تم حذف المعلم.");
          } catch (e) {
            toast.error(apiErrorMessage(e));
          }
        },
      },
    ]);
  }

  return (
    <Screen
      title="المدرسون"
      subtitle="معلمو المركز وحساباتهم"
      onRefresh={reload}
      right={
        <Button
          title="معلم"
          icon="plus"
          size="sm"
          onPress={() => setEditing({})}
        />
      }
    >
      <CardRow itemWidth={245}>
        <StatCard
          compact
          label="المعلمون"
          value={teachers.length}
          icon="person"
          tone="violet"
        />
        <StatCard
          compact
          label="النشطون"
          value={activeCount}
          icon="checkCircle"
          tone="green"
        />
      </CardRow>

      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="ابحث باسم المعلم أو بريده"
      />
      <Chips
        options={FILTERS}
        value={filter}
        onChange={setFilter}
        columns={3}
        size="sm"
      />

      {loading ? (
        <LoadingView />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="person"
          title="لا يوجد معلمون"
          message="أضف معلماً ليظهر هنا."
        />
      ) : (
        filtered.map((teacher) => {
          const name = [teacher.firstName, teacher.lastName]
            .filter(Boolean)
            .join(" ");
          return (
            <Card
              key={teacher.teacherId}
              style={!teacher.isActive && { opacity: 0.72 }}
            >
              <View style={styles.cardTop}>
                <Avatar name={name} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="heading" numberOfLines={1}>
                    {name}
                  </AppText>
                  <AppText
                    variant="caption"
                    color={colors.textMuted}
                    numberOfLines={1}
                  >
                    {teacher.email}
                  </AppText>
                  <AppText
                    variant="micro"
                    color={colors.textFaint}
                    numberOfLines={1}
                  >
                    {teacher.phoneNumber ? `${teacher.phoneNumber} · ` : ""}
                    {isAdmin && teacher.centerName
                      ? `${teacher.centerName} · `
                      : ""}
                    انضم {formatDate(teacher.joinedAt)}
                  </AppText>
                </View>
                <Badge
                  label={teacher.isActive ? "نشط" : "موقوف"}
                  tone={teacher.isActive ? "green" : "slate"}
                />
              </View>

              <View style={styles.actions}>
                <Button
                  title="تعديل"
                  icon="edit"
                  tone="soft"
                  size="sm"
                  style={styles.actionBtn}
                  onPress={() => setEditing(teacher)}
                />
                {canReset && teacher.userId ? (
                  <Button
                    title="كلمة المرور"
                    icon="key"
                    tone="ghost"
                    size="sm"
                    style={styles.actionBtn}
                    onPress={() =>
                      setResetTarget({
                        userId: teacher.userId,
                        name: [teacher.firstName, teacher.lastName]
                          .filter(Boolean)
                          .join(" "),
                      })
                    }
                  />
                ) : null}
                <Button
                  title="حذف"
                  icon="trash"
                  tone="ghost"
                  size="sm"
                  style={styles.actionBtn}
                  onPress={() => confirmDelete(teacher)}
                />
              </View>

              
            </Card>
          );
        })
      )}

      <Dialog
        visible={Boolean(editing)}
        title={isNew ? "إضافة معلم" : "تعديل المعلم"}
        hint={
          isNew
            ? "يُنشأ له حساب دخول بالبريد وكلمة المرور."
            : "المركز وكلمة المرور لا يُعدَّلان من هنا."
        }
        error={dialogError}
        busy={dialogBusy}
        onClose={() => setEditing(null)}
        onSubmit={submit}
        submitLabel={isNew ? "إضافة" : "حفظ"}
        submitIcon={isNew ? "personAdd" : "check"}
      >
        <View style={styles.row}>
          <TextField
            style={{ flex: 1 }}
            label="الاسم الأول"
            value={form.firstName}
            onChangeText={set("firstName")}
            maxLength={100}
          />
          <TextField
            style={{ flex: 1 }}
            label="اسم العائلة"
            value={form.lastName}
            onChangeText={set("lastName")}
            maxLength={100}
          />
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
        <TextField
          label="رقم الجوال (اختياري)"
          icon="phone"
          value={form.phoneNumber}
          onChangeText={set("phoneNumber")}
          keyboardType="phone-pad"
          maxLength={20}
        />
        {isNew ? (
          <>
            {isAdmin ? (
              <SelectField
                label="المركز"
                value={form.centerId}
                options={centerOptions}
                onChange={set("centerId")}
                searchable
                placeholder="اختر المركز"
              />
            ) : null}
            <TextField
              label="كلمة المرور"
              icon="lock"
              value={form.password}
              onChangeText={set("password")}
              hint="وُلِّدت تلقائياً. انسخها وسلّمها للمعلم."
              autoCapitalize="none"
              selectTextOnFocus
            />
            <Button
              title="توليد كلمة مرور أخرى"
              icon="refresh"
              tone="ghost"
              size="sm"
              onPress={() => set("password")(generatePassword())}
            />
          </>
        ) : null}
        <SwitchRow
          label="الحساب نشط"
          value={form.isActive}
          onValueChange={set("isActive")}
        />
      </Dialog>

      {resetTarget ? (
        <ResetPasswordDialog
          target={resetTarget}
          onClose={() => setResetTarget(null)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg },
  actionBtn: { flex: 1, paddingHorizontal: 8 },
  row: { flexDirection: "row", gap: spacing.sm },
});
