import { Stack, useLocalSearchParams } from "expo-router";
import StudentRecord from "@/components/record/StudentRecord";

export default function StudentRecordScreen() {
  const { studentId } = useLocalSearchParams();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "سجل الطالب" }} />
      <StudentRecord studentId={studentId} />
    </>
  );
}
