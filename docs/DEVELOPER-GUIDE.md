# دليل التعديل على تطبيق مشكاة

مرجع لبنية `Mobile/src` وقواعد التعديل عليها. التطبيق مبني على Expo SDK 58 و expo-router،
ويطابق تطبيق الويب (`Frontend/`) في التصميم والمنطق، فأي تغيير في أحدهما يُنظر فيه للآخر.

---

## ١. أين أذهب لأعدّل ماذا

| أريد أن أغيّر | الملف |
|---|---|
| نصّاً أو ترتيب عناصر في شاشة | `src/app/.../اسم-الشاشة.jsx` |
| لوناً أو خطاً أو مقاساً | `src/theme/index.js` |
| حجم نصّ أو وزنه | `src/components/AppText.jsx` |
| شكل بطاقة أو زر في كل التطبيق | `src/components/` |
| عنوان الـ API | `src/config.js` |
| طلباً جديداً للخادم | `src/api/<المجال>.js` |
| عناصر القوائم وصلاحيات الأدوار | `src/lib/navigation.js` و `src/lib/roles.js` |
| الشريط السفلي | `src/app/(app)/(tabs)/_layout.jsx` |
| الأيقونة وشاشة البدء واسم التطبيق | `app.json` + `assets/images/` |

---

## ٢. رحلة التشغيل: ماذا يحدث عند فتح التطبيق

```
src/app/_layout.jsx                ← نقطة البداية
   ├─ useFonts(Tajawal ×4)          تحميل الخطوط، ولا تُرسم الشاشة قبل جاهزيتها
   ├─ I18nManager.forceRTL(true)    مرة واحدة فقط، ثم إعادة تحميل محفوظة بعلَم في SecureStore
   ├─ SafeAreaProvider
   ├─ AppearanceProvider            الوضع الليلي وحجم الخط
   ├─ AuthProvider                  استعادة الجلسة
   └─ RootNavigator
        ├─ Stack.Protected (مسجّل دخول) → (app)
        └─ Stack.Protected (غير مسجّل) → (auth)
```

**استعادة الجلسة** في `src/auth/AuthContext.jsx`: يقرأ الـ Refresh Token من التخزين الآمن،
يطلب Access Token جديداً، ثم يبني كائن المستخدم من محتوى الـ JWT عبر `src/auth/jwt.js`.
الـ API لا يُرجع كائن مستخدم، فالدور ومعرّف المركز والمعلم والطالب تُقرأ كلها من الـ JWT.

**ملاحظة مهمة:** إن فشل التجديد بسبب انقطاع الإنترنت (`error.response` غير موجود) لا تُمسح
الجلسة، فيبقى المستخدم مسجّلاً ويحاول لاحقاً. تُمسح فقط إن ردّ الخادم برفض صريح.

---

## ٣. التوجيه (`src/app/`)

expo-router يبني المسارات من أسماء الملفات. الأقواس تجميع لا يظهر في المسار.

```
src/app/
├── _layout.jsx                    الجذر: الخطوط، RTL، المزوّدات
├── +not-found.jsx                 404
├── (auth)/                        قبل تسجيل الدخول
│   ├── login.jsx                  → /login
│   └── register.jsx               → /register
└── (app)/                         بعد تسجيل الدخول
    ├── _layout.jsx                Stack بلا ترويسة، التفاصيل تُفتح فوقه
    ├── (tabs)/                    الشريط السفلي
    │   ├── _layout.jsx            يبني التبويبات من NAV_ITEMS حسب الدور
    │   ├── index.jsx              → /            لوحة المعلومات
    │   ├── student.jsx            → /student     ملف الطالب
    │   ├── students.jsx           → /students
    │   ├── teachers.jsx           → /teachers
    │   ├── groups.jsx             → /groups      الحلقات
    │   ├── memorization.jsx       → /memorization
    │   ├── attendance.jsx         → /attendance  (٩ أسطر، يفوّض للمكوّن)
    │   ├── plans.jsx              → /plans
    │   ├── student-record.jsx     → /student-record
    │   ├── centers.jsx            → /centers
    │   ├── users.jsx              → /users
    │   ├── audit.jsx              → /audit
    │   ├── settings.jsx           → /settings
    │   └── more.jsx               → /more        ما لا يتّسع له الشريط
    ├── students/[id].jsx          → /students/5
    ├── groups/[groupId].jsx       → /groups/2    طلاب الحلقة
    ├── plans/new.jsx              → /plans/new
    ├── plans/[planId].jsx         → /plans/3     جدول الخطة
    ├── centers/[centerId].jsx     → /centers/1
    └── student-record/[studentId].jsx
```

**الفرق بين النوعين:**

- **شاشات التبويبات** تظهر في الشريط السفلي أو في «المزيد». لا ترويسة لها؛ عنوانها يأتي من
  `<Screen title=...>`.
- **شاشات التفاصيل** تُفتح فوق التبويبات، وكل واحدة تطلب ترويسة لنفسها:
  ```jsx
  <Stack.Screen options={{ headerShown: true, title: "ملف الطالب" }} />
  ```

**التنقّل:**
```jsx
const router = useRouter();
router.push(`/students/${id}`);   // يفتح شاشة فوق الحالية
router.back();                     // رجوع
```

---

## ٤. الأدوار والصلاحيات

ثلاثة ملفات تتحكّم بمن يرى ماذا:

**`src/lib/roles.js`** — مجموعات الأدوار:
```js
ADMINS       = ["PlatformAdmin", "Admin"]
CENTER_STAFF = [...ADMINS, "CenterAdmin"]
STAFF        = [...CENTER_STAFF, "Teacher"]
```

**`src/lib/navigation.js`** — عناصر التنقّل. كل عنصر فيه `name` (اسم ملف التبويب) و`href`
و`label` و`icon` و`roles` اختيارية. و`MOBILE_PRIMARY` يحدّد الأربعة التي تظهر في الشريط
السفلي لكل دور، والباقي يذهب إلى «المزيد».

**`(tabs)/_layout.jsx`** — يترجم ذلك إلى تبويبات. الشاشة غير المسموح بها للدور تُلفّ في
`<Tabs.Protected guard={false}>` فلا تُفتح حتى برابط مباشر.

داخل الشاشة نفسها:
```jsx
const { user, role } = useAuth();
const canEdit = CENTER_STAFF.includes(role);
```

> **لا تستعمل `href: null` لإخفاء تبويب.** في expo-router 58 يصير `hidden: true`، ومعناه
> أن المُوجِّه يعيد التوجيه إلى أول تبويب ظاهر بمجرّد تركيز الشاشة، فلا تُفتح أبداً.
> الإخفاء الصحيح: `tabBarButton: () => null` مع `tabBarItemStyle: { display: "none" }`.

---

## ٥. الاتصال بالخادم (`src/api/`)

**`config.js`** — عنوان الـ API. يُقرأ من `EXPO_PUBLIC_API_URL` في ملف `.env`، وإلا فخادم
الإنتاج. لتجربة خادم محلي من الهاتف ضع عنوان IP جهازك على الشبكة، لا `localhost`.

**`client.js`** — نسخة axios واحدة لكل التطبيق، وفيها:
- يضيف `Authorization: Bearer` تلقائياً من `tokenStore`
- عند ردّ `401` يجدّد التوكن ويعيد الطلب **مرة واحدة** (`_retry`)
- التجديد مقفل بـ `refreshPromise` فلا يجري طلبان معاً — لأن الخادم يغيّر الـ Refresh Token
  مع كل تجديد، وطلبان متوازيان يُبطل أحدهما الآخر ويطرد المستخدم
- إن فشل التجديد نهائياً يمسح الجلسة ويستدعي `onAuthFailure` فيعود للدخول

بقيّة الملفات واجهات رفيعة، ملف لكل مجال:
```js
// src/api/centers.js
import { api } from "@/api/client";
export const getCenters = async () => (await api.get("Centers/All")).data;
```

> كل طلب يمرّ عبر `api` من `client.js`. لا تستعمل `axios` مباشرة إلا لنقطة لا تحتاج
> تسجيل دخول — مثل `getCenterHalaqat` التي يراها الطالب قبل إنشاء حسابه.

**التخزين الآمن** (`src/auth/tokenStore.js`): الـ Access Token في الذاكرة فقط فلا يُكتب
على القرص، والـ Refresh Token والبريد في `expo-secure-store` (Keystore على أندرويد
و Keychain على iOS).

---

## ٦. تحميل البيانات: `useApi`

```jsx
const { data, error, loading, reload, setData } = useApi(
  () => getStudents(centerId),
  [centerId],                                   // يُعيد التحميل عند تغيّرها
  { fallbackError: "تعذّر تحميل الطلاب." },
);
```

ثم النمط الموحّد في كل الشاشات:
```jsx
{loading ? <LoadingView />
 : error ? <ErrorState message={error} onRetry={reload} />
 : items.length === 0 ? <EmptyState icon="search" title="لا يوجد" message="..." />
 : /* المحتوى */}
```

و`onRefresh={reload}` على `<Screen>` يفعّل السحب للتحديث.

للأخطاء خارج `useApi` استعمل `apiErrorMessage(err)` من `src/lib/apiError.js` — يترجم
أخطاء axios إلى رسائل عربية ويميّز انقطاع الإنترنت و`403` و`429`.

---

## ٧. الألوان والوضع الليلي — أهم قاعدة في المشروع

`StyleSheet.create` يجمّد قيم الألوان لحظة تحميل الوحدة، فلو استوردت `colors` مباشرة لن
تتغيّر أبداً عند التبديل إلى الوضع الليلي.

**الصواب — أنماط الشاشة:**
```jsx
import { makeStyles, useColors } from "@/lib/appearance";
import { radius, spacing } from "@/theme";          // المقاسات ثابتة، تُستورد عادياً

export default function MyScreen() {
  const styles = useStyles();                        // أول سطر في المكوّن
  const colors = useColors();                        // فقط إن احتجت لوناً في خاصية
  return <View style={styles.box}><Icon color={colors.primaryText} /></View>;
}

const useStyles = makeStyles((colors) => ({
  box: { backgroundColor: colors.surface, borderColor: colors.border },
}));
```

**الخطأ:**
```jsx
import { colors } from "@/theme";                    // ✗ لا تفعل هذا في مكوّن
const styles = StyleSheet.create({ box: { backgroundColor: colors.surface } });
```

ولخرائط ألوان الحالات (نغمات الأزرار والشارات) استعمل `makeTokens` بنفس الطريقة.

### الرموز الدلالية ومعانيها

| الرمز | الاستعمال | فاتح ← ليلي |
|---|---|---|
| `background` | خلفية الصفحة | `#F6F8F6` ← `#0C1411` |
| `surface` | خلفية البطاقة | أبيض ← `#15201B` |
| `surfaceAlt` | خلفية الحقول والصناديق | `#F8FAFC` ← `#0F1915` |
| `border` | حدود البطاقات | `#F1F5F9` ← `#26352D` |
| `borderStrong` | حدود الحقول | `#E2E8F0` ← `#2A3B32` |
| `borderAccent` | حدود خضراء | `#D1FAE5` ← `#1F4A37` |
| `text` / `textMuted` / `textFaint` | النصوص | تفتحّ في الليلي |
| `primary` | **خلفية** خضراء | `#065F46` في الوضعين |
| `primaryText` | **نصّ** أخضر | `#065F46` ← `#6EE7B7` |
| `onPrimary` | نصّ فوق الأخضر | أبيض في الوضعين |

> الفصل بين `primary` و`primaryText` مقصود ومطابق للويب: `bg-emerald-800` لا يُستبدل في
> الوضع الليلي، بينما `text-emerald-800` يصير أخضر فاتحاً. لا تستعمل أحدهما مكان الآخر،
> وإلا صار زر الحفظ أخضر فاتحاً بنصّ أبيض لا يُقرأ.

القيم كلها مأخوذة حرفياً من كتلة `html.dark` في `Frontend/src/styles.css`.

---

## ٨. النصوص: `AppText`

لا تستعمل `<Text>` من react-native مباشرة. `AppText` يطبّق خط Tajawal ومقاسات Tailwind
نفسها، ويحترم إعداد حجم الخط الذي يختاره المستخدم.

| `variant` | المقاس | يقابل في الويب |
|---|---|---|
| `display` / `stat` | 30 / 38 | `text-3xl font-extrabold` |
| `title` | 24 / 32 | `text-2xl font-extrabold` |
| `heading` | 16 / 24 | `text-base font-extrabold` |
| `subheading` | 15 / 22 | — |
| `body` | 14 / 20 | `text-sm` |
| `bodyBold` | 14 / 20 | `text-sm font-semibold` |
| `caption` | 12 / 17 | `text-xs` |
| `captionBold` | 12 / 17 | `text-xs font-bold` |
| `micro` | 11 / 16 | — |

```jsx
<AppText variant="bodyBold" color={colors.textMuted} numberOfLines={1}>النص</AppText>
```

> `semibold` مربوط بـ `Tajawal_700Bold` لا `500Medium`. السبب أن Tajawal لا يملك وزن 600،
> و`font-synthesis:none` في الويب يجعل المتصفح يرقّي `font-semibold` إلى 700. لا تعدّه خطأ.

---

## ٩. المكوّنات المشتركة (`src/components/`)

```
Screen       إطار الصفحة: عنوان، سحب للتحديث، رابط رجوع تلقائي لشاشات «المزيد»
Card         بطاقة بيضاء: title / hint / icon / right / padded / tone="muted"
Button       tone: primary | gold | danger | ghost | soft | light | glass
AppText      النصوص كلها
TextField    حقل نصّ: label / icon / error / hint / secure / multiline
SelectField  قائمة اختيار مع بحث اختياري
DateField    منتقي تاريخ      TimeField  منتقي وقت
SwitchRow    مفتاح مع عنوان وشرح
Chips        أزرار اختيار متجاورة
SearchBar    شريط بحث
Dialog       نافذة منبثقة بزرّي حفظ وإلغاء وحالة انتظار
StatCard     بطاقة إحصاء: label / value / note / icon / tone
Badge        شارة: green | slate | rose | amber | sky | gold | solid
Notice       تنبيه: error | success | info | warning
ListRow      صفّ قابل للضغط: icon / title / subtitle / right / danger
Avatar       حرف الاسم في دائرة
ProgressBar  شريط تقدّم
Hero         ترويسة بتدرّج أخضر (للوحة المعلومات وملف الطالب فقط)
MonthPicker  متنقّل بين الشهور
StateViews   LoadingView / ErrorState / EmptyState
Icon         أيقونة من قائمة ICONS
```

ومجلدات فرعية لمكوّنات كبيرة مشتركة بين شاشتين أو أكثر: `attendance/` و`record/`
و`settings/` و`dashboard/` و`auth/`.

**الأيقونات:** `Icon.jsx` فيه خريطة `ICONS` تربط اسماً مختصراً بأيقونة النظام
(SF Symbols على iOS و Material Symbols على أندرويد). لإضافة أيقونة أضف سطراً للخريطة:
```js
print: ["printer", "print"],
```
والأسماء في الخريطة بمنطق RTL: `chevronBack` يشير يميناً (اتجاه الرجوع في العربية).

---

## ١٠. المنطق المشترك (`src/lib/`)

| الملف | ماذا يفعل |
|---|---|
| `appearance.jsx` | الوضع الليلي وحجم الخط، و`makeStyles` و`makeTokens` و`useColors` |
| `navigation.js` | عناصر التنقّل وتوزيعها على الأدوار |
| `roles.js` | مجموعات الأدوار، أسماؤها بالعربية، توليد كلمة مرور ورمز مركز |
| `format.js` | `todayISO()` و`formatDate()` بتوقيت الرياض |
| `month.js` | التنقّل بين الشهور ومداها |
| `apiError.js` | ترجمة أخطاء axios إلى رسائل عربية |
| `quranLines.js` | حساب أسطر وصفحات المصحف (١٥ سطراً للصفحة) |
| `quran.js` | أسماء السور وتنسيق الأرقام |
| `planSchedule.js` | توليد جدول خطة الحفظ وحساب التقدّم |
| `studentRecord.js` | بناء سجل الطالب الشهري |
| `attendance.js` | حالات الحضور وألوانها |
| `audit.js` | تسميات عمليات سجل التدقيق وأيقوناتها |
| `xlsx.js` | بناء ملف Excel بلا مكتبة خارجية |
| `share.js` | كتابة الملف ثم فتح قائمة المشاركة |

> `quranLines.js` و`planSchedule.js` و`studentRecord.js` و`xlsx.js` منقولة حرفياً من الويب.
> أي تعديل عليها يجب أن يُنقل إلى `Frontend/src/lib/` أيضاً، وإلا اختلف الحسابان.

**التواريخ:** استعمل `todayISO()` دائماً. لا تكتب `new Date().toISOString().slice(0,10)` —
تعطي تاريخ UTC، ويختلف عن تاريخ الرياض ثلاث ساعات كل ليلة.

---

## ١١. وصفات عملية

### إضافة شاشة جديدة

١. أنشئ الملف: `src/app/(app)/(tabs)/reports.jsx`
```jsx
import Screen from "@/components/Screen";
import { useApi } from "@/hooks/useApi";
import { makeStyles, useColors } from "@/lib/appearance";

export default function ReportsScreen() {
  const styles = useStyles();
  const { data, error, loading, reload } = useApi(getReports, []);
  return <Screen title="التقارير" onRefresh={reload}>{/* ... */}</Screen>;
}

const useStyles = makeStyles((colors) => ({ /* ... */ }));
```

٢. أضف العنصر في `src/lib/navigation.js`:
```js
{ name: "reports", href: "/reports", label: "التقارير", icon: "chart", roles: CENTER_STAFF },
```

٣. إن أردتها في الشريط السفلي لدور ما، أضف `"reports"` إلى `MOBILE_PRIMARY` لذلك الدور.
وإلا ستظهر في «المزيد» تلقائياً.

٤. أضف أيقونتها في `Icon.jsx` إن كانت جديدة.

### إضافة طلب للخادم

```js
// src/api/reports.js
import { api } from "@/api/client";
export const getReports = async (from, to) =>
  (await api.get("Reports", { params: { from, to } })).data;
```

### إضافة زرّ تصدير

```jsx
const { exporting, exportError, exportTable } = useExport();

const exportRows = () => exportTable({
  fileName: `التقارير ${todayISO()}`,
  sheetName: "التقارير",
  headers: ["الاسم", "العدد"],
  rows: items.map((i) => [i.name, i.count]),
  colWidths: [28, 12],
});

<Button title="تصدير إلى Excel" icon="download" tone="soft" size="sm"
        loading={exporting} onPress={exportRows} />
{exportError ? <Notice>{exportError}</Notice> : null}
```

### إضافة لون جديد

في `src/theme/index.js` أضفه في **اللوحتين معاً** — `lightColors` و`darkColors`. أي رمز
ناقص من إحداهما يعطي `undefined` في ذلك الوضع فقط، وهو خطأ يصعب ملاحظته.

---

## ١٢. مزالق معروفة

**١. تعديل JavaScript يصل بـ `eas update`، وما عداه يحتاج بناءً جديداً.** الأيقونة وشاشة
البدء و`app.json` وأي حزمة فيها جزء أصلي — كلها تحتاج `eas build` وتثبيتاً يدوياً.

**٢. لا ترفع `version` في `app.json`** ما دمت تنشر تحديثات على البناء المثبّت.
`runtimeVersion` مضبوط على `appVersion`، فرفع النسخة يقطع التحديثات عن الأجهزة المثبّتة.

**٣. الطباعة غير موجودة.** الويب فيه زر طباعة في جدول الخطة وسجل الطالب. لإضافتها:
`npx expo install expo-print` ثم بناء جديد.

**٤. الخطوط.** Tajawal لا يملك وزن 600. المتاح: 200، 300، 400، 500، 700، 800، 900.

**٥. ارتفاع السطر في العربية.** لا تُنقص `lineHeight` عن `fontSize × 1.3` تقريباً، وإلا
قُصّت النزلات (ج ح خ ع غ) والتشكيل على أندرويد.

**٦. RTL مفروض** بـ `I18nManager.forceRTL(true)` وإعادة تحميل مرة واحدة محفوظة بعلَم.
لا تكرّر الاستدعاء في مكان آخر، فتدخل في حلقة إعادة تحميل.

**٧. الأرقام والنصوص اللاتينية** داخل نصّ عربي تحتاج `dir="ltr"` أو
`writingDirection: "ltr"` لتظهر بترتيبها الصحيح — البريد وكود المركز مثلاً.

---

## ١٣. التشغيل والنشر

```bash
npx expo start              # التطوير، ثم a للأندرويد
npm run lint                # تدقيق الشيفرة

eas update --channel preview --message "وصف"   # تحديث JavaScript فقط
eas build -p android --profile preview         # بناء APK جديد
eas build -p android --profile production      # AAB لمتجر Play
```

بعد `eas update`: افتح التطبيق، انتظر قليلاً، أغلقه تماماً من قائمة التطبيقات الأخيرة،
ثم افتحه. التحديث يُنزَّل في الخلفية ويُطبَّق عند التشغيل التالي.
