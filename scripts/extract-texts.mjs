#!/usr/bin/env node
/**
 * Builds src/i18n/texts.json: every translatable text of the public website, grouped by page, for Admin → Site texts.
 *
 * Collected: t("…") and msg("…") with a plain string, the title/description given to pageMetadata(), and the skills
 * list (ALL_SKILLS in src/lib/format.ts). Texts built from variables can't be translated; use t("… {name} …", { name }).
 *
 * `node scripts/extract-texts.mjs --check` also lists texts missing from each translation file (src/i18n/locales/*.json)
 * and exits with 1 if there are any. Runs before `npm run dev` and `npm run build`.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(root, "src");
const OUT = path.join(SRC, "i18n", "texts.json");
const LOCALES_DIR = path.join(SRC, "i18n", "locales");

// Same hash as textKey() in src/i18n/config.ts
function textKey(en) {
  let h1 = 0xdeadbeef ^ en.length;
  let h2 = 0x41c6ce57 ^ en.length;
  for (let i = 0; i < en.length; i++) {
    const c = en.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Pages of the site and the files whose texts belong to them (first match wins). */
const GROUPS = [
  { id: "header-footer", label: "Header & footer", path: "/", match: ["components/public/SiteHeader", "components/public/SiteFooter", "components/public/LanguageSwitch", "app/[lang]/layout"] },
  { id: "home", label: "Home", path: "/", match: ["app/[lang]/page.tsx", "components/landing/"] },
  { id: "about", label: "About us", path: "/about", match: ["app/[lang]/about/"] },
  { id: "projects", label: "Our projects", path: "/our-projects", match: ["app/[lang]/our-projects/", "components/public/projectCard"] },
  { id: "investors", label: "Investors", path: "/investors", match: ["app/[lang]/investors/"] },
  { id: "blog", label: "Blog", path: "/blog", match: ["app/[lang]/blog/", "components/public/blog", "components/sections/"] },
  { id: "startup", label: "Startup pages", path: null, match: ["app/[lang]/s/", "components/public/PublicBar"] },
  { id: "login", label: "Login & passwords", path: "/login", match: ["app/[lang]/login/", "app/[lang]/forgot-password/", "app/[lang]/set-password/", "components/public/AuthPage"] },
  { id: "shared", label: "Shared bits", path: null, match: ["components/ui.tsx"] },
  { id: "skills", label: "Skills", path: "/#join", match: ["lib/format.ts"] },
];
const SCAN = ["app/[lang]", "components/public", "components/landing", "components/sections", "components/ui.tsx", "lib/format.ts"];

function walk(p) {
  const full = path.join(SRC, p);
  if (!existsSync(full)) return [];
  if (!full.endsWith(".ts") && !full.endsWith(".tsx")) {
    return readdirSync(full, { withFileTypes: true }).flatMap((e) => walk(path.join(p, e.name)));
  }
  return [p];
}

const literal = (n) => (n && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) ? n.text : null);

function textsIn(rel) {
  const file = path.join(SRC, rel);
  const sf = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, rel.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found = [];
  const visit = (n) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
      const name = n.expression.text;
      if (name === "t" || name === "msg") {
        const s = literal(n.arguments[0]);
        if (s) found.push(s);
      } else if (name === "pageMetadata") {
        for (const a of n.arguments.slice(1, 3)) {
          const s = literal(a);
          if (s) found.push(s);
        }
      }
    }
    // the skills list
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === "ALL_SKILLS" && n.initializer && ts.isArrayLiteralExpression(n.initializer)) {
      for (const e of n.initializer.elements) {
        const s = literal(e);
        if (s) found.push(s);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return found;
}

const groups = GROUPS.map((g) => ({ id: g.id, label: g.label, path: g.path, texts: [] }));
const seen = new Set();
const all = new Set();
const groupOf = (rel) => GROUPS.findIndex((g) => g.match.some((m) => rel.split(path.sep).join("/").startsWith(m)));
// Files in page order, so a text used on several pages is listed on the first one (the header before the pages)
const files = SCAN.flatMap(walk).filter((f) => groupOf(f) >= 0).sort((a, b) => groupOf(a) - groupOf(b) || a.localeCompare(b));
for (const rel of files) {
  const gi = groupOf(rel);
  for (const en of textsIn(rel)) {
    all.add(en);
    // A text used on several pages is listed once, on the first page; editing it changes it everywhere.
    if (seen.has(en)) continue;
    seen.add(en);
    groups[gi].texts.push({ key: textKey(en), en });
  }
}

const sections = groups.filter((g) => g.texts.length);
writeFileSync(OUT, JSON.stringify({ sections }, null, 1) + "\n");
console.log(`[texts] ${seen.size} texts on ${sections.length} pages → src/i18n/texts.json`);

if (process.argv.includes("--check")) {
  let missing = 0;
  for (const f of readdirSync(LOCALES_DIR).filter((f) => f.endsWith(".json"))) {
    const dict = JSON.parse(readFileSync(path.join(LOCALES_DIR, f), "utf8"));
    const gaps = [...all].filter((en) => !dict[en]);
    const unused = Object.keys(dict).filter((en) => !all.has(en));
    missing += gaps.length;
    console.log(`[texts] ${f}: ${gaps.length} missing, ${unused.length} no longer used`);
    for (const en of gaps) console.log(`  missing: ${JSON.stringify(en)}`);
    for (const en of unused) console.log(`  unused:  ${JSON.stringify(en)}`);
  }
  if (missing) process.exit(1);
}
