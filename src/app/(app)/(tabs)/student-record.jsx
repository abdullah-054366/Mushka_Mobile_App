import { useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { getStudents } from "@/api/students";
import { useAuth } from "@/auth/AuthContext";
import Avatar from "@/components/Avatar";
import Card from "@/components/Card";
import ListRow from "@/components/ListRow";
import Screen from "@/components/Screen";
import SearchBar from "@/components/SearchBar";
import StudentRecord from "@/components/record/StudentRecord";
import { EmptyState, ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";

// الطالب يرى سجله مباشرة، وبقية الأدوار يختارون الطالب أولاً.
function StudentPicker() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const { data, error, loading, reload } = useApi(getStudents, [], { fallbackError: "تعذّر تحميل الطلاب." });

  const students = useMemo(() => {
    const q = search.trim();
    return (data ?? [])
      .map((s) => ({ id: s.studentId, name: [s.firstName, s.lastName].filter(Boolean).join(" ") || `طالب ${s.studentId}`, email: s.email }))
      .filter((s) => !q || s.name.includes(q) || String(s.email ?? "").toLowerCase().includes(q.toLowerCase()));
  }, [data, search]);

  return (
    <Screen title="سجل الطالب" subtitle="اختر الطالب لعرض سجله الشهري" onRefresh={reload}>
      <SearchBar value={search} onChangeText={setSearch} placeholder="ابحث باسم الطالب" />
      {loading ? (
        <LoadingView />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : students.length === 0 ? (
        <EmptyState icon="search" title="لا يوجد طلاب" message="لا يوجد طلاب يطابقون البحث." />
      ) : (
        <Card padded={false}>
          {students.map((s) => (
            <ListRow
              key={s.id}
              title={s.name}
              subtitle={s.email}
              right={<Avatar name={s.name} size={34} />}
              onPress={() => router.push(`/student-record/${s.id}`)}
              showChevron={false}
            />
          ))}
        </Card>
      )}
    </Screen>
  );
}

export default function StudentRecordTab() {
  const { user } = useAuth();
  if (user?.role === "Student") {
    return user.studentId ? (
      <StudentRecord studentId={user.studentId} title="سجلي الشهري" edges={["top"]} />
    ) : (
      <ErrorState message="لا يوجد ملف طالب مرتبط بهذا الحساب." />
    );
  }
  return <StudentPicker />;
}
