import { useEffect, useMemo, useState } from "react";
import { Alert, View } from "react-native";
import { useRouter } from "expo-router";
import { getCenterSettings } from "@/api/account";
import { getCenters } from "@/api/centers";
import { addGroup, deleteGroup, getGroups, updateGroup } from "@/api/groups";
import { getTeachers } from "@/api/teachers";
import { useAuth } from "@/auth/AuthContext";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import Dialog from "@/components/Dialog";
import Icon from "@/components/Icon";
import Screen from "@/components/Screen";
import SearchBar from "@/components/SearchBar";
import SelectField from "@/components/SelectField";
import CardRow from "@/components/CardRow";
import StatCard from "@/components/StatCard";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import DaysPicker, { parseDays } from "@/components/DaysPicker";
import SwitchRow from "@/components/SwitchRow";
import TextField from "@/components/TextField";
import { useApi } from "@/hooks/useApi";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { ADMINS, hasRole } from "@/lib/roles";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const FILTERS = [
  { value: "all", label: "الكل" },
  { value: "active", label: "نشطة" },
  { value: "inactive", label: "موقوفة" },
];

const EMPTY = { halaqaName: "", description: "", centerId: "", teacherId: "", days: "0,1,2,3,4", isActive: true };



export default function GroupsScreen() {
  const colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = hasRole(user?.role, ADMINS);
  // المعلم يرى حلقاته ويدير طلابها فقط؛ إنشاء الحلقات وتعديلها للإدارة.
  // إنشاء الحلقة وتعديلها لمسؤول المركز؛ المعلّم يراها ولا يغيّرها، ومدير
  // المنصّة لا يصل إلى الشاشة أصلاً.
  const canManageGroups = user?.role === "CenterAdmin";

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const toast = useToast();
  const [editing, setEditing] = useState(null); // null | {} | group
  const [form, setForm] = useState(EMPTY);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  // أيام الحلقات الافتراضية من إعدادات المركز: بها تبدأ كل حلقة جديدة.
  const { data: centerSettings } = useApi(() => getCenterSettings(), [], { enabled: canManageGroups, fallbackError: "" });
  const centerDefaultDays = centerSettings?.defaultDays || null;

  const { data, error: loadError, loading, reload, setData } = useApi(getGroups, [], {
    fallbackError: "تعذّر تحميل الحلقات.",
  });
  const { data: centers } = useApi(getCenters, [], { enabled: isAdmin, fallbackError: "" });
  const { data: teachers } = useApi(getTeachers, [], { enabled: canManageGroups, fallbackError: "" });

  // مرجع ثابت ما لم تتغيّر البيانات، وإلا أُعيد حساب كل useMemo يعتمد عليها في كل رندر.
  const groups = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const activeCount = groups.filter((g) => g.isActive).length;
  const totalStudents = groups.reduce((sum, g) => sum + (g.studentCount || 0), 0);

  const filtered = useMemo(() => {
    const q = search.trim();
    return groups.filter(
      (g) =>
        (!q || g.halaqaName.includes(q) || String(g.teacherName ?? "").includes(q) || String(g.centerName ?? "").includes(q)) &&
        (filter === "all" || (filter === "active" ? g.isActive : !g.isActive)),
    );
  }, [groups, search, filter]);

  const centerOptions = useMemo(
    () =>
      (centers ?? [])
        .filter((c) => c.isActive || Number(c.centerId) === Number(form.centerId))
        .map((c) => ({ value: String(c.centerId), label: c.centerName })),
    [centers, form.centerId],
  );

  // المعلمون المتاحون مقيّدون بمركز الحلقة.
  const teacherOptions = useMemo(
    () =>
      (teachers ?? [])
        .filter(
          (t) =>
            (!form.centerId || Number(t.centerId) === Number(form.centerId)) &&
            (t.isActive || Number(t.teacherId) === Number(form.teacherId)),
        )
        .map((t) => ({
          value: String(t.teacherId),
          label: [t.firstName, t.lastName].filter(Boolean).join(" "),
          description: t.email,
        })),
    [teachers, form.centerId, form.teacherId],
  );

  useEffect(() => {
    if (!editing) return;
    setForm({
      halaqaName: editing.halaqaName ?? "",
      description: editing.description ?? "",
      centerId: String(editing.centerId ?? (isAdmin ? "" : user?.centerId ?? "")),
      teacherId: editing.teacherId ? String(editing.teacherId) : "",
      days: editing.days ?? centerDefaultDays ?? "0,1,2,3,4",
      isActive: editing.isActive ?? true,
    });
    setDialogError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, isAdmin, user?.centerId]);

  // إن وصلت إعدادات المركز بعد فتح نموذج حلقة جديدة: نضبط أيامها فقط.
  useEffect(() => {
    if (editing && !editing.halaqaId && centerDefaultDays) {
      setForm((cur) => ({ ...cur, days: centerDefaultDays }));
    }
  }, [editing, centerDefaultDays]);

  const set = (name) => (value) =>
    setForm((cur) => ({ ...cur, [name]: value, ...(name === "centerId" ? { teacherId: "" } : {}) }));

  const isNew = editing && !editing.halaqaId;

  async function submit() {
    if (!form.halaqaName.trim()) return setDialogError("اسم الحلقة مطلوب.");
    if (isAdmin && !form.centerId) return setDialogError("اختر المركز.");
    if (parseDays(form.days).length === 0) return setDialogError("اختر يوم انعقاد واحداً على الأقل.");
    setDialogBusy(true);
    setDialogError("");
    try {
      const payload = {
        centerId: Number(form.centerId) || null,
        teacherId: Number(form.teacherId) || null,
        halaqaName: form.halaqaName.trim(),
        description: form.description.trim() || null,
        days: form.days,
        isActive: form.isActive,
      };
      if (isNew) {
        const created = await addGroup(payload);
        setData((cur) => [created, ...(cur ?? [])]);
        toast.success("تمت إضافة الحلقة.");
      } else {
        const updated = await updateGroup(editing.halaqaId, payload);
        setData((cur) => (cur ?? []).map((g) => (g.halaqaId === editing.halaqaId ? updated : g)));
        toast.success("تم تحديث الحلقة.");
      }
      setEditing(null);
    } catch (e) {
      setDialogError(apiErrorMessage(e));
    } finally {
      setDialogBusy(false);
    }
  }

  function confirmDelete(group) {
    Alert.alert("حذف الحلقة", `سيُحذف «${group.halaqaName}». لا يمكن التراجع.`, [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف",
        style: "destructive",
        onPress: async () => {
          toast.error("");
          try {
            await deleteGroup(group.halaqaId);
            setData((cur) => (cur ?? []).filter((g) => g.halaqaId !== group.halaqaId));
            toast.success("تم حذف الحلقة.");
          } catch (e) {
            toast.error(apiErrorMessage(e));
          }
        },
      },
    ]);
  }

  return (
    <Screen
      title="الحلقات"
      subtitle={canManageGroups ? "حلقات مركزك ومعلموها" : "حلقاتك وطلابها"}
      onRefresh={reload}
      right={canManageGroups ? <Button title="حلقة" icon="plus" size="sm" onPress={() => setEditing({})} /> : null}
    >
      <CardRow itemWidth={245}>
        <StatCard compact label="الحلقات" value={groups.length} note={`${activeCount} نشطة`} icon="groups" tone="green" />
        <StatCard compact label="إجمالي الطلاب" value={totalStudents} icon="student" tone="sky" />
      </CardRow>

      <SearchBar value={search} onChangeText={setSearch} placeholder="ابحث باسم الحلقة أو المعلم" />
      <Chips options={FILTERS} value={filter} onChange={setFilter} columns={3} size="sm" />


      {loading ? (
        <LoadingView />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState icon="groups" title="لا توجد حلقات" message={canManageGroups ? "أضف حلقة لتظهر هنا." : "لم تُسنَد إليك حلقة بعد."} />
      ) : (
        filtered.map((group) => (
          <Card key={group.halaqaId} style={!group.isActive && { opacity: 0.72 }}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1, gap: 3 }}>
                <AppText variant="heading" numberOfLines={1}>
                  {group.halaqaName}
                </AppText>
                <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                  {group.teacherName || "بلا معلم"}
                  {isAdmin && group.centerName ? ` · ${group.centerName}` : ""}
                </AppText>
              </View>
              <Badge label={group.isActive ? "نشطة" : "موقوفة"} tone={group.isActive ? "green" : "slate"} />
            </View>

            {group.description ? (
              <AppText variant="caption" color={colors.textMuted} numberOfLines={2}>
                {group.description}
              </AppText>
            ) : null}

            <View style={styles.countRow}>
              <Icon name="student" size={14} color={colors.primaryText} />
              <AppText variant="caption" color={colors.textMuted}>
                {group.studentCount} طالب
              </AppText>
            </View>

            <View style={styles.actions}>
              <Button
                title="الطلاب"
                icon="student"
                tone="soft"
                size="sm"
                style={styles.actionBtn}
                onPress={() => router.push(`/groups/${group.halaqaId}`)}
              />
              {canManageGroups ? (
                <>
                  <Button title="تعديل" icon="edit" tone="ghost" size="sm" style={styles.actionBtn} onPress={() => setEditing(group)} />
                  <Button title="حذف" icon="trash" tone="ghost" size="sm" style={styles.actionBtn} onPress={() => confirmDelete(group)} />
                </>
              ) : null}
            </View>
          </Card>
        ))
      )}

      <Dialog
        visible={Boolean(editing)}
        title={isNew ? "إضافة حلقة" : "تعديل الحلقة"}
        error={dialogError}
        busy={dialogBusy}
        onClose={() => setEditing(null)}
        onSubmit={submit}
        submitLabel={isNew ? "إضافة" : "حفظ"}
        submitIcon={isNew ? "plus" : "check"}
      >
        <TextField label="اسم الحلقة" value={form.halaqaName} onChangeText={set("halaqaName")} maxLength={100} />
        {isAdmin ? (
          <SelectField
            label="المركز"
            value={form.centerId}
            options={centerOptions}
            onChange={set("centerId")}
            searchable
            placeholder={centerOptions.length ? "اختر المركز" : "لا توجد مراكز"}
          />
        ) : null}
        <SelectField
          label="المعلم (اختياري)"
          value={form.teacherId}
          options={teacherOptions}
          onChange={set("teacherId")}
          searchable
          disabled={isAdmin && !form.centerId}
          placeholder={
            isAdmin && !form.centerId ? "اختر المركز أولاً" : teacherOptions.length ? "اختر المعلم" : "لا يوجد معلمون"
          }
        />
        <DaysPicker value={form.days} onChange={set("days")} />
        <TextField label="الوصف (اختياري)" value={form.description} onChangeText={set("description")} maxLength={250} multiline />
        <SwitchRow label="الحلقة نشطة" value={form.isActive} onValueChange={set("isActive")} />
      </Dialog>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  countRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: spacing.md,
    alignSelf: "flex-start",
    backgroundColor: colors.emerald50,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg },
  actionBtn: { flex: 1, paddingHorizontal: 8 },
}));
