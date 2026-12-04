import { useMemo, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import {
  addCenter,
  deleteCenter,
  getCenterDeletionSummary,
  getCenters,
  purgeCenter,
  regenerateCenterCode,
  renameCenter,
  updateCenterCodeEnabled,
  updateCenterStatus,
} from "@/api/centers";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import Dialog from "@/components/Dialog";
import Icon from "@/components/Icon";
import Notice from "@/components/Notice";
import Screen from "@/components/Screen";
import SearchBar from "@/components/SearchBar";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import TextField from "@/components/TextField";
import { useApi } from "@/hooks/useApi";
import { useExport } from "@/hooks/useExport";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { arDigits, formatDate } from "@/lib/format";
import { generateCenterCode } from "@/lib/roles";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius, spacing } from "@/theme";

function CenterCard({ center, busy, onOpen, onRename, onCode, onToggle, onCodeToggle, onDelete }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Card style={!center.isActive && { opacity: 0.72 }}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`تفاصيل ${center.centerName}`}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1, gap: 4 }}>
            <AppText variant="heading" numberOfLines={1}>
              {center.centerName}
            </AppText>
            <AppText variant="micro" color={colors.textFaint}>
              أُنشئ {formatDate(center.createdAt)}
            </AppText>
          </View>
          <Badge label={center.isActive ? "نشط" : "موقوف"} tone={center.isActive ? "green" : "slate"} />
          <Icon name="chevronForward" size={15} color={colors.textFaint} />
        </View>
      </Pressable>

      {/* الكود قابل للتحديد: اضغط مطولاً لنسخه */}
      <View style={[styles.code, !center.codeEnabled && styles.codeOff]}>
        <Icon name="key" size={15} color={center.codeEnabled ? colors.primary : colors.textFaint} />
        <AppText selectable style={[styles.codeText, !center.codeEnabled && styles.codeTextOff]}>
          {center.centerCode}
        </AppText>
        <AppText variant="micro" color={colors.textMuted} style={{ flex: 1 }}>
          {center.codeEnabled ? "التسجيل الذاتي مفعّل" : "التسجيل الذاتي مغلق"}
        </AppText>
      </View>

      {/* إجراءات الكود تحت الكود مباشرة */}
      <View style={styles.actions}>
        <Button title="كود جديد" icon="refresh" tone="ghost" size="sm" disabled={busy} style={styles.actionBtn} onPress={onCode} />
        <Button
          title={center.codeEnabled ? "إغلاق التسجيل" : "فتح التسجيل"}
          icon={center.codeEnabled ? "block" : "checkCircle"}
          tone="ghost"
          size="sm"
          disabled={busy}
          style={styles.actionBtn}
          onPress={onCodeToggle}
        />
      </View>

      {/* إجراءات المركز */}
      <View style={[styles.actions, styles.centerActions]}>
        <Button title="تسمية" icon="edit" tone="soft" size="sm" style={styles.actionBtn} onPress={onRename} />
        <Button
          title={center.isActive ? "إيقاف" : "تفعيل"}
          icon={center.isActive ? "block" : "checkCircle"}
          tone="ghost"
          size="sm"
          disabled={busy}
          style={styles.actionBtn}
          onPress={onToggle}
        />
        <Button title="حذف" icon="trash" tone="ghost" size="sm" disabled={busy} style={styles.actionBtn} onPress={onDelete} />
      </View>
    </Card>
  );
}

export default function CentersScreen() {
  const colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);
  const toast = useToast();

  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteSummary, setDeleteSummary] = useState(null);
  // المحو الشامل مسار منفصل: لا يُفتح إلا باختيار صريح، وبعد إيقاف المركز.
  const [purge, setPurge] = useState(false);
  const [typedName, setTypedName] = useState("");
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const { data, error: loadError, loading, reload, setData } = useApi(getCenters, [], {
    fallbackError: "تعذّر تحميل المراكز.",
  });

  const { exporting, exportTable } = useExport();
  // مرجع ثابت ما لم تتغيّر البيانات، وإلا أُعيد حساب كل useMemo يعتمد عليها في كل رندر.
  const centers = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const activeCount = centers.filter((c) => c.isActive).length;

  const filtered = useMemo(() => {
    const q = search.trim();
    return centers.filter(
      (c) =>
        (!q || c.centerName.includes(q) || String(c.centerCode).includes(q.toUpperCase())) &&
        (filter === "all" || (filter === "active" ? c.isActive : !c.isActive)),
    );
  }, [centers, search, filter]);

  const replace = (updated) =>
    setData((cur) => (cur ?? []).map((c) => (c.centerId === updated.centerId ? updated : c)));

  async function run(center, action, successMessage) {
    setBusyId(center.centerId);
    toast.error("");
    toast.success("");
    try {
      const updated = await action();
      if (updated) replace(updated);
      if (successMessage) toast.success(successMessage);
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  async function submitAdd() {
    const name = newName.trim();
    if (!name) return setDialogError("اسم المركز مطلوب.");
    setDialogBusy(true);
    setDialogError("");
    try {
      const created = await addCenter({
        centerName: name,
        centerCode: (newCode.trim() || generateCenterCode()).toUpperCase(),
      });
      setData((cur) => [created, ...(cur ?? [])]);
      setAddOpen(false);
      setNewName("");
      setNewCode("");
      toast.success("تمت إضافة المركز.");
    } catch (e) {
      setDialogError(apiErrorMessage(e));
    } finally {
      setDialogBusy(false);
    }
  }

  async function submitRename() {
    const name = renameValue.trim();
    if (!name) return setDialogError("اسم المركز مطلوب.");
    setDialogBusy(true);
    setDialogError("");
    try {
      replace(await renameCenter(renameTarget.centerId, name));
      setRenameTarget(null);
      toast.success("تم تعديل الاسم.");
    } catch (e) {
      setDialogError(apiErrorMessage(e));
    } finally {
      setDialogBusy(false);
    }
  }

  function closeDelete() {
    setDeleteTarget(null);
    setPurge(false);
    setTypedName("");
  }

  async function openDelete(center) {
    setDeleteTarget(center);
    setDeleteSummary(null);
    setDialogError("");
    setPurge(false);
    setTypedName("");
    try {
      setDeleteSummary(await getCenterDeletionSummary(center.centerId));
    } catch (e) {
      setDialogError(apiErrorMessage(e, "تعذّر جلب ملخص الحذف."));
    }
  }

  async function confirmDelete() {
    if (purge && typedName.trim() !== deleteTarget.centerName) {
      return setDialogError("اكتب اسم المركز كما هو لتأكيد المحو.");
    }
    setDialogBusy(true);
    setDialogError("");
    try {
      if (purge) await purgeCenter(deleteTarget.centerId, deleteTarget.centerName);
      else await deleteCenter(deleteTarget.centerId);
      setData((cur) => (cur ?? []).filter((c) => c.centerId !== deleteTarget.centerId));
      closeDelete();
      toast.success(purge ? "تم محو المركز وكل بياناته." : "تم حذف المركز.");
    } catch (e) {
      setDialogError(apiErrorMessage(e));
    } finally {
      setDialogBusy(false);
    }
  }

  function confirmToggle(center) {
    const activating = !center.isActive;
    Alert.alert(
      activating ? "تفعيل المركز" : "إيقاف المركز",
      activating ? `سيعود ${center.centerName} للعمل.` : `سيتوقف ${center.centerName} عن العمل.`,
      [
        { text: "إلغاء", style: "cancel" },
        {
          text: activating ? "تفعيل" : "إيقاف",
          style: activating ? "default" : "destructive",
          onPress: () =>
            run(center, () => updateCenterStatus(center.centerId, activating), activating ? "تم تفعيل المركز." : "تم إيقاف المركز."),
        },
      ],
    );
  }

  function exportCenters() {
    exportTable({
      fileName: "المراكز",
      sheetName: "المراكز",
      headers: ["المركز", "رمز الانضمام", "التسجيل الذاتي", "الحالة", "تاريخ الإنشاء"],
      rows: filtered.map((c) => [
        c.centerName,
        c.centerCode,
        c.codeEnabled ? "مفعّل" : "مغلق",
        c.isActive ? "نشط" : "موقوف",
        String(c.createdAt).slice(0, 10),
      ]),
      colWidths: [26, 16, 14, 10, 14],
    });
  }

  return (
    <Screen
      title="المراكز"
      subtitle="إدارة المراكز وأكواد الانضمام"
      onRefresh={reload}
      right={<Button title="مركز" icon="plus" size="sm" onPress={() => setAddOpen(true)} />}
    >
      {/* الأعداد داخل أزرار التصفية نفسها بدل بطاقات إحصاء منفصلة */}
      <Chips
        options={[
          { value: "all", label: `الكل ${arDigits(centers.length)}` },
          { value: "active", label: `نشطة ${arDigits(activeCount)}` },
          { value: "suspended", label: `موقوفة ${arDigits(centers.length - activeCount)}` },
        ]}
        value={filter}
        onChange={setFilter}
        variant="segmented"
        size="sm"
      />

      <View style={styles.toolbar}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="ابحث باسم المركز أو كوده" style={{ flex: 1 }} />
        <Button
          title="Excel"
          icon="download"
          tone="soft"
          size="sm"
          loading={exporting}
          onPress={exportCenters}
          accessibilityLabel="تصدير المراكز إلى Excel"
          style={styles.exportBtn}
        />
      </View>


      {loading ? (
        <LoadingView />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState icon="center" title="لا توجد مراكز" message="أضف مركزاً ليظهر هنا." />
      ) : (
        filtered.map((center) => (
          <CenterCard
            key={center.centerId}
            center={center}
            busy={busyId === center.centerId}
            onOpen={() => router.push(`/centers/${center.centerId}`)}
            onRename={() => {
              setRenameTarget(center);
              setRenameValue(center.centerName);
              setDialogError("");
            }}
            onCode={() => run(center, () => regenerateCenterCode(center.centerId), "تم توليد كود جديد.")}
            onCodeToggle={() =>
              run(
                center,
                () => updateCenterCodeEnabled(center.centerId, !center.codeEnabled),
                center.codeEnabled ? "تم إغلاق التسجيل الذاتي." : "تم فتح التسجيل الذاتي.",
              )
            }
            onToggle={() => confirmToggle(center)}
            onDelete={() => openDelete(center)}
          />
        ))
      )}

      <Dialog
        visible={addOpen}
        title="إضافة مركز"
        hint="يُولَّد كود الانضمام تلقائياً إن تركته فارغاً."
        error={dialogError}
        busy={dialogBusy}
        onClose={() => setAddOpen(false)}
        onSubmit={submitAdd}
        submitLabel="إضافة"
        submitIcon="plus"
      >
        <TextField label="اسم المركز" value={newName} onChangeText={setNewName} maxLength={100} />
        <TextField
          label="كود الانضمام (اختياري)"
          value={newCode}
          onChangeText={setNewCode}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={10}
          hint="6 أحرف وأرقام. اتركه فارغاً ليُولَّد تلقائياً."
        />
      </Dialog>

      <Dialog
        visible={Boolean(renameTarget)}
        title="إعادة تسمية المركز"
        error={dialogError}
        busy={dialogBusy}
        onClose={() => setRenameTarget(null)}
        onSubmit={submitRename}
      >
        <TextField label="اسم المركز" value={renameValue} onChangeText={setRenameValue} maxLength={100} />
      </Dialog>

      <Dialog
        visible={Boolean(deleteTarget)}
        title={purge ? `محو ${deleteTarget?.centerName ?? ""}` : `حذف ${deleteTarget?.centerName ?? ""}`}
        hint="لا يمكن التراجع عن هذه العملية."
        error={dialogError}
        busy={dialogBusy}
        onClose={closeDelete}
        onSubmit={confirmDelete}
        submitLabel={purge ? "محو نهائي" : "حذف نهائي"}
        submitTone="danger"
        submitIcon="trash"
        submitDisabled={!deleteSummary || (purge ? typedName.trim() !== deleteTarget?.centerName : !deleteSummary.canDelete)}
      >
        {!deleteSummary ? (
          <LoadingView label="جارٍ حساب ما سيُحذف…" style={{ paddingVertical: 16 }} />
        ) : deleteSummary.canDelete ? (
          <AppText variant="body" color={colors.textMuted}>
            لا يرتبط بهذا المركز طلاب ولا حلقات ولا سجلات، فحذفه لا يُفقد شيئاً.
          </AppText>
        ) : (
          <View style={{ gap: spacing.sm }}>
            <AppText variant="body">{purge ? "سيُمحى مع المركز:" : "يرتبط بالمركز ما يمنع حذفه:"}</AppText>
            {[
              ["الطلاب", deleteSummary.students],
              ["المعلمون", deleteSummary.teachers],
              ["الحلقات", deleteSummary.halaqat],
              ["المستخدمون", deleteSummary.users],
              ["سجلات الحضور", deleteSummary.attendanceRecords],
              ["سجلات الحفظ", deleteSummary.memorizationRecords],
              ["الخطط", deleteSummary.plans],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <View key={label} style={styles.summaryRow}>
                  <AppText variant="body" color={colors.textMuted} style={{ flex: 1 }}>
                    {label}
                  </AppText>
                  <AppText variant="bodyBold">{value}</AppText>
                </View>
              ))}

            {purge ? (
              <View style={{ gap: spacing.sm }}>
                <Notice tone="error">
                  تختفي كل البيانات أعلاه نهائياً ولا تُسترجع إلا من نسخة احتياطية. والحسابات التي سجّلت في مركز آخر
                  تُفصل وتُعطَّل بدل حذفها، ويبقى أثر العملية في سجل التدقيق.
                </Notice>
                <TextField
                  label="اكتب اسم المركز للتأكيد"
                  value={typedName}
                  onChangeText={setTypedName}
                  placeholder={deleteTarget?.centerName}
                />
              </View>
            ) : deleteTarget?.isActive ? (
              <Notice tone="warning">
                أوقف المركز أولاً إن أردت محوه بكل بياناته. الإيقاف يكشف ما يتوقف قبل أن تختفي البيانات.
              </Notice>
            ) : (
              <Button
                title="أريد المحو النهائي"
                icon="trash"
                tone="danger"
                size="sm"
                onPress={() => setPurge(true)}
              />
            )}
          </View>
        )}
      </Dialog>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  cardTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.md },
  code: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.emerald50,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.borderAccent,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  codeOff: { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
  codeText: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 2, color: colors.primaryText },
  codeTextOff: { color: colors.textFaint, textDecorationLine: "line-through" },
  actions: { flexDirection: "row", gap: 6, marginTop: spacing.sm },
  centerActions: { marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  actionBtn: { flex: 1, paddingHorizontal: 8 },
  toolbar: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  exportBtn: { height: 44, paddingHorizontal: 14 },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
}));
