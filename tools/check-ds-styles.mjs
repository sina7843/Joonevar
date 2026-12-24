/**
 * Forbidden-style check — CLAUDE-CODE-DESIGN-SYSTEM-RULES §1.2 and §3.
 *
 * Fails on hex/rgb colours, Tailwind palette colours and physical direction
 * utilities (also in style objects and stylesheets), arbitrary colour, radius
 * and shadow values, Tailwind defaults outside the system, foreign fonts and
 * emoji in `app/**` and `src/**`. Only the files named in ALLOW are exempt.
 *
 *   node tools/check-ds-styles.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOTS = ['app', 'src'];
const ALLOW = [
  /^src[\\/]ui[\\/]design-system[\\/]/,
  /^src[\\/]brand[\\/]assets\.ts$/,
  /^src[\\/]a11y[\\/]contrast\.ts$/,
  // The PDF renderer has no stylesheet to read tokens from: it states the same token values as hex.
  /^src[\\/]documents[\\/]render\.ts$/,
];
const RULES = [
  { name: 'hex colour', re: /(?<![&\w])#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b(?=["'`;\s,)\]}])/g, onlyInClass: false },
  { name: 'rgb/hsl colour', re: /\b(?:rgba?|hsla?)\(\s*\d/g, onlyInClass: false },
  {
    name: 'palette colour',
    re: /\b(?:bg|text|border|ring|fill|stroke|from|to|via|outline|divide|decoration|shadow)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/g,
  },
  {
    name: 'physical direction',
    re: /(?<![\w-])(?:-?(?:ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r|rounded-tl|rounded-tr|rounded-bl|rounded-br|scroll-ml|scroll-mr)-[\w[\]().%-]+|border-[lr]|rounded-[lr]|text-left|text-right|float-left|float-right)(?![\w-])/g,
  },
  // FND-015: physical sides in a style object or a stylesheet, not only in class names.
  { name: 'physical direction in CSS', re: /(?<![\w-])(?:(?:margin|padding|border)(?:-left|-right|Left|Right)|text-align:\s*(?:left|right)|textAlign:\s*['"](?:left|right)['"])/g },
  { name: 'arbitrary colour, radius or shadow', re: /(?<![\w-])(?:(?:bg|border|ring|fill|stroke|from|to|via|outline|divide|decoration)-\[(?:#|rgb|hsl|oklch|color)|text-\[(?:#|rgb|hsl|oklch|color)|rounded(?:-[a-z]{1,2})?-\[|shadow-\[)/g },
  { name: 'Tailwind default outside the system', re: /(?<![\w-])(?:shadow-(?:2xs|xs|sm|md|lg|xl|2xl|inner)|rounded-(?:2xl|3xl|4xl)|text-(?:xs|sm|base|lg|xl|[2-9]xl)|drop-shadow(?:-[a-z0-9]+)?|bg-gradient-to-[a-z]+)(?![\w-])/g },
  { name: 'font family outside the system', re: /font-family:(?!\s*(?:['"]?IRANSansX|var\(|inherit))|fontFamily:(?!\s*['"]?(?:IRANSansX|var\(|inherit))/g },
  // Emoji are never interface glyphs; icons come from src/ui/icon-paths.ts.
  { name: 'emoji', re: /[\u{1F300}-\u{1FAFF}\u{1F1E6}-\u{1F1FF}\u{2705}\u{274C}\u{26A0}\u{2B50}\u{2728}]/gu },
  // FND-004: the type scale has `label` (15/24·700) and `label-sm` (13/20·600); 14/22 is not in the system.
  { name: 'type style outside the system', re: /(?<![\w-])text-label-md(?![\w-])/g },
  // CMPB-107: headings use the system's responsive .hz-h1…h4, not the mobile-only text-h* utilities.
  { name: 'heading utility instead of .hz-h*', re: /(?<![\w-])text-h[1-4](?![\w-])/g },
  // FND-005: breakpoints are md (768), lg (1024) and wide (1440) only.
  { name: 'breakpoint outside the system', re: /(?<![\w:-])(?:sm|xl|2xl):(?=[a-z])/g },
];

const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(tsx?|css)$/.test(entry.name)) files.push(full);
  }
};
ROOTS.forEach(walk);

const findings = [];
for (const file of files) {
  const rel = path.relative('.', file);
  if (ALLOW.some((re) => re.test(rel))) continue;
  if (rel === path.join('app', 'globals.css')) continue; // aliases only, checked by tests/domain/a11y.test.ts
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return;
    for (const rule of RULES) {
      for (const match of line.matchAll(rule.re)) {
        // Physical utilities only count inside class strings.
        if (rule.name === 'physical direction' && !/class|className|cn\(|['"`]/.test(line)) continue;
        findings.push(rel + ':' + (index + 1) + '  ' + rule.name + '  ' + match[0]);
      }
    }
  });
}

if (findings.length > 0) {
  console.error(findings.join('\n'));
  console.error('\n' + findings.length + ' forbidden style(s). Use semantic tokens and logical properties (docs/design-system).');
  process.exit(1);
}
console.log('design-system style check: ' + files.length + ' files, no forbidden styles');
