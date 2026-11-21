// إعداد ESLint — https://docs.expo.dev/guides/using-eslint/
// نشغّله مباشرة بـ `eslint .` لا عبر `expo lint`، لأن غلاف expo
// يرفض بعض إصدارات eslint الحديثة بخطأ في فحص الإصدار.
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
]);
