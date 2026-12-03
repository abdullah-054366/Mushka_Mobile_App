import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { getCenterReport, getHalaqaReport } from "@/api/reports";
import { getGroups } from "@/api/groups";
import { getPlatformSettings } from "@/api/account";
import { useAuth } from "@/auth/AuthContext";
import AppText from "@/components/AppText";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import Notice from "@/components/Notice";
import Screen from "@/components/Screen";
import SelectField from "@/components/SelectField";
import { useApi } from "@/hooks/useApi";
import { apiErrorMessage } from "@/lib/apiError";
import { periodLabel, periodRange, shiftAnchor, toKey } from "@/lib/calendar";
import { reportHtml } from "@/lib/reportHtml";
import { sharePdf, shareTable } from "@/lib/share";
import { useToast } from "@/lib/toast";
import { makeStyles, useColors } from "@/lib/appearance";
import { fonts, spacing } from "@/theme";

const PERIODS = [
  { value: "week", label: "أسبوعي" },
  { value: "month", label: "شهري" },
  { value: "year", label: "سنوي" },
];

const CENTER_SCOPE = "center";
const asList = (data) => (Array.isArray(data) ? data : data?.data ?? []);

const HALAQA_HEADERS = ["الطالب", "حاضر", "متأخر", "غائب", "مستأذن", "الحضور %", "حفظ", "مراجعة", "جلسات"];
const CENTER_HEADERS = ["الحلقة", "المعلم", "الطلاب", "أيام", "الحضور %", "حفظ", "مراجعة"];

export default function ReportsScreen() {
  const { user } = useAuth();
  const toast = useToast();
  const colors = useColors();
  const styles = useStyles();

  const isCenterAdmin = user?.role === "CenterAdmin";
  const [pickedScope, setPickedScope] = useState(isCenterAdmin ? CENTER_SCOPE : "");
  const [period, setPeriod] = useState("month");
  const [anchor, setAnchor] = useState(() => toKey(new Date()));
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const { data: platform } = useApi(getPlatformSettings, [], { fallbackError: "" });
  const calendar = platform?.calendar === "hijri" ? "hijri" : "gregorian";

  const { data: groups } = useApi(getGroups, [], { fallbackError: "تعذّر تحميل الحلقات." });

  const range = useMemo(() => periodRange(period, anchor, calendar), [period, anchor, calendar]);
  const label = useMemo(() => periodLabel(period, range, calendar), [period, range, calendar]);
  const options = useMemo(() => {
    const list = asList(groups)
      .filter((item) => item.isActive !== false)
      .map((item) => ({ value: String(item.halaqaId), label: item.halaqaName }));
    return isCenterAdmin
      ? [{ value: CENTER_SCOPE, label: "المركز كاملاً (كل الحلقات)" }, ...list]
      : list;
  }, [groups, isCenterAdmin]);

  // معلّم بحلقة واحدة لا يملك ما يختار، فالقائمة تُخفى ويُختار نطاقه وحده.
  const onlyScope = options.length === 1 ? options[0] : null;
  const scope = pickedScope || onlyScope?.value || "";
  const isCenter = scope === CENTER_SCOPE;

  // التقرير لا يُجلب تلقائياً: كل جلب يُسجَّل في التدقيق، فلا نملأ السجل
  // بتقارير لم يطلبها أحد.
  const load = useCallback(async () => {
    if (!scope) return setError("اختر النطاق أولاً.");
    setBusy(true);
    setError("");
    try {
      setReport(isCenter
        ? await getCenterReport(range.from, range.to)
        : await getHalaqaReport(Number(scope), range.from, range.to));
    } catch (e) {
      setReport(null);
      setError(apiErrorMessage(e, "تعذّر تحضير التقرير."));
    } finally {
      setBusy(false);
    }
  }, [scope, isCenter, range.from, range.to]);

  const title = isCenter
    ? `تقرير ${report?.centerName ?? "المركز"}`
    : `تقرير ${report?.halaqaName ?? "الحلقة"}`;

  const tableRows = () =>
    isCenter
      ? report.rows.map((row) => [row.halaqaName, row.teacherName ?? "—", row.students, row.sessionDays, `${row.attendanceRate}%`, row.memorizationPages, row.reviewPages])
      : report.rows.map((row) => [row.name, row.present, row.late, row.absent, row.excused, `${row.attendanceRate}%`, row.memorizationPages, row.reviewPages, row.sessions]);

  const totalRow = () =>
    isCenter
      ? ["الإجمالي", "", report.totals.students, report.totals.sessionDays, `${report.totals.attendanceRate}%`, report.totals.memorizationPages, report.totals.reviewPages]
      : ["الإجمالي", "", "", "", "", `${report.totals.attendanceRate}%`, report.totals.memorizationPages, report.totals.reviewPages, report.totals.sessions];

  async function exportPdf() {
    try {
      await sharePdf({
        fileName: `${title} ${label}`,
        html: reportHtml({
          title,
          subtitle: label,
          note: isCenter ? null : [report.teacherName, report.centerName].filter(Boolean).join(" · "),
          headers: isCenter ? CENTER_HEADERS : HALAQA_HEADERS,
          rows: tableRows(),
          totals: totalRow(),
        }),
      });
    } catch (e) {
      toast.error(e?.message ?? "تعذّر إنشاء ملف PDF.");
    }
  }

  async function exportExcel() {
    try {
      await shareTable({
        fileName: `${title} ${label}`,
        sheetName: "التقرير",
        headers: isCenter ? CENTER_HEADERS : HALAQA_HEADERS,
        rows: tableRows(),
      });
    } catch (e) {
      toast.error(e?.message ?? "تعذّر إنشاء ملف Excel.");
    }
  }

  return (
    <Screen>
      <Card title="تصدير التقارير" hint="حضور وتسميع لحلقة أو للمركز كاملاً.">
        <View style={{ gap: spacing.md }}>
          {onlyScope ? null : (
            <SelectField
              label="النطاق"
              value={scope}
              options={options}
              onChange={(value) => { setPickedScope(value); setReport(null); }}
              title="اختر النطاق"
              placeholder="اختر النطاق"
            />
          )}

          <View>
            <AppText style={{ fontFamily: fonts.bold, fontSize: 14, marginBottom: spacing.sm }}>الفترة</AppText>
            <Chips
              options={PERIODS}
              value={period}
              onChange={(value) => { setPeriod(value); setReport(null); }}
              variant="segmented"
              size="sm"
            />
          </View>

          <View style={styles.pager}>
            <Button icon="chevronForward" tone="ghost" size="sm" onPress={() => { setAnchor(shiftAnchor(period, anchor, calendar, -1)); setReport(null); }} accessibilityLabel="السابق" />
            <AppText style={{ flex: 1, textAlign: "center", fontFamily: fonts.bold, fontSize: 13 }} numberOfLines={1}>
              {label}
            </AppText>
            <Button icon="chevronBack" tone="ghost" size="sm" onPress={() => { setAnchor(shiftAnchor(period, anchor, calendar, 1)); setReport(null); }} accessibilityLabel="التالي" />
          </View>

          <Button title={busy ? "جارٍ التحضير…" : "عرض التقرير"} icon="record" onPress={load} disabled={busy} />
          <Notice>{error}</Notice>
        </View>
      </Card>

      {report ? (
        <Card title={title} hint={label}>
          {report.rows.length === 0 ? (
            <AppText variant="caption" color={colors.slate400}>لا نشاط مسجّل في هذه الفترة.</AppText>
          ) : (
            <View style={{ gap: spacing.md }}>
              <View style={styles.summary}>
                <Figure label="الحضور" value={`${report.totals.attendanceRate}%`} />
                <Figure label="صفحات الحفظ" value={report.totals.memorizationPages} />
                <Figure label="صفحات المراجعة" value={report.totals.reviewPages} />
                <Figure label={isCenter ? "الحلقات" : "الطلاب"} value={isCenter ? report.rows.length : report.totals.students} />
              </View>

              <AppText variant="caption" color={colors.slate400}>
                التفصيل الكامل في الملفّ المصدَّر.
              </AppText>

              <View style={styles.actions}>
                <Button title="PDF" icon="share" style={{ flex: 1 }} onPress={exportPdf} />
                <Button title="Excel" icon="download" tone="soft" style={{ flex: 1 }} onPress={exportExcel} />
              </View>
            </View>
          )}
        </Card>
      ) : null}
    </Screen>
  );
}

function Figure({ label, value }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.figure}>
      <AppText variant="caption" color={colors.slate400} numberOfLines={1}>{label}</AppText>
      <AppText style={{ fontFamily: fonts.bold, fontSize: 18 }}>{value}</AppText>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  pager: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  summary: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  figure: {
    flexGrow: 1,
    minWidth: "45%",
    backgroundColor: colors.surfaceAlt,
    borderRadius: 12,
    padding: spacing.md,
  },
  actions: { flexDirection: "row", gap: spacing.sm },
}));
