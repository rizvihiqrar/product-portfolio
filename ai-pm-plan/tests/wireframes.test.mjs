import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PAGE, checkPage, contrast, luminance } from '../tools/a11y-check.mjs';

const html = fs.readFileSync(PAGE, 'utf8').replace(/\r\n/g, '\n'); // the same text on a Windows clone as on the CI runner
const swap = (from, to) => { assert.ok(html.includes(from), `fixture text not found: ${from}`); return html.replace(from, to); };
const problems = (text) => checkPage(text).join('\n');

test('WF-01 the wireframes page passes every static check', () => {
  assert.deepEqual(checkPage(html), []);
});

test('WF-02 the contrast maths matches known values', () => {
  assert.equal(luminance('#ffffff'), 1);
  assert.equal(luminance('#000000'), 0);
  assert.ok(Math.abs(contrast('#ffffff', '#000000') - 21) < 0.001);
  assert.ok(Math.abs(contrast('#777777', '#ffffff') - 4.48) < 0.02);
});

test('WF-03 the page covers the screens the plan promises: an inbox, a ticket with an approval choice, an edit screen, a guardrail screen for no source and one for blocked data, and a log', () => {
  for (const id of ['inbox', 'ticket', 'edit', 'sent', 'not-sure', 'write', 'article', 'blocked', 'log']) assert.match(html, new RegExp(`<section class="screen" id="${id}"`));
  assert.match(html, /Nothing is sent until you press Send Reply/);
  assert.match(html, /did not read it/);
  assert.match(html, /I could not find a help article/);
});

test('WF-04 the primary action comes first on every screen with actions', () => {
  for (const section of html.match(/<section class="screen"[\s\S]*?<\/section>/g)) {
    const buttons = [...section.matchAll(/<a class="btn( primary)?"[^>]*>/g)].filter((m) => !/Open T-/.test(section.slice(m.index, m.index + 200)));
    if (buttons.length > 1) assert.ok(buttons[0][1], 'the first button in a screen is the primary one');
  }
});

test('WF-05 missing language, title, h1 and viewport are caught', () => {
  assert.match(problems(swap('<html lang="en">', '<html>')), /no lang attribute/);
  assert.match(problems(swap('<title>Tidewell Ticket Assistant: Clickable Wireframes</title>', '')), /no title/);
  assert.match(problems(swap('<h1>Tidewell Ticket Assistant: Clickable Wireframes</h1>', '<h2>Tidewell</h2>')), /exactly one h1/);
  assert.match(problems(swap('<meta name="viewport" content="width=device-width, initial-scale=1">', '')), /viewport/);
});

test('WF-06 a skipped heading level, a repeated id and a broken link are caught', () => {
  assert.match(problems(swap('<h3>Customer Message</h3>', '<h4>Customer Message</h4>')), /jumps from h2 to h4/);
  assert.match(problems(swap('id="log-h"', 'id="inbox-h"')), /used more than once/);
  assert.match(problems(swap('href="#sent">Send Reply', 'href="#gone">Send Reply')), /points to #gone/);
});

test('WF-07 a text box without a label and a button without a name are caught', () => {
  assert.match(problems(swap('<label for="draft-edit">Draft reply</label>', '')), /textarea has no label \(id draft-edit\)/);
  assert.match(problems(swap('<a class="btn primary" href="#inbox">Back to Inbox</a>\n    <a class="btn" href="#log">View Decision Log</a>\n  </div>\n</section>\n\n<section class="screen" id="not-sure"', '<a class="btn primary" href="#inbox"></a>\n    <a class="btn" href="#log">View Decision Log</a>\n  </div>\n</section>\n\n<section class="screen" id="not-sure"')), /no accessible name/);
});

test('WF-08 a table without a caption or column headers, and a badge with no text, are caught', () => {
  assert.match(problems(swap('<caption class="note">Decisions this week</caption>', '')), /no caption/);
  assert.match(problems(swap('<span class="badge ok">Billing</span>', '<span class="badge ok"></span>')), /colour alone/);
});

test('WF-09 low contrast in either theme is caught', () => {
  assert.match(problems(swap('--muted: #4a5262', '--muted: #9aa0ad')), /light theme: --muted on --bg is .* under 4.5 to 1/);
  assert.match(problems(swap('--ok-fg: #b6ecc8', '--ok-fg: #2a5a3a')), /dark theme: --ok-fg on --ok-bg/);
});

test('WF-10 a missing 44px target, focus style, reduced-motion rule or dark theme is caught', () => {
  assert.match(problems(swap('min-height: 44px; min-width: 44px;', 'min-width: 44px;')), /44px minimum height/);
  assert.match(problems(html.replaceAll(':focus-visible', ':hover')), /no visible focus style/);
  assert.match(problems(swap('prefers-reduced-motion', 'prefers-contrast')), /prefers-reduced-motion/);
  assert.match(problems(swap('prefers-color-scheme: dark', 'prefers-color-scheme: light')), /no dark colour scheme/);
});

test('WF-11 a positive tabindex is caught', () => {
  assert.match(problems(swap('<label for="draft-view">', '<label tabindex="3" for="draft-view">')), /positive tabindex/);
});

test('WF-14 unbalanced braces in the CSS are caught (found in the prototype: a broken rule hid every rule after it, and the other checks still passed)', () => {
  assert.match(problems(swap('@keyframes fade { from { opacity: 0; } to { opacity: 1; } }', '@keyframes fade { from { opacity: 0; } to { opacity: 1; }')), /unbalanced braces/);
});

test('WF-12 text links without their own colour are caught (found by axe on the dark ticket screen)', () => {
  assert.match(problems(swap('a:not(.btn) { color: var(--primary); text-decoration: underline; }', '')), /text links have no colour of their own/);
});

test('WF-13 Write Reply on the Not Sure screen opens an empty box for that ticket, and Cancel goes back to it (found in review: it used to open the T-101 draft)', () => {
  const notSure = html.match(/<section class="screen" id="not-sure"[\s\S]*?<\/section>/)[0];
  assert.match(notSure, /<a class="btn primary" href="#write">Write Reply<\/a>/);
  const write = html.match(/<section class="screen" id="write"[\s\S]*?<\/section>/)[0];
  assert.match(write, /<textarea id="draft-write"><\/textarea>/);
  assert.match(write, /href="#not-sure">Cancel/);
  assert.doesNotMatch(write, /billing/i);
});
