import { View } from "react-native";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Dialog from "@/components/Dialog";
import { useColors } from "@/lib/appearance";
import { formatISODate } from "@/components/DateField";
import { useAppCalendar } from "@/lib/appCalendar";
import { TYPE_LABEL } from "@/lib/memorization";
import { fmtNumber, getReading, gradeFromNotes, noteWithoutGrade, plainSurahName } from "@/lib/quran";
import { spacing } from "@/theme";

/** جلسات اليوم مجمّعة: جلسة واحدة قد تكون عدّة سجلات، سجل لكل سورة. */
function toSessions(records) {
  const groups = new Map();
  for (const record of records) {
    const key = record.sessionId ?? `single-${record.memorizationRecordId}`;
    const group = groups.get(key) ?? { key, type: Number(record.type), notes: record.notes, rows: [] };
    group.rows.push(record);
    groups.set(key, group);
  }
  return [...groups.values()].map((group) => {
    const sorted = [...group.rows].sort(
      (a, b) => Number(a.surahNumber) - Number(b.surahNumber) || Number(a.fromAyah) - Number(b.fromAyah),
    );
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    return {
      ...group,
      from: { surah: Number(first.surahNumber), ayah: Number(first.fromAyah) },
      to: { surah: Number(last.surahNumber), ayah: Number(last.toAyah) },
      reading: getReading(first.surahNumber, first.fromAyah, last.surahNumber, last.toAyah),
    };
  });
}

// ما سُجّل لطالب في يوم بعينه: يُفتح بالضغط على صورته في شريط المسجَّلين.
export default function StudentDayRecords({ student, records, date, onClose }) {
  useAppCalendar();
  const colors = useColors();
  const sessions = student ? toSessions(records.filter((r) => Number(r.studentId) === student.studentId)) : [];

  return (
    <Dialog
      visible={Boolean(student)}
      title={student?.name ?? ""}
      hint={date ? formatISODate(date) : undefined}
      onClose={onClose}
      onSubmit={onClose}
      submitLabel="إغلاق"
      submitIcon="check"
    >
      {sessions.length === 0 ? (
        <AppText variant="body" color={colors.textMuted}>
          لا توجد سجلات لهذا الطالب في هذا اليوم.
        </AppText>
      ) : (
        sessions.map((session) => {
          const grade = gradeFromNotes(session.notes);
          const note = noteWithoutGrade(session.notes);
          return (
            <View key={session.key} style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" }}>
                <Badge
                  label={TYPE_LABEL[session.type] === "حفظ" ? "حفظ جديد" : "مراجعة"}
                  tone={TYPE_LABEL[session.type] === "حفظ" ? "green" : "sky"}
                />
                {grade ? <Badge label={grade} tone="slate" /> : null}
              </View>
              <AppText variant="subheading">
                {plainSurahName(session.from.surah)} {session.from.ayah} — {plainSurahName(session.to.surah)} {session.to.ayah}
              </AppText>
              {session.reading ? (
                <AppText variant="caption" color={colors.textMuted}>
                  {fmtNumber(session.reading.decimalPages)} صفحة · {fmtNumber(session.reading.lines)} سطر
                </AppText>
              ) : null}
              {note ? (
                <AppText variant="caption" color={colors.textMuted}>
                  {note}
                </AppText>
              ) : null}
            </View>
          );
        })
      )}
    </Dialog>
  );
}
