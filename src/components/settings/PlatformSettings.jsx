import { useState } from "react";
import { getPlatformSettings, updatePlatformSettings } from "@/api/account";
import AppText from "@/components/AppText";
import Card from "@/components/Card";
import Chips from "@/components/Chips";
import { ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { setAppCalendar } from "@/lib/appCalendar";
import { apiErrorMessage } from "@/lib/apiError";
import { useToast } from "@/lib/toast";
import { useColors } from "@/lib/appearance";
import { spacing } from "@/theme";

const CALENDARS = [
  { value: "gregorian", label: "ميلادي" },
  { value: "hijri", label: "هجري (أم القرى)" },
];

// إعدادات المنصّة لمدير المنصّة (مطابقة لبطاقة «التقويم» في إعدادات الويب).
export default function PlatformSettings() {
  const colors = useColors();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const { data, setData, error, loading, reload } = useApi(getPlatformSettings, [], {
    fallbackError: "تعذّر تحميل إعدادات المنصة.",
  });

  const calendar = data?.calendar === "hijri" ? "hijri" : "gregorian";

  async function choose(value) {
    if (value === calendar || saving) return;
    const previous = data;
    setData({ ...(data ?? {}), calendar: value });
    setSaving(true);
    try {
      const saved = await updatePlatformSettings({ calendar: value });
      if (saved) setData(saved);
      setAppCalendar(value);
      toast.success("حُفظ. يسري على كل المراكز.");
    } catch (e) {
      setData(previous);
      toast.error(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card
      title="التقويم"
      hint="تنسيق عرض التواريخ وحدود أشهر التقارير. إعداد واحد يسري على كل المراكز."
      icon="calendar"
    >
      {loading ? (
        <LoadingView />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          <Chips options={CALENDARS} value={calendar} onChange={choose} variant="segmented" size="sm" />
          <AppText variant="caption" color={colors.textMuted} style={{ marginTop: spacing.md }}>
            التواريخ تُخزَّن ميلادية دائماً؛ هذا الإعداد يغيّر العرض وحدود الشهر والسنة في التقارير فقط.
          </AppText>
        </>
      )}
    </Card>
  );
}
