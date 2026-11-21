import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { getAuditLogs } from "@/api/audit";
import AppText from "@/components/AppText";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import DateField from "@/components/DateField";
import Dialog from "@/components/Dialog";
import Icon from "@/components/Icon";
import Screen from "@/components/Screen";
import SearchBar from "@/components/SearchBar";
import SelectField from "@/components/SelectField";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { useExport } from "@/hooks/useExport";
import { ACTION_LABELS, actionIcon, actionTone, ENTITY_LABELS } from "@/lib/audit";
import { todayISO } from "@/lib/format";
import { ROLE_TITLES } from "@/lib/roles";
import { useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

const PAGE_SIZE = 25;
const EMPTY_FILTERS = { action: "", entityType: "", from: "", to: "" };

const ACTION_OPTIONS = [
  { value: "", label: "كل العمليات" },
  ...Object.entries(ACTION_LABELS).map(([value, label]) => ({ value, label })),
];
const ENTITY_OPTIONS = [
  { value: "", label: "كل الأنواع" },
  ...Object.entries(ENTITY_LABELS).map(([value, label]) => ({ value, label })),
];

const formatStamp = (value) =>
  new Intl.DateTimeFormat("ar", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Riyadh",
  }).format(new Date(value));

export default function AuditScreen() {
  const colors = useColors();
  const today = todayISO();
  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState({ ...EMPTY_FILTERS, search: "" });
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  const { data, error, loading, reload } = useApi(
    () => getAuditLogs({ ...applied, search: search.trim(), page, pageSize: PAGE_SIZE }),
    [applied, page, search],
    { fallbackError: "تعذّر تحميل السجل. تأكد من وجود جدول AuditLogs في قاعدة البيانات." },
  );

  const { exporting, exportTable } = useExport();
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const activeFilters = useMemo(() => Object.values(applied).filter(Boolean).length, [applied]);

  function applyFilters() {
    setApplied({ ...draft, search: search.trim() });
    setPage(1);
    setFiltersOpen(false);
  }

  function clearFilters() {
    setDraft(EMPTY_FILTERS);
    setApplied({ ...EMPTY_FILTERS, search: search.trim() });
    setPage(1);
    setFiltersOpen(false);
  }

  function exportPage() {
    exportTable({
      fileName: `سجل التدقيق صفحة ${page}`,
      sheetName: "سجل التدقيق",
      headers: ["الوقت", "المنفِّذ", "الدور", "العملية", "النوع", "العنصر", "التفاصيل"],
      rows: items.map((item) => [
        formatStamp(item.createdAt),
        item.actorName ?? "",
        ROLE_TITLES[item.actorRole] ?? item.actorRole ?? "",
        ACTION_LABELS[item.action] ?? item.action,
        ENTITY_LABELS[item.entityType] ?? item.entityType ?? "",
        item.entityName ?? item.entityId ?? "",
        item.details ?? "",
      ]),
      colWidths: [18, 22, 14, 22, 10, 24, 40],
    });
  }

  return (
    <Screen
      title="سجل التدقيق"
      subtitle={`${total} عملية مسجّلة`}
      onRefresh={reload}
      right={
        <Button
          title={activeFilters ? `تصفية (${activeFilters})` : "تصفية"}
          icon="filter"
          size="sm"
          tone={activeFilters ? "primary" : "soft"}
          onPress={() => {
            setDraft({ action: applied.action, entityType: applied.entityType, from: applied.from, to: applied.to });
            setFiltersOpen(true);
          }}
        />
      }
    >
      <SearchBar
        value={search}
        onChangeText={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder="ابحث بالاسم أو التفاصيل"
      />

      <Button
        title="تصدير هذه الصفحة"
        icon="download"
        tone="soft"
        size="sm"
        loading={exporting}
        disabled={!items.length}
        onPress={exportPage}
      />

      {loading ? (
        <LoadingView />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState icon="history" title="لا توجد عمليات" message="لا توجد عمليات مطابقة لهذه التصفية." />
      ) : (
        <>
          {items.map((item) => (
            <Card key={item.auditLogId} padded={false} style={styles.item}>
              <View style={styles.itemTop}>
                <View style={[styles.icon, { backgroundColor: colors.surfaceAlt }]}>
                  <Icon name={actionIcon(item.action)} size={17} color={colors.textMuted} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Badge label={ACTION_LABELS[item.action] ?? item.action} tone={actionTone(item.action)} />
                  <AppText variant="bodyBold" numberOfLines={2}>
                    {item.entityName || ENTITY_LABELS[item.entityType] || item.entityType}
                    {item.entityId ? ` #${item.entityId}` : ""}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                    {item.actorName} · {ROLE_TITLES[item.actorRole] ?? item.actorRole}
                  </AppText>
                  {item.details ? (
                    <AppText variant="micro" color={colors.textFaint} numberOfLines={3}>
                      {item.details}
                    </AppText>
                  ) : null}
                </View>
                <AppText variant="micro" color={colors.textFaint}>
                  {formatStamp(item.createdAt)}
                </AppText>
              </View>
            </Card>
          ))}

          <View style={styles.pager}>
            <Button title="السابقة" icon="chevronBack" tone="ghost" size="sm" disabled={page <= 1} onPress={() => setPage((p) => p - 1)} />
            <AppText variant="captionBold" style={{ flex: 1, textAlign: "center" }}>
              {page} من {pageCount}
            </AppText>
            <Button
              title="التالية"
              iconAfter="chevronForward"
              tone="ghost"
              size="sm"
              disabled={page >= pageCount}
              onPress={() => setPage((p) => p + 1)}
            />
          </View>
        </>
      )}

      <Dialog
        visible={filtersOpen}
        title="تصفية السجل"
        onClose={() => setFiltersOpen(false)}
        onSubmit={applyFilters}
        submitLabel="تطبيق"
        submitIcon="filter"
      >
        <SelectField
          label="العملية"
          value={draft.action}
          options={ACTION_OPTIONS}
          onChange={(v) => setDraft((c) => ({ ...c, action: v }))}
          searchable
        />
        <SelectField
          label="النوع"
          value={draft.entityType}
          options={ENTITY_OPTIONS}
          onChange={(v) => setDraft((c) => ({ ...c, entityType: v }))}
        />
        <DateField label="من تاريخ" value={draft.from || today} onChange={(v) => setDraft((c) => ({ ...c, from: v }))} maximumDate={today} />
        <DateField label="إلى تاريخ" value={draft.to || today} onChange={(v) => setDraft((c) => ({ ...c, to: v }))} maximumDate={today} />
        <Button title="مسح التصفية" icon="close" tone="ghost" size="sm" onPress={clearFilters} />
      </Dialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { padding: spacing.md },
  itemTop: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  icon: { width: 36, height: 36, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  pager: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.sm },
});
