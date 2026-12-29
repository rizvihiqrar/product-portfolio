import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DOCS, checkTechSpec, checkAll, checkPrd, checkCompetitors, checkRoadmap, checkTeardown, checkAiNote, problemIds, section, tableRows } from '../tools/docs-check.mjs';

const read = (f) => fs.readFileSync(path.join(DOCS, f), 'utf8');
const prd = read('01-prd.md');
const comp = read('02-competitor-report.md');
const road = read('03-roadmap.md');
const tear = read('04-ai-teardown.md');
const spec = read('05-tech-spec.md');
const swap = (text, from, to) => { assert.ok(text.includes(from), `fixture text not found: ${from}`); return text.replace(from, to); };

test('DOC-01 the real pages pass every check', () => {
  assert.deepEqual(checkAll(), []);
});

test('DOC-02 section and tableRows read a heading and the first table', () => {
  assert.match(section(prd, 'Scope'), /In scope/);
  assert.equal(section(prd, 'Nope'), null);
  const rows = tableRows(section(prd, 'Metrics'));
  assert.equal(rows.length, 4);
  assert.equal(rows[0][0], 'M1');
});

test('DOC-03 requirements: a missing section, an unnumbered problem list, a metric without a number or source, and an open question without an owner are all caught', () => {
  assert.match(checkPrd(swap(prd, '## Users', '## Readers')).join('\n'), /"Users" is missing/);
  assert.match(checkPrd(prd.replace(/- \*\*P(\d):\*\*/g, '- P$1:')).join('\n'), /lists no numbered problems/);
  assert.match(checkPrd(swap(prd, 'Under 8 percent', 'Lower')).join('\n'), /M2 has no target number/);
  assert.match(checkPrd(swap(prd, 'Weekly queue-move count', '')).join('\n'), /M2 has no source/);
  assert.match(checkPrd(swap(prd, 'Owner: Team lead.', '')).join('\n'), /no owner and due date/);
});

test('DOC-04 competitor report: a row with no source, an undefined source and an unused source are caught', () => {
  assert.match(checkCompetitors(swap(comp, 'Yes, 25 words at most [S1]', 'Yes, 25 words at most')).join('\n'), /"Ticket summary" claim in column 2 has no source tag/);
  assert.match(checkCompetitors(swap(comp, '[S4] ', '[S9] ')).join('\n'), /S9 is used but has no line/);
  assert.match(checkCompetitors(comp + '\n- [S5] A source nobody uses.\n').join('\n'), /S5 is listed in Sources but never used/);
});

test('DOC-05 roadmap: an item with no problem, an unknown problem and an uncovered problem are caught', () => {
  assert.match(checkRoadmap(swap(road, '| P1 | Every sample', '| none | Every sample'), prd).join('\n'), /names no problem/);
  assert.match(checkRoadmap(swap(road, '| P1 | Every sample', '| P9 | Every sample'), prd).join('\n'), /P9, which the requirements do not define/);
  assert.match(checkRoadmap(swap(road, '| P1 | Every sample', '| P2 | Every sample'), prd).join('\n'), /P1 has no item in Now or Next/);
});

test('DOC-06 a problem solved only in Later is not counted as covered', () => {
  const prdTwo = prd.replace('- **P3:**', '- **P4:** A problem nothing solves yet.\n- **P3:**');
  assert.deepEqual(problemIds(prdTwo), ['P1', 'P2', 'P4', 'P3']);
  assert.match(checkRoadmap(swap(road, '| Learn from agent edits | P3 |', '| Learn from agent edits | P4 |'), prdTwo).join('\n'), /P4 has no item in Now or Next/);
});

test('DOC-07 teardown: a failure without a measure and a measure without a failure are caught', () => {
  assert.match(checkTeardown(swap(tear, '| F6 | Share of drafts', '| F7 | Share of drafts')).join('\n'), /failure F6 has no measure/);
  assert.match(checkTeardown(swap(tear, '| F6 | Share of drafts', '| F7 | Share of drafts')).join('\n'), /F7, which is not a known failure/);
  assert.match(checkTeardown(swap(tear, '## What to Measure', '## Measures')).join('\n'), /"What to Measure" is missing/);
});

test('DOC-09 a table deleted from a page, a second table in a section, and a missing page are all reported', () => {
  const noTable = prd.replace(/## Metrics[\s\S]*?## Open Questions/, '## Metrics\n\nNone.\n\n## Open Questions');
  assert.match(checkPrd(noTable).join('\n'), /Metrics section has no table/);
  assert.equal(tableRows('| a | b |\n|---|---|\n| 1 | 2 |\n\ntext\n\n| c | d |\n|---|---|\n| 3 | 4 |').length, 1);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-pm-'));
  assert.match(checkAll(dir).join('\n'), /01-prd.md is missing/);
});

test('DOC-08 a page that does not say it was drafted with AI is caught', () => {
  assert.deepEqual(checkAiNote(prd, 'x'), []);
  assert.match(checkAiNote('# Title\n', 'x.md').join(''), /drafted with AI/);
});

test('DOC-10 technical specification: a missing part, a guardrail with no real file or no real test, and an empty table are caught', () => {
  assert.deepEqual(checkTechSpec(spec), []);
  assert.match(checkTechSpec(swap(spec, '## Open Risks', '## Risks')).join('\n'), /"Open Risks" is missing/);
  assert.match(checkTechSpec(swap(spec, '| src/guardrails.mjs: containsPaymentCard | AS-02 |', '| src/nothing.mjs: containsPaymentCard | AS-02 |')).join('\n'), /G1 names a file that does not exist/);
  assert.match(checkTechSpec(swap(spec, '| AS-02 |', '| AS-99 |')).join('\n'), /G1 names a test that does not exist: AS-99/);
  assert.match(checkTechSpec(swap(spec, 'src/guardrails.mjs: containsPaymentCard', 'src/guardrails.mjs: noSuchRule')).join('\n'), /G1 names noSuchRule, which src\/guardrails.mjs does not export/);
  assert.match(checkTechSpec(swap(spec, 'src/guardrails.mjs: containsPaymentCard', 'src/guardrails.mjs')).join('\n'), /G1 names nothing/);
  assert.match(checkTechSpec(swap(spec, '| AS-02 |', '| |')).join('\n'), /G1 names a test that does not exist/);
  assert.match(checkTechSpec(spec.replace(/## Guardrails[\s\S]*?## Responsible AI/, '## Guardrails\n\nNone.\n\n## Responsible AI')).join('\n'), /Guardrails table is empty/);
});

test('DOC-11 the guardrails are G1 to G8, each pointing at its rule and the test that proves it', () => {
  const rows = tableRows(section(spec, 'Guardrails')).map((r) => [r[0], r[2], r[3]]);
  assert.deepEqual(rows, [
    ['G1', 'src/guardrails.mjs: containsPaymentCard', 'AS-02'], ['G2', 'src/guardrails.mjs: limitWords', 'AS-03'],
    ['G3', 'src/guardrails.mjs: redactPersonalData', 'AS-04'], ['G4', 'src/assistant.mjs: LOW_CONFIDENCE', 'AS-13'],
    ['G5', 'src/retrieve.mjs: bestArticle', 'AS-06'], ['G6', 'src/assistant.mjs: outputProblems', 'AS-07'],
    ['G7', 'src/assistant.mjs: applyDecision', 'AS-09'], ['G8', 'src/assistant.mjs: processTicket', 'AS-10'],
  ]);
});

test('DOC-12 the technical specification is required: deleting it is a reported problem', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-pm-'));
  for (const f of ['01-prd.md', '02-competitor-report.md', '03-roadmap.md', '04-ai-teardown.md']) fs.copyFileSync(path.join(DOCS, f), path.join(dir, f));
  assert.match(checkAll(dir).join('\n'), /05-tech-spec.md is missing/);
});
