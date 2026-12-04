import { useMemo, useState } from "react";
import { View } from "react-native";
import { getSurahMeta } from "quran-meta/hafs";
import { getAttendance } from "@/api/attendance";
import { getMemorizationRecords } from "@/api/memorization";
import { getStudentById } from "@/api/students";
import { studyDaysOf } from "@/api/studentRecord";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import MonthPicker from "@/components/MonthPicker";
import Hero from "@/components/Hero";
import Screen from "@/components/Screen";
import StatTile, { StatTileRow } from "@/components/StatTile";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { useToast } from "@/lib/toast";
import { asList, STATUS_BY_ID, STATUS_TONE } from "@/lib/attendance";
import { todayISO } from "@/lib/format";
import { currentMonthKey, monthRange } from "@/lib/month";
import { lineCalculator, plainSurahName } from "@/lib/quran";
import { aggregateRecords } from "@/lib/quranLines";
import { shareXlsx } from "@/lib/share";
import {
  buildMonthRows,
  countAttendedDays,
  formatAmount,
  mergeSessionRecords,
  normalizeRecord,
  toDateKey,
  WEEKDAY_NAMES,
} from "@/lib/studentRecord";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const amountText = (lines) => {
  if (!(lines > 0)) return "0";
  const text = formatAmount(lines);
  return /^\d+$/.test(text) ? `${text} صفحة` : text;
};

const rangeText = (entry) =>
  entry.fromSurah === entry.toSurah
    ? `${plainSurahName(entry.fromSurah)} ${entry.fromAyah}–${entry.toAyah}`
    : `${plainSurahName(entry.fromSurah)} ${entry.fromAyah} ← ${plainSurahName(entry.toSurah)} ${entry.toAyah}`;

// سجل الطالب الشهري: الحضور + جلسات الحفظ والمراجعة في صفوف أيام.
export default function StudentRecord({ studentId, title = "سجل الطالب", edges = [] }) {
  const colors = useColors();
  const styles = useStyles();
  const thisMonth = currentMonthKey(todayISO());
  const [month, setMonth] = useState(thisMonth);
  const [exporting, setExporting] = useState(false);
  const toast = useToast();
  const { from, to } = monthRange(month);

  const { data, error, loading, reload } = useApi(
    async () => {
      const [student, attendance, records] = await Promise.all([
        getStudentById(studentId),
        getAttendance({ from, to }),
        getMemorizationRecords({ studentId, from, to }),
      ]);
      // أيام الشهر المعروضة هي أيام انعقاد حلقة الطالب نفسها.
      return { student, attendance: asList(attendance), records: asList(records), studyDays: studyDaysOf(student) };
    },
    [studentId, month],
    { fallbackError: "تعذّر تحميل سجل الطالب." },
  );

  const view = useMemo(() => {
    if (!data) return null;
    const merged = mergeSessionRecords(
      data.records.map(normalizeRecord).filter((r) => r.type && r.studentId === Number(studentId)),
      (surah) => getSurahMeta(surah).ayahCount,
    );
    const attendance = data.attendance.filter((a) => Number(a.studentId) === Number(studentId));
    const rows = buildMonthRows({
      monthKey: month,
      studyDays: data.studyDays,
      attendance,
      records: merged,
      calculator: lineCalculator,
    });
    const stats = aggregateRecords(
      merged.map((r) => ({ ...r, date: toDateKey(r.date) })),
      lineCalculator,
      { from, to },
    );
    return { rows, stats, attendedDays: countAttendedDays(rows) };
  }, [data, month, studentId, from, to]);

  async function exportMonth() {
    if (!view || !data) return;
    toast.error("");
    setExporting(true);
    try {
      const name = [data.student.firstName, data.student.lastName].filter(Boolean).join(" ") || "طالب";
      const sheet = [
        [
          { v: "اليوم", b: true },
          { v: "التاريخ", b: true },
          { v: "الحضور", b: true },
          { v: "النوع", b: true },
          { v: "من", b: true },
          { v: "إلى", b: true },
          { v: "الآيات", b: true },
          { v: "المقدار", b: true },
          { v: "الصفحات", b: true },
        ],
      ];
      for (const row of view.rows) {
        const status = STATUS_BY_ID[Number(row.status)]?.label ?? (row.isStudyDay ? "—" : "إجازة");
        if (row.entries.length === 0) {
          sheet.push([WEEKDAY_NAMES[row.weekday], row.date, status, "", "", "", "", "", ""]);
          continue;
        }
        for (const e of row.entries) {
          sheet.push([
            WEEKDAY_NAMES[row.weekday],
            row.date,
            status,
            e.type === "memorization" ? "حفظ" : "مراجعة",
            `${plainSurahName(e.fromSurah)} ${e.fromAyah}`,
            `${plainSurahName(e.toSurah)} ${e.toAyah}`,
            e.ayahCount ?? "",
            e.lines ? formatAmount(e.lines) : "",
            e.pages ?? "",
          ]);
        }
      }
      sheet.push([]);
      sheet.push([{ v: "أيام الحضور", b: true }, view.attendedDays]);
      sheet.push([{ v: "إجمالي الحفظ", b: true }, formatAmount(view.stats.memorization.totalLines), view.stats.memorization.decimalPages]);
      sheet.push([{ v: "إجمالي المراجعة", b: true }, formatAmount(view.stats.review.totalLines), view.stats.review.decimalPages]);

      await shareXlsx({
        fileName: `سجل ${name} ${month}`,
        sheetName: "سجل الطالب",
        rows: sheet,
        colWidths: [12, 12, 14, 10, 22, 22, 12, 18, 14],
      });
    } catch (e) {
      toast.error(e?.message || "تعذّر تصدير الملف.");
    } finally {
      setExporting(false);
    }
  }

  if (loading) return <LoadingView label="جارٍ تحميل السجل…" />;
  if (error || !data || !view) return <ErrorState message={error || "تعذّر تحميل السجل."} onRetry={reload} />;

  const name = [data.student.firstName, data.student.lastName].filter(Boolean).join(" ") || "الطالب";
  const activeRows = view.rows.filter((r) => r.entries.length > 0 || r.status !== null);

  return (
    <Screen
      edges={edges}
      onRefresh={reload}
      hero={
        <Hero contentStyle={{ padding: spacing.lg, gap: spacing.md }}>
          <View>
            <AppText variant="micro" color={colors.emerald100}>
              {title}
            </AppText>
            <AppText variant="heading" color={colors.onPrimary} numberOfLines={1}>
              {name}
            </AppText>
          </View>

          <StatTileRow>
            <StatTile label="أيام الحضور" value={view.attendedDays} />
            <StatTile label="الحفظ" value={amountText(view.stats.memorization.totalLines)} />
            <StatTile label="المراجعة" value={amountText(view.stats.review.totalLines)} />
          </StatTileRow>
        </Hero>
      }
    >
      <MonthPicker value={month} onChange={setMonth} maxMonth={thisMonth} />

      <Button title="تصدير الشهر إلى Excel" icon="download" tone="soft" loading={exporting} onPress={exportMonth} />

      {activeRows.length === 0 ? (
        <EmptyState icon="calendar" title="لا توجد سجلات" message="لم يُسجَّل حضور أو حفظ في هذا الشهر." />
      ) : (
        activeRows.map((row) => {
          const status = STATUS_BY_ID[Number(row.status)];
          return (
            <Card key={row.date} padded={false} style={styles.dayCard}>
              <View style={styles.dayHead}>
                <View style={styles.dayNum}>
                  <AppText variant="captionBold" color={colors.primaryText}>
                    {Number(row.date.slice(8, 10))}
                  </AppText>
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="bodyBold">{WEEKDAY_NAMES[row.weekday]}</AppText>
                  {!row.isStudyDay ? (
                    <AppText variant="micro" color={colors.textFaint}>
                      يوم إجازة
                    </AppText>
                  ) : null}
                </View>
                {status ? <Badge label={status.label} tone={STATUS_TONE[Number(row.status)]} /> : null}
              </View>

              {row.entries.length > 0 ? (
                <View style={styles.entries}>
                  {row.entries.map((entry, i) => (
                    <View key={`${row.date}-${i}`} style={styles.entry}>
                      <View
                        style={[styles.entryBar, entry.type !== "memorization" && { backgroundColor: colors.info }]}
                      />
                      <View style={{ flex: 1 }}>
                        <View style={styles.entryTop}>
                          <Badge
                            label={entry.type === "memorization" ? "حفظ" : "مراجعة"}
                            tone={entry.type === "memorization" ? "green" : "sky"}
                          />
                          {entry.lines ? (
                            <AppText variant="micro" color={colors.textMuted}>
                              {amountText(entry.lines)}
                              {entry.ayahCount ? ` · ${entry.ayahCount} آية` : ""}
                            </AppText>
                          ) : null}
                        </View>
                        <AppText variant="caption">{rangeText(entry)}</AppText>
                        {entry.error ? (
                          <AppText variant="micro" color={colors.danger}>
                            سجل غير صالح
                          </AppText>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  dayCard: { padding: spacing.md, gap: spacing.sm },
  dayHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  dayNum: {
    width: 34,
    height: 34,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  entries: { gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  entry: { flexDirection: "row", gap: spacing.sm },
  entryBar: { width: 3, borderRadius: 3, backgroundColor: colors.primary },
  entryTop: { flexDirection: "row", alignItems: "center", gap: 8 },
}));
