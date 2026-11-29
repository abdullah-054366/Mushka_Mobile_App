import { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { getStudents } from "@/api/students";
import AppText from "@/components/AppText";
import Avatar from "@/components/Avatar";
import Badge from "@/components/Badge";
import Chips from "@/components/Chips";
import Icon from "@/components/Icon";
import SearchBar from "@/components/SearchBar";
import CardRow from "@/components/CardRow";
import StatCard from "@/components/StatCard";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { makeStyles, useColors } from "@/lib/appearance";
import { elevation, radius, spacing } from "@/theme";

const fullName = (s) => [s.firstName, s.lastName].filter(Boolean).join(" ") || s.name || "بدون اسم";

const FILTERS = [
  { value: "all", label: "الكل" },
  { value: "active", label: "النشطون" },
  { value: "inactive", label: "الموقوفون" },
];

export default function StudentsScreen() {
  const colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  const { data, error, loading, reload } = useApi(
    async () => {
      const list = await getStudents();
      return (Array.isArray(list) ? list : list?.data ?? []).map((s) => ({
        id: s.studentId ?? s.id,
        name: fullName(s),
        email: s.email,
        active: Boolean(s.isActive ?? s.active),
      }));
    },
    [],
    { fallbackError: "تعذّر تحميل بيانات الطلاب." },
  );

  // مرجع ثابت ما لم تتغيّر البيانات، وإلا أُعيد حساب كل useMemo يعتمد عليها في كل رندر.
  const students = useMemo(() => data ?? [], [data]);
  const activeCount = students.filter((s) => s.active).length;

  const filtered = useMemo(() => {
    const q = search.trim();
    return students.filter(
      (s) =>
        (!q || s.name.includes(q) || String(s.email ?? "").toLowerCase().includes(q.toLowerCase())) &&
        (filter === "all" || (filter === "active" ? s.active : !s.active)),
    );
  }, [students, search, filter]);

  async function refresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  const header = (
    <View style={{ gap: spacing.lg, marginBottom: spacing.md }}>
      <View>
        <AppText variant="title">الطلاب المسجلون</AppText>
        <AppText variant="caption" color={colors.textMuted}>
          الطلاب في نطاق صلاحية حسابك.
        </AppText>
      </View>
      <CardRow itemWidth={245}>
        <StatCard label="إجمالي الطلاب" value={students.length} icon="student" tone="green" />
        <StatCard label="الطلاب النشطون" value={activeCount} icon="groups" tone="sky" />
      </CardRow>
      <SearchBar value={search} onChangeText={setSearch} placeholder="ابحث باسم الطالب أو بريده" />
      <Chips options={FILTERS} value={filter} onChange={setFilter} columns={3} size="sm" />
      <AppText variant="caption" color={colors.textMuted}>
        عرض {filtered.length} طالب
      </AppText>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      {loading ? (
        <LoadingView label="جارٍ تحميل الطلاب…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          ListHeaderComponent={header}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          ListEmptyComponent={<EmptyState icon="search" title="لا يوجد طلاب" message="لا يوجد طلاب يطابقون البحث." />}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/students/${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`عرض ملف ${item.name}`}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceAlt }]}
            >
              <Avatar name={item.name} />
              <View style={{ flex: 1 }}>
                <AppText variant="bodyBold" numberOfLines={1}>
                  {item.name}
                </AppText>
                <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                  {item.email || `رقم الطالب: ${item.id}`}
                </AppText>
              </View>
              <Badge label={item.active ? "نشط" : "موقوف"} tone={item.active ? "green" : "slate"} />
              <Icon name="chevronForward" size={14} color={colors.textFaint} />
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, paddingBottom: 32 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...elevation.card,
  },
}));
