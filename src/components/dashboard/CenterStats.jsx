import { getAttendance } from "@/api/attendance";
import { getStudents } from "@/api/students";
import CardRow from "@/components/CardRow";
import StatCard from "@/components/StatCard";
import { ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { todayISO } from "@/lib/format";

// إحصاءات المركز للمدير والمعلم (نفس حساب الويب).
export default function CenterStats({ refreshKey }) {
  const { data, error, loading, reload } = useApi(
    async () => {
      // حضور اليوم وحده: بلا from/to يعيد الخادم حضور المركز كله منذ نشأته.
      const today = todayISO();
      const [students, attendance] = await Promise.all([
        getStudents(),
        getAttendance({ from: today, to: today }),
      ]);
      const active = students.filter((s) => s.isActive);
      const activeIds = new Set(active.map((s) => s.studentId));
      const present = new Set(
        attendance
          .filter(
            (r) =>
              r.attendanceDate?.slice(0, 10) === today &&
              r.status === 1 &&
              activeIds.has(r.studentId),
          )
          .map((r) => r.studentId),
      );
      const rate = active.length
        ? Math.min(100, Math.round((present.size / active.length) * 100))
        : 0;
      return { activeCount: active.length, presentCount: present.size, rate };
    },
    [refreshKey],
    { fallbackError: "تعذّر تحميل الإحصاءات." },
  );

  if (loading) return <LoadingView />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <CardRow 
        itemWidth={245}
    >
      <StatCard
        label="الطلاب النشطون"
        value={data.activeCount}
        note="في نطاق حسابك"
        icon="student"
        tone="sky"
      />
      <StatCard
        label="نسبة الحضور اليوم"
        value={`${data.rate}٪`}
        note={`${data.presentCount} حاضر من ${data.activeCount}`}
        icon="attendance"
        tone="amber"
      />
    </CardRow >
    
  );
  
}
