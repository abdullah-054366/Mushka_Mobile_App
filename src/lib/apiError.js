// يستخرج رسالة مفهومة من خطأ axios (الـ API يرجع نصاً أو ProblemDetails).
export function apiErrorMessage(error, fallback = "تعذّر إكمال العملية. حاول مرة أخرى.") {
  const status = error?.response?.status;
  const data = error?.response?.data;

  if (status === 429) return "محاولات كثيرة، حاول مرة أخرى بعد قليل.";
  if (!error?.response) {
    if (error?.code === "ECONNABORTED") return "انتهت مهلة الاتصال بالخادم.";
    return "تعذّر الاتصال بالخادم. تحقّق من الإنترنت.";
  }
  if (status === 403) return "ليست لديك صلاحية لهذه العملية.";

  if (typeof data === "string" && data.trim()) {
    if (data === "Invalid credentials") return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
    return data;
  }
  if (data?.message) return data.message;
  if (data?.detail) return data.detail;
  if (data?.errors && typeof data.errors === "object") {
    const first = Object.values(data.errors).flat().find(Boolean);
    if (first) return String(first);
  }
  return data?.title || fallback;
}
