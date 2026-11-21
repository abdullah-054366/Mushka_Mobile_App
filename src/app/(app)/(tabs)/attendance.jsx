import { useAuth } from "@/auth/AuthContext";
import AttendanceRegistration from "@/components/attendance/AttendanceRegistration";
import MyAttendance from "@/components/attendance/MyAttendance";

// المعلم والإدارة يسجّلون الحضور، والطالب يرى سجل حضوره.
export default function AttendanceScreen() {
  const { role } = useAuth();
  return role === "Student" ? <MyAttendance /> : <AttendanceRegistration />;
}
