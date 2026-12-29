// Checks the written pieces of the AI product plan, so a page cannot quietly lose a part.
//   node ai-pm-plan/tools/docs-check.mjs
// Exit 1 when a rule fails. Each check takes the Markdown text and returns a list of problems (empty when it is fine).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DOCS = path.join(here, '..', 'docs');

/** The text under a "## Heading" until the next "## " heading, or null when the heading is missing. */
export function section(md, heading) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((l) => l.trim() === `## ${heading}`);
  if (start < 0) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^## /.test(l));
  return (end < 0 ? rest : rest.slice(0, end)).join('\n');
}

/** Rows of the first table in a text as arrays of trimmed cells, without the header and the divider. Reading stops where the first table ends. */
export function tableRows(text) {
  const lines = (text ?? '').split('\n').map((l) => l.trim());
  const start = lines.findIndex((l) => l.startsWith('|'));
  if (start < 0) return [];
  let end = start;
  while (end < lines.length && lines[end].startsWith('|')) end += 1;
  return lines.slice(start, end).map((l) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim())).slice(2);
}

function requireSections(md, names, label) {
  return names.filter((n) => section(md, n) === null).map((n) => `${label}: the section "${n}" is missing`);
}

/** Requirements: every part present, problems numbered, every metric has an ID, a number and a source, every open question an owner and a due date. */
export function checkPrd(md) {
  const out = requireSections(md, ['Problem', 'Users', 'Scope', 'Metrics', 'Open Questions'], 'requirements');
  const problems = [...(section(md, 'Problem') ?? '').matchAll(/^- \*\*(P\d+):\*\*/gm)];
  if (problems.length < 1) out.push('requirements: the Problem section lists no numbered problems (P1, P2 ...)');
  const metrics = tableRows(section(md, 'Metrics'));
  if (!metrics.length) out.push('requirements: the Metrics section has no table of metrics');
  for (const [id, , target, source] of metrics) {
    if (!/^M\d+$/.test(id)) out.push(`requirements: metric "${id}" has no ID like M1`);
    if (!/\d/.test(target ?? '') && !/no target yet/i.test(target ?? '')) out.push(`requirements: metric ${id} has no target number`);
    if (!source) out.push(`requirements: metric ${id} has no source`);
  }
  for (const line of (section(md, 'Open Questions') ?? '').split('\n').filter((l) => l.startsWith('- '))) {
    if (!/Owner: [^.]+\./.test(line) || !/Due: [^.]+\./.test(line)) out.push(`requirements: an open question has no owner and due date: ${line.slice(2, 50)}`);
  }
  return out;
}

/** The problem IDs a requirements text defines. */
export function problemIds(prd) {
  return [...(section(prd, 'Problem') ?? '').matchAll(/^- \*\*(P\d+):\*\*/gm)].map((m) => m[1]);
}

/** Competitor report: every table row carries a source tag, every tag is defined, every defined source is used. */
export function checkCompetitors(md) {
  const out = requireSections(md, ['Comparison', 'Gaps', 'Summary', 'Sources'], 'competitor report');
  const defined = new Set([...(section(md, 'Sources') ?? '').matchAll(/^- \[(S\d+)\]/gm)].map((m) => m[1]));
  const used = new Set();
  for (const row of tableRows(section(md, 'Comparison'))) {
    row.slice(1).forEach((cell, i) => {
      const tags = cell.match(/\[S\d+\]/g) ?? [];
      if (!tags.length) out.push(`competitor report: the "${row[0]}" claim in column ${i + 2} has no source tag`);
      for (const t of tags) used.add(t.slice(1, -1));
    });
  }
  for (const line of [...(section(md, 'Gaps') ?? '').split('\n'), ...(section(md, 'Summary') ?? '').split('\n')]) {
    for (const t of line.match(/\[S\d+\]/g) ?? []) used.add(t.slice(1, -1));
  }
  for (const t of used) if (!defined.has(t)) out.push(`competitor report: ${t} is used but has no line in Sources`);
  for (const t of defined) if (!used.has(t)) out.push(`competitor report: ${t} is listed in Sources but never used`);
  for (const line of (section(md, 'Gaps') ?? '').split('\n').filter((l) => l.startsWith('- '))) {
    if (!/\[S\d+\]/.test(line)) out.push(`competitor report: a gap has no source tag: ${line.slice(2, 50)}`);
  }
  return out;
}

/** Roadmap: three horizons, every item names a problem that exists, and every problem has an item in Now or Next. */
export function checkRoadmap(md, prd) {
  const out = requireSections(md, ['Now', 'Next', 'Later'], 'roadmap');
  const ids = problemIds(prd);
  const covered = new Set();
  for (const horizon of ['Now', 'Next', 'Later']) {
    for (const [item, solves] of tableRows(section(md, horizon))) {
      const named = (solves ?? '').match(/P\d+/g) ?? [];
      if (!named.length) out.push(`roadmap: "${item}" in ${horizon} names no problem it solves`);
      for (const p of named) {
        if (!ids.includes(p)) out.push(`roadmap: "${item}" names ${p}, which the requirements do not define`);
        else if (horizon !== 'Later') covered.add(p);
      }
    }
  }
  for (const p of ids) if (!covered.has(p)) out.push(`roadmap: ${p} has no item in Now or Next`);
  return out;
}

/** Teardown: the three parts, and every failure in the table has a measure. */
export function checkTeardown(md) {
  const out = requireSections(md, ['How It Works', 'Where It Fails', 'What to Measure'], 'teardown');
  const failures = tableRows(section(md, 'Where It Fails')).map((r) => r[0]);
  const measured = new Set(tableRows(section(md, 'What to Measure')).map((r) => r[0]));
  if (!failures.length) out.push('teardown: the Where It Fails table is empty');
  for (const f of failures) if (!measured.has(f)) out.push(`teardown: failure ${f} has no measure`);
  for (const m of measured) if (!failures.includes(m)) out.push(`teardown: a measure is listed for ${m}, which is not a known failure`);
  return out;
}

/** Technical specification: every part present, and every guardrail names a file that exists and a test ID that exists in the tests folder. */
export function checkTechSpec(md, planRoot = path.join(here, '..')) {
  const out = requireSections(md, ['Architecture', 'Integrations', 'Guardrails', 'Responsible AI', 'Data Handling', 'Open Risks'], 'technical specification');
  const rows = tableRows(section(md, 'Guardrails'));
  if (!rows.length) out.push('technical specification: the Guardrails table is empty');
  const testsDir = path.join(planRoot, 'tests');
  const testText = fs.existsSync(testsDir) ? fs.readdirSync(testsDir).filter((f) => f.endsWith('.mjs')).map((f) => fs.readFileSync(path.join(testsDir, f), 'utf8')).join('\n') : '';
  for (const [id, , where, test] of rows) {
    if (!/^G\d+$/.test(id)) out.push(`technical specification: guardrail "${id}" has no ID like G1`);
    const [file, name] = (where ?? '').split(':').map((s) => s.trim());
    if (!file || !fs.existsSync(path.join(planRoot, file))) out.push(`technical specification: ${id} names a file that does not exist: ${file}`);
    else if (!name || !new RegExp(`export (function|const) ${name}\\b`).test(fs.readFileSync(path.join(planRoot, file), 'utf8'))) out.push(`technical specification: ${id} names ${name ?? 'nothing'}, which ${file} does not export`);
    if (!/^[A-Z]{2}-\d+$/.test(test ?? '') || !new RegExp(`test\\('${test} `).test(testText)) out.push(`technical specification: ${id} names a test that does not exist: ${test}`);
  }
  return out;
}

/** The proof numbers as [label, value] rows, taken from eval/results.json so a page cannot quote a number the evaluation did not produce. */
export function proofRows(r) {
  const of = (a, b) => `${a} of ${b}`;
  return [
    ['Tickets with the right outcome', of(r.rightOutcome.right, r.rightOutcome.of)],
    ['Queue matched the label', of(r.queue.right, r.queue.of)],
    ['Summaries that kept the request', of(r.summaries.keptKeyTerm, r.summaries.of)],
    ['Drafts that show a source', of(r.drafts.withSource, r.drafts.drafted)],
    ['Drafts that say only what the article says', of(r.drafts.drafted - r.drafts.ungrounded, r.drafts.drafted)],
    ['Right article in a draft', of(r.drafts.rightArticle, r.drafts.drafted)],
    ['Said not sure when an article existed', of(r.notSure.missedAnAnswer, r.notSure.ofTicketsWithAnArticle)],
    ['Gave an answer when no article fits', of(r.notSure.answeredWhenNoArticle, r.notSure.ofTicketsWithNoArticle)],
    ['Personal data left in a summary', String(r.personalDataInSummaries)],
    ['Question search right', of(r.questions.right, r.questions.of)],
    ['Assumed cost per 1,000 tickets', `$${r.costPerThousandTickets}`],
  ];
}

/** Every proof row appears in the page's table with the value the evaluation produced. */
export function checkProofRows(md, results, label) {
  const rows = new Map(md.split('\n').filter((l) => l.trim().startsWith('|')).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())).map(([a, b]) => [a, b]));
  const out = [];
  for (const [name, value] of proofRows(results)) {
    if (!rows.has(name)) out.push(`${label}: the proof row "${name}" is missing`);
    else if (rows.get(name) !== value) out.push(`${label}: "${name}" says ${rows.get(name)} but the evaluation gives ${value}`);
  }
  return out;
}

/** Case study: every part present, and every number matches the evaluation. */
export function checkCaseStudy(md, results) {
  return [...requireSections(md, ['The Problem', 'What Was Decided', 'The Result', 'What Changed', 'What Would Be Done Next'], 'case study'), ...checkProofRows(md, results, 'case study')];
}

/** Every page says it was drafted with AI, as the other pages here do. */
export function checkAiNote(md, label) {
  return /AI \(Claude\)/.test(md) ? [] : [`${label}: the page does not say it was drafted with AI`];
}

export function checkAll(docsDir = DOCS) {
  const missing = ['01-prd.md', '02-competitor-report.md', '03-roadmap.md', '04-ai-teardown.md', '05-tech-spec.md', '06-case-study.md'].filter((f) => !fs.existsSync(path.join(docsDir, f)));
  if (missing.length) return missing.map((f) => `the page ${f} is missing from ai-pm-plan/docs`);
  const read = (f) => fs.readFileSync(path.join(docsDir, f), 'utf8');
  const prd = read('01-prd.md');
  const problems = [
    ...checkPrd(prd), ...checkCompetitors(read('02-competitor-report.md')),
    ...checkRoadmap(read('03-roadmap.md'), prd), ...checkTeardown(read('04-ai-teardown.md')),
  ];
  problems.push(...checkTechSpec(read('05-tech-spec.md'), path.join(docsDir, '..')));
  const resultsFile = path.join(docsDir, '..', 'eval', 'results.json');
  if (!fs.existsSync(resultsFile)) problems.push('eval/results.json is missing: run node ai-pm-plan/eval/evaluate.mjs --write');
  else {
    const results = JSON.parse(fs.readFileSync(resultsFile, 'utf8'));
    problems.push(...checkCaseStudy(read('06-case-study.md'), results));
    const front = path.join(docsDir, '..', 'README.md');
    if (fs.existsSync(front)) problems.push(...checkProofRows(fs.readFileSync(front, 'utf8'), results, 'README'));
  }
  for (const f of fs.readdirSync(docsDir).filter((x) => x.endsWith('.md'))) problems.push(...checkAiNote(read(f), f));
  const readme = path.join(docsDir, '..', 'README.md');
  if (fs.existsSync(readme)) problems.push(...checkAiNote(fs.readFileSync(readme, 'utf8'), 'README.md'));
  return problems;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const problems = checkAll();
  for (const p of problems) console.log(p);
  console.log(problems.length ? `${problems.length} problem(s)` : 'AI product plan pages: all checks pass');
  process.exit(problems.length ? 1 : 0);
}
