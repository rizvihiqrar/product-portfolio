// A static accessibility check for the wireframes page (no browser needed, so it runs in a plain CI job).
//   node ai-pm-plan/tools/a11y-check.mjs [file.html]
// It reads the HTML and the CSS in it. It cannot see what a browser draws, so it checks the rules a page can break on paper:
// language, title, headings, link colour, labels, names, links that go somewhere, table headers, 44px targets, focus outline, reduced motion, dark mode and text contrast.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PAGE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'wireframes', 'index.html');

/** WCAG relative luminance of a #rrggbb colour. */
export function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG contrast ratio of two #rrggbb colours (1 to 21). */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const PAIRS = [['--fg', '--bg'], ['--fg', '--card'], ['--muted', '--bg'], ['--muted', '--card'], ['--primary-fg', '--primary'], ['--primary', '--bg'], ['--primary', '--card'], ['--ok-fg', '--ok-bg'], ['--warn-fg', '--warn-bg'], ['--stop-fg', '--stop-bg']];

function variables(block) {
  return Object.fromEntries([...block.matchAll(/(--[a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
}

/** @returns {string[]} one line per problem; empty when the page passes */
export function checkPage(html) {
  const out = [];
  const css = (html.match(/<style>([\s\S]*?)<\/style>/) ?? [])[1] ?? '';
  const body = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
  if (!/<html[^>]*\blang="[a-z-]+"/.test(html)) out.push('the page has no lang attribute on <html>');
  if (!/<title>[^<]+<\/title>/.test(html)) out.push('the page has no title');
  if (!/<meta name="viewport"/.test(html)) out.push('the page has no viewport meta tag');
  const ids = [...body.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of new Set(ids)) if (ids.filter((x) => x === id).length > 1) out.push(`the id "${id}" is used more than once`);
  if ((body.match(/<h1[\s>]/g) ?? []).length !== 1) out.push('the page must have exactly one h1');
  let last = 0;
  for (const m of body.matchAll(/<h([1-6])[\s>]/g)) {
    const level = Number(m[1]);
    if (last && level > last + 1) out.push(`a heading jumps from h${last} to h${level}`);
    last = level;
  }
  for (const m of body.matchAll(/<section[^>]*class="screen"[^>]*>/g)) {
    const ref = (m[0].match(/aria-labelledby="([^"]+)"/) ?? [])[1];
    if (!ref || !ids.includes(ref)) out.push(`a screen has no heading it is labelled by: ${m[0].slice(0, 60)}`);
  }
  for (const m of body.matchAll(/<(textarea|input|select)\b([^>]*)>/g)) {
    const id = (m[2].match(/\bid="([^"]+)"/) ?? [])[1];
    const labelled = /aria-label(ledby)?="/.test(m[2]) || (id && new RegExp(`<label[^>]*for="${id}"`).test(body));
    if (!labelled) out.push(`a ${m[1]} has no label${id ? ` (id ${id})` : ''}`);
  }
  for (const m of body.matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const text = m[3].replace(/<[^>]+>/g, '').trim();
    if (!text && !/aria-label="[^"]+"/.test(m[2])) out.push(`a ${m[1]} has no accessible name`);
    const href = (m[2].match(/\bhref="([^"]*)"/) ?? [])[1];
    if (m[1] === 'a' && href === undefined) out.push(`a link has no href: ${text}`);
    if (href && href.startsWith('#') && href.length > 1 && !ids.includes(href.slice(1))) out.push(`the link "${text}" points to ${href}, which is not on the page`);
  }
  if (/tabindex="[1-9]/.test(body)) out.push('a positive tabindex changes the natural focus order');
  for (const m of body.matchAll(/<table[\s\S]*?<\/table>/g)) {
    if (!/<caption/.test(m[0])) out.push('a table has no caption');
    if (!/<th scope="col"/.test(m[0])) out.push('a table has no column headers with scope="col"');
  }
  for (const m of body.matchAll(/<span class="badge[^"]*">([\s\S]*?)<\/span>/g)) {
    if (!m[1].replace(/<[^>]+>/g, '').trim()) out.push('a status badge has no text, so it would be colour alone');
  }
  if (!/a:not\(\.btn\)\s*\{[^}]*color:/.test(css)) out.push('text links have no colour of their own, so the browser default could fail contrast on a dark page');
  const open = (css.match(/\{/g) ?? []).length;
  if (open !== (css.match(/\}/g) ?? []).length) out.push('the CSS has unbalanced braces, so the rules after the break are ignored by the browser');
  if (!/min-height:\s*44px/.test(css)) out.push('buttons and links have no 44px minimum height');
  if (!/min-width:\s*44px/.test(css)) out.push('buttons and links have no 44px minimum width');
  if (!/:focus-visible/.test(css)) out.push('there is no visible focus style');
  if (!/prefers-reduced-motion/.test(css)) out.push('there is no prefers-reduced-motion rule');
  const darkBlock = (css.match(/prefers-color-scheme:\s*dark\)\s*\{[\s\S]*?\n\}/) ?? [])[0];
  if (!darkBlock) out.push('there is no dark colour scheme');
  const light = variables((css.match(/:root\s*\{[\s\S]*?\}/) ?? [''])[0]);
  const dark = { ...light, ...variables(darkBlock ?? '') };
  for (const [name, vars] of [['light', light], ['dark', dark]]) {
    for (const [fg, bg] of PAIRS) {
      if (!vars[fg] || !vars[bg]) { out.push(`${name} theme: ${fg} or ${bg} is not defined`); continue; }
      const ratio = contrast(vars[fg], vars[bg]);
      if (ratio < 4.5) out.push(`${name} theme: ${fg} on ${bg} is ${ratio.toFixed(2)} to 1, under 4.5 to 1`);
    }
  }
  return out;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const problems = checkPage(fs.readFileSync(process.argv[2] ?? PAGE, 'utf8'));
  for (const p of problems) console.log(p);
  console.log(problems.length ? `${problems.length} problem(s)` : 'Page: all static accessibility checks pass');
  process.exit(problems.length ? 1 : 0);
}
