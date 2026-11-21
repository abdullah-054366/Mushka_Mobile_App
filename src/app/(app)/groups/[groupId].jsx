import { useMemo, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import {
  assignStudents,
  getAvailableStudents,
  getGroupById,
  getGroupStudents,
  removeStudentFromGroup,
} from "@/api/groups";
import AppText from "@/components/AppText";
import Avatar from "@/components/Avatar";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Dialog from "@/components/Dialog";
import Icon from "@/components/Icon";
import Notice from "@/components/Notice";
import Screen from "@/components/Screen";
import SearchBar from "@/components/SearchBar";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { formatDate } from "@/lib/format";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const fullName = (s) => [s.firstName, s.lastName].filter(Boolean).join(" ") || `طالب ${s.studentId}`;

export default function GroupStudentsScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { groupId } = useLocalSearchParams();
  const toast = useToast();
  const [busyId, setBusyId] = useState(null);

  const [addOpen, setAddOpen] = useState(false);
  const [available, setAvailable] = useState(null);
  const [picked, setPicked] = useState([]);
  const [search, setSearch] = useState("");
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const { data, error: loadError, loading, reload, setData } = useApi(
    async () => {
      const [group, students] = await Promise.all([getGroupById(groupId), getGroupStudents(groupId)]);
      return { group, students: Array.isArray(students) ? students : [] };
    },
    [groupId],
    { fallbackError: "تعذّر تحميل الحلقة." },
  );

  const filteredAvailable = useMemo(() => {
    const q = search.trim();
    return (available ?? []).filter((s) => !q || fullName(s).includes(q) || String(s.email ?? "").includes(q));
  }, [available, search]);

  async function openAdd() {
    setAddOpen(true);
    setAvailable(null);
    setPicked([]);
    setSearch("");
    setDialogError("");
    try {
      const list = await getAvailableStudents(groupId);
      setAvailable(Array.isArray(list) ? list : []);
    } catch (e) {
      setAvailable([]);
      setDialogError(apiErrorMessage(e, "تعذّر تحميل الطلاب المتاحين."));
    }
  }

  function togglePick(studentId) {
    setPicked((cur) => (cur.includes(studentId) ? cur.filter((id) => id !== studentId) : [...cur, studentId]));
  }

  async function submitAdd() {
    if (!picked.length) return setDialogError("اختر طالباً واحداً على الأقل.");
    setDialogBusy(true);
    setDialogError("");
    try {
      const students = await assignStudents(groupId, picked);
      setData((cur) => ({ ...cur, students: Array.isArray(students) ? students : cur.students }));
      setAddOpen(false);
      toast.success(`تمت إضافة ${picked.length} طالباً إلى الحلقة.`);
    } catch (e) {
      setDialogError(apiErrorMessage(e));
    } finally {
      setDialogBusy(false);
    }
  }

  function confirmRemove(student) {
    Alert.alert("إخراج من الحلقة", `سيخرج «${student.firstName} ${student.lastName ?? ""}» من هذه الحلقة.`, [
      { text: "إلغاء", style: "cancel" },
      {
        text: "إخراج",
        style: "destructive",
        onPress: async () => {
          setBusyId(student.studentId);
          toast.error("");
          toast.success("");
          try {
            await removeStudentFromGroup(groupId, student.studentId);
            setData((cur) => ({ ...cur, students: cur.students.filter((s) => s.studentId !== student.studentId) }));
            toast.success("تم إخراج الطالب من الحلقة. يمكن إسناده لحلقة أخرى الآن.");
          } catch (e) {
            toast.error(apiErrorMessage(e));
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  }

  if (loading) return <LoadingView label="جارٍ تحميل الحلقة…" />;
  if (loadError || !data) return <ErrorState message={loadError || "لم يتم العثور على الحلقة."} onRetry={reload} />;

  const { group, students } = data;

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "طلاب الحلقة" }} />
      <Screen
        edges={[]}
        onRefresh={reload}
        hero={
          <Card>
            <View style={styles.headRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="title" numberOfLines={2}>
                  {group.halaqaName}
                </AppText>
                <AppText variant="body" color={colors.slate500} style={{ marginTop: 6 }}>
                  {group.teacherName ? `المعلم: ${group.teacherName}` : "بلا معلم"}
                  {group.centerName ? ` · ${group.centerName}` : ""}
                </AppText>
              </View>
              <Badge label={group.isActive ? "نشطة" : "موقوفة"} tone={group.isActive ? "green" : "slate"} />
            </View>
            <AppText variant="caption" color={colors.slate400} style={{ marginTop: spacing.md }}>
              {students.length} طالب في الحلقة
            </AppText>
          </Card>
        }
      >
        <Button
          title="إضافة طلاب إلى الحلقة"
          icon="personAdd"
          onPress={openAdd}
          disabled={!group.isActive}
        />
        {!group.isActive ? <Notice tone="warning">الحلقة موقوفة، فعّلها أولاً لإضافة طلاب.</Notice> : null}


        {students.length === 0 ? (
          <EmptyState
            icon="student"
            title="لا يوجد طلاب"
            message="لم يُسند أي طالب لهذه الحلقة بعد."
          />
        ) : (
          <Card padded={false}>
            {students.map((student, index) => (
              <View
                key={student.studentId}
                style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}
              >
                <Avatar name={student.firstName} size={38} />
                <View style={{ flex: 1 }}>
                  <AppText variant="bodyBold" numberOfLines={1}>
                    {student.firstName} {student.lastName ?? ""}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                    {student.email}
                  </AppText>
                  <AppText variant="micro" color={colors.textFaint}>
                    انضم للحلقة {formatDate(student.startDate)}
                  </AppText>
                </View>
                <Button
                  title="إخراج"
                  icon="close"
                  tone="ghost"
                  size="sm"
                  loading={busyId === student.studentId}
                  onPress={() => confirmRemove(student)}
                />
              </View>
            ))}
          </Card>
        )}
      </Screen>

      <Dialog
        visible={addOpen}
        title="إضافة طلاب"
        hint="يظهر هنا طلاب المركز غير المسجلين في أي حلقة."
        error={dialogError}
        busy={dialogBusy}
        onClose={() => setAddOpen(false)}
        onSubmit={submitAdd}
        submitLabel={picked.length ? `إضافة ${picked.length}` : "إضافة"}
        submitIcon="personAdd"
        submitDisabled={!picked.length}
      >
        {available === null ? (
          <LoadingView label="جارٍ تحميل الطلاب المتاحين…" style={{ paddingVertical: 20 }} />
        ) : available.length === 0 ? (
          <EmptyState
            icon="student"
            message="كل طلاب المركز مسندون إلى حلقات. أخرج الطالب من حلقته الحالية أولاً."
            style={{ paddingVertical: 20 }}
          />
        ) : (
          <>
            <SearchBar value={search} onChangeText={setSearch} placeholder="ابحث باسم الطالب" />
            {filteredAvailable.map((student) => {
              const selected = picked.includes(student.studentId);
              return (
                <Pressable
                  key={student.studentId}
                  onPress={() => togglePick(student.studentId)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={fullName(student)}
                  style={[styles.pick, selected && styles.pickActive]}
                >
                  <View style={[styles.box, selected && styles.boxActive]}>
                    {selected ? <Icon name="check" size={13} color={colors.onPrimary} /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyBold" numberOfLines={1}>
                      {fullName(student)}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                      {student.email}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </>
        )}
      </Dialog>
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  headRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md },
  pick: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pickActive: { borderColor: colors.primary, backgroundColor: colors.emerald50 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  boxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
}));
