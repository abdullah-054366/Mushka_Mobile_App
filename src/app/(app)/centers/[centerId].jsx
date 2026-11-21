import { View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { getCenterOverview } from "@/api/centers";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Card from "@/components/Card";
import Notice from "@/components/Notice";
import ProgressBar from "@/components/ProgressBar";
import Screen from "@/components/Screen";
import CardRow from "@/components/CardRow";
import StatCard from "@/components/StatCard";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { formatDate } from "@/lib/format";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius, spacing } from "@/theme";

// عدد الأيام منذ آخر نشاط (بتوقيت الرياض)، مطابق لدالة daysSince في الويب.
function daysSince(dateString) {
  if (!dateString) return null;
  const riyadhToday = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
  const diff = (Date.parse(riyadhToday) - Date.parse(String(dateString).slice(0, 10))) / 86400000;
  return Math.max(0, Math.round(diff));
}

export default function CenterDetailsScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { centerId } = useLocalSearchParams();
  const { data, error, loading, reload } = useApi(() => getCenterOverview(centerId), [centerId], {
    fallbackError: "تعذّر تحميل بيانات المركز.",
  });

  if (loading) return <LoadingView label="جارٍ تحميل المركز…" />;
  if (error || !data) return <ErrorState message={error || "لم يتم العثور على المركز."} onRetry={reload} />;

  const center = data.center ?? {};
  const idleDays = daysSince(data.lastActivityDate);
  const idle = center.isActive && (idleDays === null || idleDays >= 14);
  const rate = data.monthAttendanceRecords
    ? Math.round((data.monthAttendedRecords / data.monthAttendanceRecords) * 100)
    : null;

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "تفاصيل المركز" }} />
      <Screen
        edges={[]}
        onRefresh={reload}
        hero={
          <>
            <Card>
              <View style={styles.headRow}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={styles.titleRow}>
                    <AppText variant="title" numberOfLines={2} style={{ flexShrink: 1 }}>
                      {center.centerName}
                    </AppText>
                    <Badge label={center.isActive ? "نشط" : "موقوف"} tone={center.isActive ? "green" : "slate"} />
                  </View>
                  <AppText variant="body" color={colors.slate500} style={{ marginTop: 8 }}>
                    سُجّل في {formatDate(center.createdAt)}
                  </AppText>
                </View>
              </View>
              <View style={styles.codeBlock}>
                <AppText variant="caption" color={colors.slate400}>
                  كود الانضمام
                </AppText>
                <AppText selectable style={[styles.code, !center.codeEnabled && styles.codeOff]}>
                  {center.centerCode}
                </AppText>
                <AppText variant="caption" color={colors.slate400}>
                  {center.codeEnabled ? "الكود يعمل" : "الكود معطّل"}
                </AppText>
              </View>
            </Card>

            {idle ? (
              <Notice tone="warning">
                {idleDays === null
                  ? "هذا المركز لم يسجّل أي حضور أو حفظ حتى الآن."
                  : `لا نشاط في هذا المركز منذ ${idleDays} يوماً.`}
              </Notice>
            ) : null}
          </>
        }
      >
        <CardRow itemWidth={245}>
          <StatCard compact label="الطلاب النشطون" value={data.activeStudents} note={`من ${data.totalStudents}`} icon="student" tone="green" />
          <StatCard compact label="المعلمون" value={data.activeTeachers} icon="person" tone="violet" />
          <StatCard compact label="الحلقات" value={data.activeHalaqat} icon="groups" tone="amber" />
          <StatCard compact label="جلسات الحفظ" value={data.monthMemorizationRecords} note="هذا الشهر" icon="book" tone="gold" />
        </CardRow>

        <Card title="الحضور هذا الشهر" icon="attendance">
          {rate === null ? (
            <AppText variant="body" color={colors.textMuted}>
              لا توجد سجلات حضور هذا الشهر.
            </AppText>
          ) : (
            <View style={{ gap: 8 }}>
              <View style={styles.rateRow}>
                <AppText variant="caption" color={colors.textMuted} style={{ flex: 1 }}>
                  {data.monthAttendedRecords} حضور من {data.monthAttendanceRecords} تسجيل
                </AppText>
                <AppText variant="heading" color={colors.primaryText}>
                  {rate}٪
                </AppText>
              </View>
              <ProgressBar value={rate} />
            </View>
          )}
          <AppText variant="micro" color={colors.textFaint} style={{ marginTop: spacing.md }}>
            آخر نشاط: {data.lastActivityDate ? formatDate(data.lastActivityDate) : "لم يبدأ بعد"}
          </AppText>
        </Card>

        <Card title="الحلقات" hint={`${data.halaqat?.length ?? 0} حلقة`} icon="groups">
          {!data.halaqat?.length ? (
            <EmptyState icon="groups" message="لا توجد حلقات في هذا المركز." style={{ paddingVertical: 16 }} />
          ) : (
            <View style={{ gap: spacing.sm }}>
              {data.halaqat.map((h) => (
                <View key={h.halaqaId} style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyBold" numberOfLines={1}>
                      {h.halaqaName}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                      {h.teacherName || "بلا معلم"} · {h.studentCount} طالب
                    </AppText>
                  </View>
                  <Badge label={h.isActive ? "نشطة" : "موقوفة"} tone={h.isActive ? "green" : "slate"} />
                </View>
              ))}
            </View>
          )}
        </Card>

        <Card title="مديرو المركز" hint={`${data.admins?.length ?? 0} مدير`} icon="shield">
          {!data.admins?.length ? (
            <EmptyState icon="shield" message="لا يوجد مدير لهذا المركز." style={{ paddingVertical: 16 }} />
          ) : (
            <View style={{ gap: spacing.sm }}>
              {data.admins.map((a) => (
                <View key={a.userId} style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyBold" numberOfLines={1}>
                      {a.fullName}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                      {a.email}
                    </AppText>
                  </View>
                  <Badge label={a.isActive ? "نشط" : "موقوف"} tone={a.isActive ? "green" : "slate"} />
                </View>
              ))}
            </View>
          )}
        </Card>
      </Screen>
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  headRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, flexWrap: "wrap" },
  codeBlock: { marginTop: spacing.lg, paddingTop: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, gap: 2 },
  code: { fontFamily: fonts.extrabold, fontSize: 18, letterSpacing: 4, color: colors.primaryText },
  codeOff: { color: colors.slate400, textDecorationLine: "line-through" },
  rateRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
}));
