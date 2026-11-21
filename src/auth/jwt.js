const CLAIM_PREFIX = "http://schemas.microsoft.com/ws/2008/06/identity/claims/";
const NAME_ID_CLAIM = "http://schemas.xmlsoap.org/ws/2005/12/identity/claims/nameidentifier";
const NAME_CLAIM = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name";
const EMAIL_CLAIM = "http://schemas.xmlsoap.org/ws/2005/12/identity/claims/emailaddress";

// قراءة محتوى الـ JWT للعرض فقط؛ التحقق الحقيقي يتم في الـ API.
function decodeJwt(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join(""),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// الـ API لا يرجع كائن user، فنبنيه من الـ JWT (نفس منطق الويب).
export function buildUser(accessToken, fallbackEmail) {
  const claims = decodeJwt(accessToken);
  if (!claims) return null;

  const role = claims[`${CLAIM_PREFIX}role`] ?? claims.role ?? null;

  return {
    id: claims[NAME_ID_CLAIM] ?? claims.Id ?? claims.sub ?? null,
    email: claims[EMAIL_CLAIM] ?? claims.email ?? fallbackEmail ?? null,
    fullName: claims[NAME_CLAIM] ?? claims.name ?? null,
    role: Array.isArray(role) ? role[0] : role,
    centerId: claims.centerId ? Number(claims.centerId) : null,
    teacherId: claims.teacherId ? Number(claims.teacherId) : null,
    studentId: claims.studentId ? Number(claims.studentId) : null,
  };
}
