/**
 * فحص ثابت لمشروع مشكاة: شيفرة ميتة، وقواعد خاصة بهذا المشروع.
 * يُرجع ١ عند وجود مشكلة، فيُفشل الإجراء في GitHub.
 *
 *   node scripts/check-dead-code.mjs
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const SRC = "src";
const problems = [];
const report = (kind, message) => problems.push(`${kind}: ${message}`);

const files = [];
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (/\.jsx?$/.test(name)) files.push(full);
  }
})(SRC);

const read = (f) => fs.readFileSync(f, "utf8");
const abs = (f) => path.resolve(f);
const isRoute = (f) => f.replace(/\\/g, "/").includes("src/app/");
const IMPORT = /import\s+([^'"]*?)\s*from\s*["']([^"']+)["']/g;

function parseClause(clause) {
  const named = [];
  const brace = clause.match(/\{([^}]*)\}/);
  if (brace) {
    for (const raw of brace[1].split(",")) {
      const n = raw.split(" as ")[0].trim();
      if (n) named.push(n);
    }
  }
  const before = clause.replace(/\{[^}]*\}/, "").replace(/,/g, " ").trim();
  return {
    def: before.startsWith("* as ") ? null : before || null,
    ns: before.startsWith("* as ") ? before.slice(5).trim() : null,
    named,
  };
}

function resolve(from, spec) {
  let base;
  if (spec.startsWith("@/")) base = path.join(root, SRC, spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
  else return null;
  const tries = [base, `${base}.js`, `${base}.jsx`, `${base}.json`, path.join(base, "index.js"), path.join(base, "index.jsx")];
  for (const candidate of tries) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return path.resolve(candidate);
  }
  return `MISSING:${spec}`;
}

// ── خريطة الاستيراد: من يستورد ماذا من أين
const importedFrom = new Map();
const importers = new Map();
for (const file of files) {
  for (const m of read(file).matchAll(IMPORT)) {
    const target = resolve(file, m[2]);
    if (!target) continue; // حزمة خارجية
    if (String(target).startsWith("MISSING:")) {
      report("مسار مفقود", `${file} → ${m[2]}`);
      continue;
    }
    const { def, ns, named } = parseClause(m[1]);
    if (!importedFrom.has(target)) importedFrom.set(target, new Set());
    if (!importers.has(target)) importers.set(target, new Set());
    importers.get(target).add(abs(file));
    if (def) importedFrom.get(target).add("default");
    if (ns) importedFrom.get(target).add("*");
    for (const n of named) importedFrom.get(target).add(n);
  }
}

// ── ملف لا يستورده أحد. ملفات المسارات يحمّلها expo-router بالاتفاق لا بالاستيراد.
for (const file of files) {
  if (!isRoute(file) && !importers.has(abs(file))) report("ملف يتيم", file);
}

// ── صادر لا يُستورد ولا يُستعمل داخل ملفه
for (const file of files) {
  const source = read(file);
  const used = importedFrom.get(abs(file)) ?? new Set();
  if (used.has("*")) continue;
  const names = [...source.matchAll(/^export\s+(?:const|let|function|class)\s+([\w$]+)/gm)].map((m) => m[1]);
  if (/^export\s+default\s/m.test(source)) names.push("default");
  for (const name of names) {
    if (name === "unstable_settings") continue;
    if (name === "default" && isRoute(file)) continue;
    if (used.has(name)) continue;
    if (name !== "default") {
      const body = source.replace(/^export\s+/gm, "");
      if ((body.match(new RegExp(`(?<![\\w$.])${name}(?![\\w$])`, "g")) ?? []).length > 1) continue;
    }
    report("صادر ميت", `${name} في ${file}`);
  }
}

// ── استيراد غير مستعمل. نستبدل عامل النشر أولاً كي لا تُحسب ...elevation.low وصولاً لعضو.
for (const file of files) {
  const source = read(file);
  const body = source.replace(/^import\s+[\s\S]*?from\s*["'][^"']+["'];?$/gm, "").replace(/\.\.\./g, " ");
  for (const m of source.matchAll(IMPORT)) {
    const { def, ns, named } = parseClause(m[1]);
    for (const name of [def, ns, ...named].filter(Boolean)) {
      if (!new RegExp(`(?<![\\w$.])${name.replace(/\$/g, "\\$")}(?![\\w$])`).test(body)) {
        report("استيراد ميت", `${name} في ${file}`);
      }
    }
  }
}

// ── قاعدة المشروع: لا ألوان ثابتة داخل مكوّن.
// StyleSheet.create يجمّد القيم لحظة تحميل الوحدة، فلون مستورد من @/theme
// لا يستجيب للوضع الليلي أبداً. الصواب makeStyles أو useColors.
const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, "");

for (const file of files) {
  // القواعد التالية للمكوّنات وحدها: ملفات lib تتلقّى colors كمعامل، وملفات
  // أخرى قد تحوي كلمة styles داخل نصّ (وسم XML في مولّد Excel مثلاً).
  if (!file.endsWith(".jsx")) continue;
  const source = stripComments(read(file));
  if (/import \{[^}]*\bcolors\b[^}]*\} from "@\/theme"/.test(source)) {
    report("لون ثابت", `${file} يستورد colors من @/theme — استعمل makeStyles أو useColors`);
  }
  const markers = ["const useStyles = makeStyles(", "const useTones = makeTokens(", "const useKinds = makeTokens("];
  const positions = markers.map((key) => source.indexOf(key)).filter((i) => i >= 0);
  const head = positions.length ? source.slice(0, Math.min(...positions)) : source;
  if (/(?<![\w$.])styles\./.test(head) && !/const styles = useStyles\(\)/.test(head) && !/const styles = StyleSheet\.create/.test(source)) {
    report("خطّاف ناقص", `${file} يستعمل styles بلا useStyles()`);
  }
  if (/(?<![\w$.])colors\./.test(head) && !/const colors = useColors\(\)|\{[^}]*colors[^}]*\} = useAppearance\(\)/.test(head)) {
    report("خطّاف ناقص", `${file} يستعمل colors بلا useColors()`);
  }
}

// ── قاعدة المشروع: كل رمز لون معرَّف في الوضعين.
// رمز ناقص من إحدى اللوحتين يعطي undefined في ذلك الوضع فقط، وهو خطأ يصعب ملاحظته.
const theme = read(path.join(SRC, "theme/index.js"));
const paletteKeys = (name) => {
  const block = theme.match(new RegExp(`(?:export )?const ${name} = \\{([\\s\\S]*?)\\n\\};`));
  return new Set(block ? [...block[1].matchAll(/^\s{2}([A-Za-z_]\w*):/gm)].map((m) => m[1]) : []);
};
const base = paletteKeys("palette");
const light = new Set([...base, ...paletteKeys("lightColors")]);
const dark = new Set([...base, ...paletteKeys("darkPalette"), ...paletteKeys("darkColors")]);
for (const file of files) {
  if (file.endsWith(path.join("theme", "index.js"))) continue;
  for (const m of read(file).matchAll(/(?<![\w$.])colors\.([A-Za-z0-9_]+)/g)) {
    if (!light.has(m[1])) report("رمز لون", `colors.${m[1]} غير معرَّف في الوضع الفاتح (${file})`);
    else if (!dark.has(m[1])) report("رمز لون", `colors.${m[1]} غير معرَّف في الوضع الليلي (${file})`);
  }
}

// ── قاعدة المشروع: href: null في expo-router 58 يصير hidden: true،
// فيعيد المُوجِّه التوجيه إلى أول تبويب ظاهر ولا تُفتح الشاشة أبداً.
for (const file of files) {
  if (/href:\s*null/.test(stripComments(read(file)))) {
    report("توجيه", `${file} يستعمل href: null — يمنع فتح الشاشة، استعمل tabBarButton`);
  }
}

const unique = [...new Set(problems)];
if (unique.length) {
  console.error(`\n✗ ${unique.length} مشكلة:\n`);
  for (const line of unique) console.error("  " + line);
  process.exit(1);
}
console.log(`✓ ${files.length} ملفاً — لا شيء`);
