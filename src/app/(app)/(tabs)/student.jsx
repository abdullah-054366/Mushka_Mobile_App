import { useMemo } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { getSurahMeta } from "quran-meta/hafs";
import { getAttendance } from "@/api/attendance";
import { getMemorizationRecords } from "@/api/memorization";
import { getMemorizationPlans } from "@/api/plans";
import { getStudentById } from "@/api/students";
import { useAuth } from "@/auth/AuthContext";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Card from "@/components/Card";
import Hero from "@/components/Hero";
import Icon from "@/components/Icon";
import Screen from "@/components/Screen";
import CardRow from "@/components/CardRow";
import StatCard from "@/components/StatCard";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { asList } from "@/lib/attendance";
import { formatDate } from "@/lib/format";
import { lineCalculator, plainSurahName } from "@/lib/quran";
import { gradeFromNotes, noteWithoutGrade } from "@/lib/quran";
import { formatAmount, mergeSessionRecords, normalizeRecord } from "@/lib/studentRecord";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius, spacing } from "@/theme";

const STATUS_CARDS = [
  { id: 1, label: "حضور", icon: "checkCircle", tone: "green" },
  { id: 2, label: "غياب", icon: "close", tone: "rose" },
  { id: 3, label: "تأخر", icon: "history", tone: "amber" },
  { id: 4, label: "استئذان", icon: "info", tone: "sky" },
];

// الجلسة التي تضم عدة سور تُعرض سجلاً واحداً: من أول سورة وآية إلى آخر سورة وآية.
function recordDetails(record) {
  const sameSurah = record.fromSurah === record.toSurah;
  let amount = "";
  try {
    const text = formatAmount(lineCalculator.linesBetween(record.fromSurah, record.fromAyah, record.toSurah, record.toAyah));
    amount = /^\d+$/.test(text) ? `${text} صفحة` : text;
  } catch {
    // نطاق غير صالح: لا نعرض المقدار.
  }
  return {
    title: sameSurah
      ? `سورة ${plainSurahName(record.fromSurah)}`
      : `من ${plainSurahName(record.fromSurah)} إلى ${plainSurahName(record.toSurah)}`,
    range: sameSurah ? `الآيات ${record.fromAyah}–${record.toAyah}` : `من الآية ${record.fromAyah} إلى الآية ${record.toAyah}`,
    amount,
    grade: gradeFromNotes(record.notes),
    note: noteWithoutGrade(record.notes),
    isMemorization: record.type === "memorization",
  };
}

export default function StudentHomeScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { user } = useAuth();
  const router = useRouter();
  const studentId = user?.studentId;

  const { data, error, loading, reload } = useApi(
    async () => {
      if (!studentId) throw new Error("no-student");
      const [student, attendance, records, plans] = await Promise.all([
        getStudentById(studentId),
        getAttendance(),
        getMemorizationRecords(),
        getMemorizationPlans().catch(() => []), // الخطط اختيارية: فشلها لا يمنع عرض الصفحة
      ]);
      return {
        student,
        attendance: asList(attendance),
        records: asList(records),
        plans: asList(plans).filter((p) => p.isActive),
      };
    },
    [studentId],
    { fallbackError: "تعذّر تحميل ملفك." },
  );

  const counts = useMemo(() => {
    const result = {};
    (data?.attendance ?? []).forEach((r) => {
      result[r.status] = (result[r.status] || 0) + 1;
    });
    return result;
  }, [data]);

  const lastAbsence = useMemo(
    () =>
      (data?.attendance ?? [])
        .filter((r) => r.status === 2)
        .sort((a, b) => String(b.attendanceDate).localeCompare(String(a.attendanceDate)))[0],
    [data],
  );

  // أحدث 6 سجلات بعد دمج سور الجلسة الواحدة في سجل واحد.
  const latest = useMemo(() => {
    if (!data) return [];
    return mergeSessionRecords(
      data.records.map(normalizeRecord).filter((r) => r.type),
      (surah) => getSurahMeta(surah).ayahCount,
    )
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [data]);

  if (!studentId) {
    return <ErrorState message="لا يوجد ملف طالب مرتبط بهذا الحساب." />;
  }
  if (loading) return <LoadingView label="جارٍ تحميل ملفك…" />;
  if (error || !data) return <ErrorState message={error || "لم يتم العثور على ملف الطالب."} onRetry={reload} />;

  const name = [data.student.firstName, data.student.lastName].filter(Boolean).join(" ");

  return (
    <Screen
      onRefresh={reload}
      hero={
        <Hero>
          <AppText style={styles.heroLabel}>ملفك التعليمي</AppText>
          <AppText style={styles.heroName}>أهلاً {name || "بك"} 🌟</AppText>
          <AppText style={styles.heroNote}>هنا تجد سجلات الحفظ والمراجعة والحضور المسجلة في النظام.</AppText>
        </Hero>
      }
    >
      <CardRow itemWidth={245}>
        {STATUS_CARDS.map((s) => (
          <StatCard key={s.id} compact label={s.label} value={counts[s.id] || 0} icon={s.icon} tone={s.tone} />
        ))}
      </CardRow>

      {data.plans.length > 0 ? (
        <Card title="خططي" hint="اضغط الخطة لعرض المطلوب اليوم" icon="plan">
          <View style={{ gap: spacing.sm }}>
            {data.plans.map((plan) => (
              <Pressable
                key={plan.memorizationPlanId}
                onPress={() => router.push(`/plans/${plan.memorizationPlanId}`)}
                accessibilityRole="button"
                accessibilityLabel={`عرض خطة ${plainSurahName(plan.fromSurah)}`}
                style={({ pressed }) => [styles.planRow, pressed && { backgroundColor: colors.emerald50 }]}
              >
                <View style={{ flex: 1, gap: 3 }}>
                  <Badge label={plan.type === 1 ? "خطة مراجعة" : "خطة حفظ"} tone={plan.type === 1 ? "sky" : "green"} />
                  <AppText variant="bodyBold" numberOfLines={1}>
                    {plainSurahName(plan.fromSurah)} ← {plainSurahName(plan.toSurah)}
                  </AppText>
                </View>
                <Icon name="chevronForward" size={15} color={colors.textFaint} />
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}

      <Card title="سجل الحفظ والمراجعة" hint="أحدث الجلسات المسجلة" icon="book">
        {latest.length === 0 ? (
          <EmptyState icon="book" message="لا توجد سجلات حفظ أو مراجعة حتى الآن." style={{ paddingVertical: 20 }} />
        ) : (
          <View style={{ gap: spacing.md }}>
            {latest.map((record, index) => {
              const d = recordDetails(record);
              return (
                <View key={`${record.id ?? "r"}-${index}`} style={styles.record}>
                  <View style={[styles.recordBar, !d.isMemorization && { backgroundColor: colors.info }]} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={styles.recordTop}>
                      <Badge label={d.isMemorization ? "حفظ جديد" : "مراجعة"} tone={d.isMemorization ? "green" : "sky"} />
                      <AppText variant="micro" color={colors.textFaint}>
                        {formatDate(record.date)}
                      </AppText>
                    </View>
                    <AppText variant="bodyBold">{d.title}</AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {d.range}
                      {d.amount ? ` · ${d.amount}` : ""}
                      {d.grade ? ` · ${d.grade}` : ""}
                    </AppText>
                    {d.note ? (
                      <AppText variant="caption" color={colors.textMuted}>
                        {d.note}
                      </AppText>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      <Card title="ملخص الحضور" icon="attendance">
        <View style={{ gap: spacing.sm }}>
          {STATUS_CARDS.map((s) => (
            <View key={s.id} style={styles.summaryRow}>
              <AppText variant="body" color={colors.textMuted} style={{ flex: 1 }}>
                {s.label}
              </AppText>
              <AppText variant="heading">{counts[s.id] || 0}</AppText>
            </View>
          ))}
        </View>
        <View style={styles.lastAbsence}>
          <Icon name="calendar" size={16} color={colors.textMuted} />
          <AppText variant="caption" color={colors.textMuted} style={{ flex: 1 }}>
            آخر غياب: {lastAbsence ? formatDate(lastAbsence.attendanceDate) : "لا يوجد غياب مسجل"}
          </AppText>
        </View>
      </Card>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  heroLabel: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.emerald100 },
  heroName: { fontFamily: fonts.extrabold, fontSize: 24, lineHeight: 38, color: colors.onPrimary, marginTop: 6 },
  heroNote: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: "rgba(236,253,245,0.8)", marginTop: 6 },
  planRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  record: { flexDirection: "row", gap: spacing.md },
  recordBar: { width: 3, borderRadius: 3, backgroundColor: colors.primary },
  recordTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  lastAbsence: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: spacing.md },
}));
