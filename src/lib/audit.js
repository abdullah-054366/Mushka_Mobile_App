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
  "user.password_reset": "إعادة تعيين كلمة مرور",
  "user.delete": "حذف مستخدم",
};

export const ENTITY_LABELS = { Center: "مركز", User: "مستخدم" };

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
