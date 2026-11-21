// إعداد ESLint — https://docs.expo.dev/guides/using-eslint/
// نشغّله مباشرة بـ `eslint .` لا عبر `expo lint`، لأن غلاف expo
// يرفض بعض إصدارات eslint الحديثة بخطأ في فحص الإصدار نفسه.
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  {
    // مجلدات مولّدة أو مؤقتة — تدقيقها يبطّئ الفحص بلا فائدة
    ignores: [
      "dist/**",
      ".expo/**",
      ".ci-bundle/**",
      "_to_delete/**",
      "docs/**",
      "node_modules/**",
    ],
  },
  expoConfig,
  {
    rules: {
      // تنبيه لا خطأ: القاعدة من eslint-plugin-react-hooks 7 وهي صارمة على
      // نمطين شائعين في هذا التطبيق — جلب البيانات عند التركيب
      // (useEffect(() => { load() }, [])) ومزامنة حقول النموذج مع السجلّ
      // المُعدَّل. إصلاحهما الصحيح إعادة بناء (مفتاح key للنوافذ، واشتقاق
      // القيم أثناء العرض) لا رقعة، فتُركت ديناً مرئياً بدل تعطيل الإجراء.
      "react-hooks/set-state-in-effect": "warn",

      // ضجيج مع axios: التصدير الافتراضي له أيضاً تصدير مُسمّى create،
      // و api.create ليس خطأً.
      "import/no-named-as-default-member": "off",
    },
  },
]);
