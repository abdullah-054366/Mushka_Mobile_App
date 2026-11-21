import { View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { getStudentById } from "@/api/students";
import { useAuth } from "@/auth/AuthContext";
import AppText from "@/components/AppText";
import Avatar from "@/components/Avatar";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Icon from "@/components/Icon";
import Screen from "@/components/Screen";
import { ErrorState, LoadingView } from "@/components/StateViews";
import { useApi } from "@/hooks/useApi";
import { formatDate } from "@/lib/format";
import { IMPLEMENTED } from "@/lib/navigation";
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";

function Detail({ icon, label, value }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.detail}>
      <View style={styles.detailIcon}>
        <Icon name={icon} size={18} color={colors.primaryText} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="caption" color={colors.textMuted}>
          {label}
        </AppText>
        <AppText variant="bodyBold" selectable>
          {value || "غير متوفر"}
        </AppText>
      </View>
    </View>
  );
}

export default function StudentProfileScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { role } = useAuth();
  const { data: student, error, loading, reload } = useApi(() => getStudentById(id), [id], {
    fallbackError: "تعذّر تحميل ملف الطالب.",
  });

  const name = student ? [student.firstName, student.lastName].filter(Boolean).join(" ") || "ملف الطالب" : "ملف الطالب";

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "ملف الطالب" }} />
      {loading ? (
        <LoadingView label="جارٍ تحميل ملف الطالب…" />
      ) : error || !student ? (
        <ErrorState message={error || "لم يتم العثور على الطالب."} onRetry={reload} />
      ) : (
        <Screen edges={[]} onRefresh={reload}>
          <Card>
            <View style={styles.head}>
              <Avatar name={name} size={60} />
              <View style={{ flex: 1, gap: 4 }}>
                <AppText variant="caption" color={colors.textMuted}>
                  ملف الطالب
                </AppText>
                <AppText variant="title">{name}</AppText>
                <Badge label={student.isActive ? "نشط" : "موقوف"} tone={student.isActive ? "green" : "slate"} />
              </View>
            </View>
          </Card>

          <Card title="المعلومات الشخصية" hint="بيانات الطالب المسجلة في النظام">
            <View style={{ gap: spacing.sm }}>
              <Detail icon="badge" label="رقم الطالب" value={String(student.studentId ?? id)} />
              <Detail icon="mail" label="البريد الإلكتروني" value={student.email} />
              <Detail icon="phone" label="رقم الجوال" value={student.phoneNumber} />
              <Detail icon="calendar" label="تاريخ الانضمام" value={student.joinedAt ? formatDate(student.joinedAt) : null} />
            </View>
          </Card>

          {IMPLEMENTED.has("student-record") && role !== "Student" ? (
            <Button
              title="سجل الطالب الشهري"
              icon="record"
              tone="soft"
              onPress={() => router.push(`/student-record/${student.studentId ?? id}`)}
            />
          ) : null}
        </Screen>
      )}
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  head: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  detail: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
  },
  detailIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
}));
