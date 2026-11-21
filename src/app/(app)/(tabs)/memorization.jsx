import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import {
  getMemorizationDailyUsage,
  getMemorizationRecords,
  getMemorizationStudents,
  saveMemorizationRecords,
} from "@/api/memorization";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import DateField from "@/components/DateField";
import Notice from "@/components/Notice";
import Screen from "@/components/Screen";
import SelectField from "@/components/SelectField";
import RecordedToday from "@/components/memorization/RecordedToday";
import StudentCard from "@/components/memorization/StudentCard";
import StudentDayRecords from "@/components/memorization/StudentDayRecords";
import TypeLimits from "@/components/memorization/TypeLimits";
import { useToast } from "@/lib/toast";
import { apiErrorMessage } from "@/lib/apiError";
import { todayISO } from "@/lib/format";
import { recordedOn, RECORD_TYPE } from "@/lib/memorization";
import { fmtNumber, getReading, SURAHS } from "@/lib/quran";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, radius, spacing } from "@/theme";

// الحد اليومي لكل طالب (يُفرض أيضاً في الخادم): حفظ واحد ومراجعتان.
const DAILY_LIMITS = { حفظ: 1, مراجعة: 2 };
const GRADES = ["ممتاز", "جيد جداً", "جيد", "يحتاج متابعة"].map((g) => ({ value: g, label: g }));
const TYPES = [
  { value: "حفظ", label: "حفظ جديد" },
  { value: "مراجعة", label: "مراجعة" },
];

const newSessionId = () =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });

const surahOptions = (minId = 1) =>
  SURAHS.map((s) => ({ value: String(s.id), label: `${s.id}. ${s.name}`, description: `${s.ayahs} آية`, disabled: s.id < minId }));

const ayahOptions = (surahId, minAyah = 1) => {
  const s = SURAHS[Number(surahId) - 1];
  if (!s) return [];
  return Array.from({ length: s.ayahs }, (_, i) => ({ value: String(i + 1), label: String(i + 1), disabled: i + 1 < minAyah }));
};

export default function MemorizationScreen() {
  const colors = useColors();
  const styles = useStyles();
  const today = todayISO();
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [saving, setSaving] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [recordType, setRecordType] = useState("حفظ");
  const [date, setDate] = useState(today);
  const [fromSurah, setFromSurah] = useState("");
  const [fromAyah, setFromAyah] = useState("");
  const [toSurah, setToSurah] = useState("");
  const [toAyah, setToAyah] = useState("");
  const [grade, setGrade] = useState("ممتاز");
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const toast = useToast();
  const [usage, setUsage] = useState(null);
  const [usageTick, setUsageTick] = useState(0);
  const [dayRecords, setDayRecords] = useState([]);
  const [viewing, setViewing] = useState(null);
  // معرّف جلسة واحد لكل محاولة حفظ: يمنع تكرار الجلسة عند إعادة المحاولة.
  const sessionIdRef = useRef(null);

  async function loadStudents() {
    setLoadingStudents(true);
    try {
      const data = await getMemorizationStudents();
      setStudents((Array.isArray(data) ? data : []).map((s) => ({ id: s.studentId, name: s.studentName, group: s.halaqaName })));
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setLoadingStudents(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  // من سُجّل له في التاريخ المختار: متابعة للمعلم، لا اختيار للطالب.
  useEffect(() => {
    if (!date) return undefined;
    let alive = true;
    getMemorizationRecords({ from: date, to: date })
      .then((data) => alive && setDayRecords(Array.isArray(data) ? data : []))
      .catch(() => alive && setDayRecords([]));
    return () => {
      alive = false;
    };
  }, [date, usageTick]);

  useEffect(() => {
    if (!studentId || !date) {
      setUsage(null);
      return undefined;
    }
    let alive = true;
    setUsage(null);
    getMemorizationDailyUsage(Number(studentId), date)
      .then((d) => alive && setUsage(d))
      .catch(() => alive && setUsage(null)); // الخادم يتحقق من الحد عند الحفظ على أي حال
    return () => {
      alive = false;
    };
  }, [studentId, date, usageTick]);

  const dailyLimit = DAILY_LIMITS[recordType];
  const usedToday = usage ? (recordType === "حفظ" ? usage.memorizationCount : usage.reviewCount) : 0;
  const limitReached = Boolean(usage) && usedToday >= dailyLimit;

  const sameSurah = fromSurah !== "" && fromSurah === toSurah;
  const reading = getReading(fromSurah, fromAyah, toSurah, toAyah);
  const rangeComplete = fromSurah && fromAyah && toSurah && toAyah;
  const backwards = rangeComplete && !reading;
  const fromMeta = SURAHS[Number(fromSurah) - 1];

  const recordedStudents = useMemo(() => recordedOn(dayRecords), [dayRecords]);


  const studentOptions = useMemo(
    () => students.map((s) => ({ value: String(s.id), label: s.name, description: s.group })),
    [students],
  );

  function onFromSurah(v) {
    setFromSurah(v);
    setFromAyah("1");
    if (!toSurah || Number(toSurah) < Number(v)) {
      setToSurah(v);
      setToAyah("");
    }
  }

  function onFromAyah(v) {
    setFromAyah(v);
    if (sameSurah && toAyah && Number(toAyah) < Number(v)) setToAyah("");
  }

  function fillWholeSurah() {
    if (!fromMeta) return;
    setFromAyah("1");
    setToSurah(String(fromMeta.id));
    setToAyah(String(fromMeta.ayahs));
  }

  function resetForm() {
    setStudentId("");
    setFromSurah("");
    setFromAyah("");
    setToSurah("");
    setToAyah("");
    setGrade("ممتاز");
    setNotes("");
    setShowNotes(false);
  }

  async function submit() {
    toast.error("");
    toast.success("");
    if (!studentId) return toast.error("اختر الطالب.");
    if (limitReached) {
      return toast.error(
        recordType === "حفظ"
          ? "تم تسجيل حفظ جديد لهذا الطالب في هذا اليوم، ولا يُسمح بأكثر من سجل حفظ واحد يومياً."
          : "بلغ هذا الطالب الحد الأقصى لسجلات المراجعة في هذا اليوم (سجلان).",
      );
    }
    if (!rangeComplete) return toast.error("حدد بداية القراءة ونهايتها (السورة والآية).");
    if (!reading) return toast.error("نهاية القراءة قبل بدايتها. تحقق من السورة والآيات.");
    const student = students.find((s) => s.id === Number(studentId));
    if (!student) return toast.error("الطالب المحدد غير موجود ضمن طلاب حلقاتك النشطة.");

    // سجل لكل سورة: الأولى من الآية المختارة، والأخيرة حتى الآية المختارة، وما بينهما كاملة.
    const firstId = Number(fromSurah);
    const lastId = Number(toSurah);
    if (!sessionIdRef.current) sessionIdRef.current = newSessionId();
    const sessionId = sessionIdRef.current;
    const records = SURAHS.filter((s) => s.id >= firstId && s.id <= lastId).map((s) => ({
      studentId: student.id,
      type: RECORD_TYPE[recordType],
      surahNumber: s.id,
      fromAyah: s.id === firstId ? Number(fromAyah) : 1,
      toAyah: s.id === lastId ? Number(toAyah) : s.ayahs,
      recordDate: date,
      sessionId,
      notes: [`التقييم: ${grade}`, notes.trim()].filter(Boolean).join(" — ") || null,
    }));

    setSaving(true);
    try {
      await saveMemorizationRecords(records);
      toast.success(`تم تسجيل ${recordType} الطالب ${student.name}: ${fmtNumber(reading.decimalPages)} صفحة (${fmtNumber(reading.lines)} سطر).`);
      sessionIdRef.current = null;
      resetForm();
    } catch (e) {
      toast.error(apiErrorMessage(e));
      setUsageTick((t) => t + 1); // قد يكون الحد بلغ من جهاز آخر
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen
      title="تسجيل الحفظ"
      subtitle="اختر الطالب وما قرأه، ويُحسب المقدار تلقائياً."
      subtitleVariant="caption"
      right={<DateField pill today={today} value={date} onChange={setDate} maximumDate={today} />}
      onRefresh={loadStudents}
      footer={
        <View style={styles.footer}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="micro" color={colors.textFaint}>
              مقدار القراءة
            </AppText>
            <AppText style={styles.footerValue} numberOfLines={1}>
              {reading ? `${fmtNumber(reading.decimalPages)} صفحة` : "—"}
              {reading ? (
                <AppText variant="caption" color={colors.textMuted}>
                  {"  "}· {fmtNumber(reading.lines)} سطر
                </AppText>
              ) : null}
            </AppText>
          </View>
          <Button
            title={`حفظ ${recordType}`}
            icon="check"
            loading={saving}
            disabled={loadingStudents || !students.length || limitReached}
            onPress={submit}
          />
        </View>
      }
    >
      <SelectField
        value={studentId}
        options={studentOptions}
        onChange={setStudentId}
        searchable
        title="اختر الطالب"
        disabled={loadingStudents || !students.length}
        placeholder={loadingStudents ? "جارٍ تحميل الطلاب…" : students.length ? "اختر الطالب" : "لا يوجد طلاب في حلقاتك النشطة"}
        renderTrigger={({ selected, placeholder, open, disabled }) => (
          <StudentCard
            name={selected?.label}
            group={selected?.description}
            placeholder={placeholder}
            onPress={open}
            disabled={disabled}
          />
        )}
      />

      <TypeLimits types={TYPES} value={recordType} onChange={setRecordType} limits={DAILY_LIMITS} usage={studentId ? usage : null} />

      <Card style={styles.rangeCard}>
        <View style={{ gap: spacing.md }}>
          <View style={styles.row}>
          <SelectField style={styles.wide} label="من سورة" title="سورة البداية" value={fromSurah} options={surahOptions()} onChange={onFromSurah} searchable placeholder="السورة" />
          <SelectField style={styles.narrow} label="الآية" value={fromAyah} options={ayahOptions(fromSurah)} onChange={onFromAyah} disabled={!fromSurah} placeholder="—" />
        </View>
        <View style={styles.row}>
          <SelectField
            style={styles.wide}
            label="إلى سورة"
            title="سورة النهاية"
            value={toSurah}
            options={surahOptions(Number(fromSurah) || 1)}
            onChange={(v) => {
              setToSurah(v);
              setToAyah("");
            }}
            searchable
            placeholder="السورة"
          />
          <SelectField
            style={styles.narrow}
            label="الآية"
            value={toAyah}
            options={ayahOptions(toSurah, sameSurah ? Number(fromAyah) || 1 : 1)}
            onChange={setToAyah}
            disabled={!toSurah}
            placeholder="—"
          />
        </View>
          <View style={styles.rangeFoot}>
            <Pressable onPress={fillWholeSurah} disabled={!fromMeta} accessibilityRole="button" hitSlop={8}>
              <AppText variant="captionBold" color={fromMeta ? colors.primaryText : colors.textFaint}>
                السورة كاملة
              </AppText>
            </Pressable>
            {backwards ? (
              <AppText variant="caption" color={colors.danger} numberOfLines={1} style={{ flex: 1, textAlign: "left" }}>
                نهاية القراءة قبل بدايتها
              </AppText>
            ) : null}
          </View>
        </View>
      </Card>

      <View style={{ gap: spacing.md }}>
        <Chips options={GRADES} value={grade} onChange={setGrade} columns={4} size="sm" />
        {showNotes ? (
          <TextInput
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={950}
            placeholder="أضف ملاحظات عن جلسة التسميع…"
            placeholderTextColor={colors.textFaint}
            style={styles.notes}
            accessibilityLabel="ملاحظات"
          />
        ) : (
          <Pressable onPress={() => setShowNotes(true)} accessibilityRole="button" hitSlop={8}>
            <AppText style={{ fontFamily: fonts.bold }} color={colors.primaryText}>
              + إضافة ملاحظة
            </AppText>
          </Pressable>
        )}
      </View>

      <RecordedToday
        students={recordedStudents}
        total={students.length}
        isToday={date === today}
        onPressStudent={setViewing}
      />

      <StudentDayRecords student={viewing} records={dayRecords} date={date} onClose={() => setViewing(null)} />

      {limitReached ? (
        <Notice tone="warning">
          {recordType === "حفظ"
            ? "تم تسجيل حفظ جديد لهذا الطالب في هذا اليوم، ولا يُسمح بأكثر من سجل واحد يومياً."
            : "بلغ هذا الطالب الحد الأقصى لسجلات المراجعة في هذا اليوم (سجلان)."}
        </Notice>
      ) : null}


    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  footer: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  rangeCard: { borderColor: colors.primary, borderWidth: 1.5 },
  rangeFoot: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  footerValue: { fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 32, color: colors.primaryText },
  row: { flexDirection: "row", gap: spacing.sm },
  wide: { flex: 2 },
  narrow: { flex: 1 },
  notes: {
    minHeight: 90,
    textAlignVertical: "top",
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 12,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.surface,
  },
}));
