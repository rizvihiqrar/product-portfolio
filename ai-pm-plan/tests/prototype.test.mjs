import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { build, OUTPUT } from '../tools/build-prototype.mjs';
import { checkPage } from '../tools/a11y-check.mjs';
import { processTicket, applyDecision } from '../src/assistant.mjs';
import { answerQuestion } from '../src/retrieve.mjs';
import { TICKETS } from '../data/tickets.mjs';
import { ARTICLES } from '../data/articles.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'prototype');
const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const engine = fs.readFileSync(OUTPUT, 'utf8').replace(/\r\n/g, '\n');
const loaded = () => { const w = {}; vm.runInNewContext(engine, { window: w }); return w.Tidewell; };

test('PT-01 the joined script is up to date with the files it is built from', () => {
  assert.equal(engine, build());
});

test('PT-02 the joined script gives the same results as the modules, for every ticket and for the question search', () => {
  const T = loaded();
  for (const t of TICKETS) assert.deepEqual(JSON.parse(JSON.stringify(T.processTicket(t, T.ARTICLES))), processTicket(t, ARTICLES), t.id);
  const q = 'Where do I download my report as a spreadsheet?';
  assert.deepEqual(JSON.parse(JSON.stringify(T.answerQuestion(q, T.ARTICLES))), answerQuestion(q, ARTICLES));
  assert.equal(T.applyDecision(T.processTicket(TICKETS[2], T.ARTICLES), 'send').sent, applyDecision(processTicket(TICKETS[2], ARTICLES), 'send').sent);
});

test('PT-03 the prototype page passes the same static accessibility check as the wireframes', () => {
  assert.deepEqual(checkPage(page), []);
});

test('PT-04 nothing leaves the page: no network calls, no storage and no outside addresses', () => {
  for (const [name, text] of [['index.html', page], ['engine.js', engine]]) {
    assert.doesNotMatch(text, /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource|localStorage|sessionStorage|indexedDB)\b/, name);
    assert.doesNotMatch(text.replace(/<meta[^>]*>/g, ''), /https?:\/\//, name);
  }
});

test('PT-05 the page has the controls the plan describes, each with a label or a name', () => {
  assert.match(page, /<label for="sample">/);
  assert.match(page, /<label for="ticket-text">/);
  assert.match(page, /<label for="question">/);
  assert.match(page, /<button type="button" class="primary" id="run">Run Assistant<\/button>/);
  assert.match(page, /id="result" class="result" role="status"/);
  assert.match(page, /Nothing is sent until you press Send Reply/);
  assert.match(page, /See the Instruction the Model Gets/);
  assert.match(page, /drafted with AI \(Claude\)/);
});

test('PT-06 Send Reply is the first button of a draft, ahead of Discard Draft', () => {
  assert.ok(page.indexOf("button('Send Reply', 'send', true)") < page.indexOf("button('Discard Draft', 'discard')"));
});

test('PT-07 an out-of-date joined script is caught (the fixed bug put back once)', () => {
  assert.notEqual(engine.replace('MIN_SCORE = 6', 'MIN_SCORE = 5'), engine, 'the engine holds the threshold');
  assert.notEqual(engine.replace('MIN_SCORE = 6', 'MIN_SCORE = 5'), build());
});
