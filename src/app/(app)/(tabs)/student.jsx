import { useMemo, useState } from "react";
import { View } from "react-native";
import { getSurahMeta } from "quran-meta/hafs";
import { getAttendance } from "@/api/attendance";
import { getMemorizationRecords } from "@/api/memorization";
import { getStudentById } from "@/api/students";
import { useAuth } from "@/auth/AuthContext";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Card from "@/components/Card";
import Hero from "@/components/Hero";
import MonthPicker from "@/components/MonthPicker";
import Screen from "@/components/Screen";
import StatTile, { StatTileRow } from "@/components/StatTile";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { asList, STATUS_BY_ID, STATUS_TONE } from "@/lib/attendance";
import { formatDate, todayISO } from "@/lib/format";
import { currentMonthKey, formatDayDate, monthRange } from "@/lib/month";
import { gradeFromNotes, lineCalculator, noteWithoutGrade, plainSurahName } from "@/lib/quran";
import { formatAmount, mergeSessionRecords, normalizeRecord } from "@/lib/studentRecord";
import { makeStyles, useColors } from "@/lib/appearance";
import { spacing } from "@/theme";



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
  const studentId = user?.studentId;
  const thisMonth = currentMonthKey(todayISO());
  const [month, setMonth] = useState(thisMonth);
  const { from, to } = monthRange(month);

  const { data, error, loading, reload } = useApi(
    async () => {
      if (!studentId) throw new Error("no-student");
      const [student, records] = await Promise.all([
        getStudentById(studentId),
        getMemorizationRecords({ from, to }),
      ]);
      return {
        student,
        records: asList(records),
      };
    },
    [studentId, month],
    { fallbackError: "تعذّر تحميل ملفك." },
  );

  // سجل الحضور شهراً بشهر، مدمجاً هنا بدل شاشة مستقلّة.
  const { data: attendance } = useApi(
    async () =>
      asList(await getAttendance({ from, to })).sort((a, b) =>
        String(b.attendanceDate).localeCompare(String(a.attendanceDate)),
      ),
    [month],
    { fallbackError: "" },
  );

  const monthRecords = attendance ?? [];
  const count = (status) => monthRecords.filter((r) => Number(r.status) === status).length;

  // جلسات الشهر المختار، الأحدث أولاً، بعد دمج سور الجلسة الواحدة في سجل واحد.
  const latest = useMemo(() => {
    if (!data) return [];
    return mergeSessionRecords(
      data.records.map(normalizeRecord).filter((r) => r.type),
      (surah) => getSurahMeta(surah).ayahCount,
    ).sort((a, b) => b.date.localeCompare(a.date));
  }, [data]);

  if (!studentId) {
    return <ErrorState message="لا يوجد ملف طالب مرتبط بهذا الحساب." />;
  }
  if (loading) return <LoadingView label="جارٍ تحميل ملفك…" />;
  if (error || !data) return <ErrorState message={error || "لم يتم العثور على ملف الطالب."} onRetry={reload} />;

  return (
    <Screen
      onRefresh={reload}
      hero={
        <Hero>
          <View style={{ gap: spacing.sm }}>
            <StatTileRow>
              <StatTile label="حضور" value={count(1)} />
              <StatTile label="غياب" value={count(2)} accent={count(2) > 0} />
            </StatTileRow>
            <StatTileRow>
              <StatTile label="تأخّر" value={count(3)} />
              <StatTile label="استئذان" value={count(4)} />
            </StatTileRow>
          </View>
        </Hero>
      }
    >
      <MonthPicker value={month} onChange={setMonth} maxMonth={thisMonth} />

      <Card title="سجل الحفظ والمراجعة" hint="جلسات الشهر المختار" icon="book">
        {latest.length === 0 ? (
          <EmptyState icon="book" message="لا توجد جلسات في هذا الشهر." style={{ paddingVertical: 20 }} />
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

      <Card title="سجل الحضور" icon="attendance">
        <View style={{ gap: spacing.md }}>
          {monthRecords.length === 0 ? (
            <AppText variant="caption" color={colors.textMuted}>
              لم يُسجَّل حضور في هذا الشهر.
            </AppText>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {monthRecords.map((record, index) => {
                const { weekday, date } = formatDayDate(record.attendanceDate);
                const status = STATUS_BY_ID[Number(record.status)];
                return (
                  <View
                    key={record.attendanceId ?? `${record.attendanceDate}-${index}`}
                    style={styles.attendanceRow}
                  >
                    <View style={{ flex: 1 }}>
                      <AppText variant="bodyBold">{weekday}</AppText>
                      <AppText variant="caption" color={colors.textMuted}>
                        {date}
                        {record.notes ? ` · ${record.notes}` : ""}
                      </AppText>
                    </View>
                    <Badge label={status?.label ?? "—"} tone={STATUS_TONE[Number(record.status)] ?? "slate"} />
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </Card>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  attendanceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  record: { flexDirection: "row", gap: spacing.md },
  recordBar: { width: 3, borderRadius: 3, backgroundColor: colors.primary },
  recordTop: { flexDirection: "row", alignItems: "center", gap: 8 },
}));
