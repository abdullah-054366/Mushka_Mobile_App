import { useEffect, useMemo, useRef, useState } from "react";
import { useRefocus } from "@/hooks/useRefocus";
import { Pressable, TextInput, View } from "react-native";
import {
  getMemorizationDailyUsage,
  getMemorizationRecords,
  getMemorizationStudents,
  saveMemorizationRecords,
} from "@/api/memorization";
import { getAttendance } from "@/api/attendance";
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
import { fmtNumber, getReading, gradeFromNotes, noteWithoutGrade, SURAHS } from "@/lib/quran";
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

// أغلب الحلقات تحفظ من الناس صعوداً، فالقائمة تبدأ من آخر المصحف افتراضاً.
// الترتيب عرضٌ لا دلالة: الطرفان يُرتّبان قبل كل حساب وقبل الحفظ.
const SURAH_ORDERS = [
  { value: "desc", label: "من الناس" },
  { value: "asc", label: "من الفاتحة" },
];

const surahOptions = (order) => {
  const list = SURAHS.map((s) => ({ value: String(s.id), label: `${s.id}. ${s.name}`, description: `${s.ayahs} آية` }));
  return order === "asc" ? list : list.reverse();
};

const ayahOptions = (surahId) => {
  const s = SURAHS[Number(surahId) - 1];
  if (!s) return [];
  return Array.from({ length: s.ayahs }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));
};

// طرفا القراءة كما أدخلهما المعلّم → مرتّبين بترتيب المصحف.
// فمن قال «من الناس إلى الفلق» قصد المدى نفسه الذي يقصده من قال العكس.
const orderRange = (fromSurah, fromAyah, toSurah, toAyah) => {
  const a = { surah: Number(fromSurah), ayah: Number(fromAyah) };
  const b = { surah: Number(toSurah), ayah: Number(toAyah) };
  const flip = b.surah < a.surah || (b.surah === a.surah && b.ayah < a.ayah);
  return flip ? { start: b, end: a } : { start: a, end: b };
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
  const [surahOrder, setSurahOrder] = useState("desc");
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
  // حضور اليوم المختار: حاضر أو متأخر وحده يسمح بالتسميع.
  const [presentIds, setPresentIds] = useState(() => new Set());
  const [absentIds, setAbsentIds] = useState(() => new Set());
  const [viewing, setViewing] = useState(null);
  // معرّف جلسة واحد لكل محاولة حفظ: يمنع تكرار الجلسة عند إعادة المحاولة.
  const sessionIdRef = useRef(null);
  // جلسة قائمة يجري تعديلها: نرسل معرّفها نفسه فيستبدل الخادم صفوفها.
  const [editingSessionId, setEditingSessionId] = useState(null);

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

  // طالب أُضيف إلى الحلقة في تبويب آخر يظهر عند العودة هنا.
  useRefocus(loadStudents);

  // الخادم يشترط حضوراً مسجَّلاً (حاضر أو متأخر) قبل الحفظ والمراجعة، فنُظهر
  // السبب هنا بدل أن يصطدم المعلّم برسالة بعد ملء النموذج كاملاً.
  useEffect(() => {
    if (!date) return undefined;
    let alive = true;
    getAttendance({ from: date, to: date })
      .then((data) => {
        if (!alive) return;
        const rows = Array.isArray(data) ? data : [];
        setPresentIds(new Set(
          rows.filter((row) => row.status === 1 || row.status === 3).map((row) => row.studentId),
        ));
        setAbsentIds(new Set(
          rows.filter((row) => row.status === 2 || row.status === 4).map((row) => row.studentId),
        ));
      })
      .catch(() => {
        if (!alive) return;
        // تعذّر جلب الحضور: لا نمنع المعلّم بناءً على جهلنا، والخادم يحكم.
        setPresentIds(new Set());
        setAbsentIds(new Set());
      });
    return () => {
      alive = false;
    };
  }, [date]);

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

  // تغيير الطالب أو التاريخ أو النوع يُنهي وضع التعديل: المعرّف يخصّ تسجيلاً بعينه،
  // وإرساله مع طالب آخر يرفضه الخادم.
  useEffect(() => {
    setEditingSessionId(null);
    sessionIdRef.current = null;
  }, [studentId, date, recordType]);

  const dailyLimit = DAILY_LIMITS[recordType];
  const usedToday = usage ? (recordType === "حفظ" ? usage.memorizationCount : usage.reviewCount) : 0;
  const limitReached = Boolean(usage) && usedToday >= dailyLimit;
  const editing = Boolean(editingSessionId);

  // تسجيل هذا الطالب في هذا اليوم وهذا النوع إن وُجد. مصدره dayRecords المحمّل
  // أصلاً لشريط «سُجّل لهم اليوم»، فلا طلب إضافي.
  const existingSession = useMemo(() => {
    if (!studentId) return null;
    const wanted = RECORD_TYPE[recordType];
    const rows = dayRecords.filter(
      (row) => Number(row.studentId) === Number(studentId) && Number(row.type) === wanted && row.sessionId,
    );
    if (!rows.length) return null;
    const sessionId = rows[0].sessionId; // السجلات تصل الأحدث أولاً
    return { sessionId, rows: rows.filter((row) => row.sessionId === sessionId) };
  }, [dayRecords, studentId, recordType]);

  const rangeComplete = Boolean(fromSurah && fromAyah && toSurah && toAyah);
  const ordered = rangeComplete ? orderRange(fromSurah, fromAyah, toSurah, toAyah) : null;
  const reading = ordered
    ? getReading(ordered.start.surah, ordered.start.ayah, ordered.end.surah, ordered.end.ayah)
    : null;
  const fromMeta = SURAHS[Number(fromSurah) - 1];

  const recordedStudents = useMemo(() => recordedOn(dayRecords), [dayRecords]);


  // غياب غير مسجَّل يمنع أيضاً: التسميع يستلزم حضوراً مُثبَتاً لا مجرّد عدم غياب.
  const studentOptions = useMemo(
    () => students.map((s) => {
      const reason = absentIds.has(s.id)
        ? "غائب أو مستأذن اليوم — لا يمكن التسميع"
        : presentIds.has(s.id)
          ? null
          : "لم يُسجَّل حضوره اليوم — سجّل الحضور أولاً";
      return {
        value: String(s.id),
        label: s.name,
        description: reason ?? s.group,
        disabled: Boolean(reason),
      };
    }),
    [students, absentIds, presentIds],
  );

  function onFromSurah(v) {
    setFromSurah(v);
    setFromAyah("1");
    if (!toSurah) {
      setToSurah(v);
      setToAyah("");
    }
  }

  function fillWholeSurah() {
    if (!fromMeta) return;
    setFromAyah("1");
    setToSurah(String(fromMeta.id));
    setToAyah(String(fromMeta.ayahs));
  }

  // تعديل تسجيل قائم: نملأ النموذج بما سُجّل فعلاً بدل أن يبقى المعلّم في طريق مسدود.
  function startEdit() {
    if (!existingSession) return;
    const rows = [...existingSession.rows].sort((a, b) => a.surahNumber - b.surahNumber);
    const first = rows[0];
    const last = rows[rows.length - 1];
    setFromSurah(String(first.surahNumber));
    setFromAyah(String(first.fromAyah));
    setToSurah(String(last.surahNumber));
    setToAyah(String(last.toAyah));
    const saved = gradeFromNotes(first.notes);
    setGrade(GRADES.some((item) => item.value === saved) ? saved : "ممتاز");
    const rest = noteWithoutGrade(first.notes);
    setNotes(rest);
    setShowNotes(Boolean(rest));
    sessionIdRef.current = existingSession.sessionId;
    setEditingSessionId(existingSession.sessionId);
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

  function cancelEdit() {
    setEditingSessionId(null);
    sessionIdRef.current = null;
    resetForm();
  }

  async function submit() {
    toast.error("");
    toast.success("");
    if (!studentId) return toast.error("اختر الطالب.");
    // قد يُختار الطالب ثم يُغيّر التاريخ، فيبقى الاختيار وقد صار ممنوعاً.
    if (absentIds.has(Number(studentId))) {
      return toast.error("الطالب غائب أو مستأذن في هذا اليوم. صحّح الحضور أولاً إن كان حاضراً.");
    }
    if (!presentIds.has(Number(studentId))) {
      return toast.error("لم يُسجَّل حضور الطالب في هذا اليوم. سجّل الحضور أولاً.");
    }
    if (limitReached && !editing) {
      return toast.error(
        recordType === "حفظ"
          ? "سُجّل لهذا الطالب حفظ في هذا اليوم. اضغط «تعديل تسجيل اليوم» لتصحيحه."
          : "بلغ هذا الطالب الحد الأقصى لسجلات المراجعة في هذا اليوم (سجلان). اضغط «تعديل تسجيل اليوم» لتصحيح الأخير.",
      );
    }
    if (!rangeComplete) return toast.error("حدد بداية القراءة ونهايتها (السورة والآية).");
    if (!reading) return toast.error("مدى القراءة غير صالح. تحقق من السورة والآيات.");
    const student = students.find((s) => s.id === Number(studentId));
    if (!student) return toast.error("الطالب المحدد غير موجود ضمن طلاب حلقاتك النشطة.");

    // سجل لكل سورة: الأولى من الآية المختارة، والأخيرة حتى الآية المختارة، وما بينهما كاملة.
    const firstId = ordered.start.surah;
    const lastId = ordered.end.surah;
    if (!sessionIdRef.current) sessionIdRef.current = newSessionId();
    const sessionId = sessionIdRef.current;
    const records = SURAHS.filter((s) => s.id >= firstId && s.id <= lastId).map((s) => ({
      studentId: student.id,
      type: RECORD_TYPE[recordType],
      surahNumber: s.id,
      fromAyah: s.id === firstId ? ordered.start.ayah : 1,
      toAyah: s.id === lastId ? ordered.end.ayah : s.ayahs,
      recordDate: date,
      sessionId,
      notes: [`التقييم: ${grade}`, notes.trim()].filter(Boolean).join(" — ") || null,
    }));

    setSaving(true);
    try {
      await saveMemorizationRecords(records);
      toast.success(
        editing
          ? `تم تعديل ${recordType} الطالب ${student.name}: ${fmtNumber(reading.decimalPages)} صفحة (${fmtNumber(reading.lines)} سطر).`
          : `تم تسجيل ${recordType} الطالب ${student.name}: ${fmtNumber(reading.decimalPages)} صفحة (${fmtNumber(reading.lines)} سطر).`,
      );
      sessionIdRef.current = null;
      setEditingSessionId(null);
      resetForm();
      setUsageTick((t) => t + 1); // يُحدّث الحدّ وشريط «سُجّل لهم اليوم»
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
          {limitReached && !editing ? (
            <Button
              title="تعديل تسجيل اليوم"
              icon="memorize"
              tone="soft"
              disabled={!existingSession}
              onPress={startEdit}
            />
          ) : (
            <Button
              title={editing ? "حفظ التعديل" : `حفظ ${recordType}`}
              icon="check"
              loading={saving}
              disabled={loadingStudents || !students.length}
              onPress={submit}
            />
          )}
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
          <SelectField style={styles.wide} label="من سورة" title="سورة البداية" value={fromSurah} options={surahOptions(surahOrder)} onChange={onFromSurah} searchable placeholder="السورة" />
          <SelectField style={styles.narrow} label="الآية" value={fromAyah} options={ayahOptions(fromSurah)} onChange={setFromAyah} disabled={!fromSurah} placeholder="—" />
        </View>
        <View style={styles.row}>
          <SelectField
            style={styles.wide}
            label="إلى سورة"
            title="سورة النهاية"
            value={toSurah}
            options={surahOptions(surahOrder)}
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
            options={ayahOptions(toSurah)}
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
            <Chips options={SURAH_ORDERS} value={surahOrder} onChange={setSurahOrder} columns={2} size="sm" style={{ flex: 1 }} />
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

      {editing ? (
        <View style={{ gap: spacing.sm }}>
          <Notice tone="info">
            تعدّل الآن تسجيل {recordType} لهذا الطالب — الحفظ يستبدل ما سُجّل ولا يضيف سجلاً جديداً.
          </Notice>
          <Pressable onPress={cancelEdit} accessibilityRole="button" style={{ alignSelf: "flex-start" }}>
            <AppText variant="bodyBold" color={colors.danger}>
              إلغاء التعديل
            </AppText>
          </Pressable>
        </View>
      ) : limitReached ? (
        <Notice tone="warning">
          {!existingSession
            ? "بلغ هذا الطالب حدّه اليومي، وتسجيله لا يحمل معرّف جلسة فلا يمكن تعديله من هنا."
            : recordType === "حفظ"
              ? "سُجّل لهذا الطالب حفظ في هذا اليوم. لتصحيحه اضغط «تعديل تسجيل اليوم»."
              : "بلغ هذا الطالب الحد الأقصى لسجلات المراجعة في هذا اليوم (سجلان). لتصحيح الأخير اضغط «تعديل تسجيل اليوم»."}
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
