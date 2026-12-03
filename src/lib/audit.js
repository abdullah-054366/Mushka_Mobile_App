export const ACTION_LABELS = {
  "center.create": "إضافة مركز",
  "center.rename": "تعديل اسم مركز",
  "center.activate": "تفعيل مركز",
  "center.suspend": "إيقاف مركز",
  "center.code_enable": "تفعيل كود الانضمام",
  "center.code_disable": "تعطيل كود الانضمام",
  "center.code_regenerate": "توليد كود انضمام جديد",
  "center.delete": "حذف مركز",
  "user.create": "إنشاء مستخدم",
  "user.update": "تعديل مستخدم",
  "user.enable": "تفعيل حساب",
  "user.disable": "تعطيل حساب",
  "center.update_settings": "تعديل إعدادات مركز",
  "center.purge": "تفريغ بيانات مركز",
  "user.password_reset": "إعادة تعيين كلمة مرور",
  "user.delete": "حذف مستخدم",
  "account.change_password": "تغيير كلمة المرور",
  "account.logout_all": "إنهاء كل الجلسات",
  "account.update_profile": "تعديل الملف الشخصي",
  "student.create": "إنشاء حساب طالب",
  "student.register": "انضمام طالب بكود",
  "attendance.offDay": "حضور في يوم غير منعقد",
  "plan.end": "إنهاء خطة",
  "plan.resume": "إعادة تفعيل خطة",
  "plan.extend": "تمديد خطة",
  "report.halaqa": "تصدير تقرير حلقة",
  "report.center": "تصدير تقرير مركز",
  "platform.settings": "تعديل إعدادات المنصّة",
  "database.backup": "تنزيل نسخة احتياطية",
  "database.wipe": "محو كل بيانات المنصّة",
};

export const ENTITY_LABELS = { Center: "مركز", User: "مستخدم", Student: "طالب", MemorizationPlan: "خطة", Attendance: "حضور", Report: "تقرير", Settings: "إعدادات", Database: "قاعدة بيانات" };

export function actionTone(action = "") {
  if (action.endsWith("delete")) return "rose";
  if (/suspend|disable/.test(action)) return "amber";
  if (/create|activate|enable/.test(action)) return "green";
  return "sky";
}

export function actionIcon(action = "") {
  if (action.endsWith("delete")) return "trash";
  if (action.includes("password")) return "key";
  if (action.startsWith("center")) return "center";
  return "shield";
}
