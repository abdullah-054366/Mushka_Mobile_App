import { getAttendance } from "@/api/attendance";
import { getStudents } from "@/api/students";
import { useApi } from "@/hooks/useApi";
import { todayISO } from "@/lib/format";

// إحصاءات المركز للمدير والمعلم (نفس حساب الويب). تُعرض داخل بطاقة الترحيب.
export function useCenterStats(refreshKey, enabled = true) {
  return useApi(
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
    { fallbackError: "تعذّر تحميل الإحصاءات.", enabled },
  );
}
