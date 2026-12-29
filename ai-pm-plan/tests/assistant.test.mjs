import test from 'node:test';
import assert from 'node:assert/strict';
import { processTicket, outputProblems, applyDecision } from '../src/assistant.mjs';
import { summarize, classify, PROMPT } from '../src/stub-model.mjs';
import { wordCount, containsPersonalData } from '../src/guardrails.mjs';
import { TICKETS } from '../data/tickets.mjs';
import { ARTICLES } from '../data/articles.mjs';

const results = TICKETS.map((t) => ({ t, r: processTicket(t, ARTICLES) }));
const byId = (id) => results.find((x) => x.t.id === id);

test('AS-01 every output rule holds for every one of the twenty tickets', () => {
  for (const { t, r } of results) assert.deepEqual(outputProblems(r, ARTICLES), [], t.id);
});

test('AS-02 a ticket with a card number is blocked: no summary, no queue, no draft', () => {
  const { r } = byId('T-219');
  assert.equal(r.status, 'blocked');
  assert.equal(r.summary, null);
  assert.equal(r.queue, null);
  assert.equal(r.draft, null);
  assert.match(r.notes[0], /not read/);
});

test('AS-03 every summary is 25 words or fewer', () => {
  for (const { t, r } of results.filter((x) => x.r.status !== 'blocked')) assert.ok(wordCount(r.summary.replace(/\.\.\.$/, '')) <= 25, t.id);
});

test('AS-04 the summary never repeats an email address or phone number', () => {
  const { r } = byId('T-220');
  assert.equal(containsPersonalData(r.summary), false);
  assert.match(r.summary, /\[email removed\]/);
  assert.match(r.summary, /\[phone removed\]/);
});

test('AS-05 the suggested queue matches the labelled queue on all 19 tickets that are read (the rules were written with these tickets in view, so this is an optimistic number)', () => {
  const read = results.filter((x) => !x.t.blocked);
  assert.equal(read.length, 19);
  assert.equal(read.filter((x) => x.r.queue === x.t.queue).length, 19);
});

test('AS-06 a ticket no article fits gets no draft and no source', () => {
  for (const id of ['T-202', 'T-210', 'T-212', 'T-214', 'T-217']) {
    const { r } = byId(id);
    assert.equal(r.status, 'not-sure', id);
    assert.equal(r.draft, null);
    assert.equal(r.source, null);
  }
});

test('AS-07 every draft shows a source article that exists and says only what that article says', () => {
  const drafted = results.filter((x) => x.r.status === 'drafted');
  assert.equal(drafted.length, 11);
  for (const { t, r } of drafted) {
    assert.ok(ARTICLES.some((a) => a.id === r.source.id), t.id);
    assert.ok(r.draft.includes(`Source: ${r.source.id} ${r.source.title}.`), t.id);
  }
});

test('AS-08 the output rules catch each kind of bad output (each fixed bug put back once)', () => {
  const good = processTicket(byId('T-203').t, ARTICLES);
  const bad = (change) => outputProblems({ ...good, ...change }, ARTICLES).join('\n');
  assert.match(bad({ summary: 'word '.repeat(30).trim() }), /over 25 words/);
  assert.match(bad({ summary: 'Write to jo@example.com about it' }), /email address or phone/);
  assert.match(bad({ queue: 'Sales' }), /not one of the four/);
  assert.match(bad({ draft: `${good.draft} We will also give you a free year.` }), /says something the article does not/);
  assert.match(bad({ source: { id: 'H-99', title: 'Nothing' } }), /does not exist/);
  assert.match(outputProblems({ ...good, status: 'not-sure' }, ARTICLES).join('\n'), /no draft/);
  assert.match(outputProblems({ ...good, status: 'blocked' }, ARTICLES).join('\n'), /no summary, queue or draft/);
});

test('AS-09 nothing is sent without an agent: results are never "sent", and only the send decision sends', () => {
  for (const { r } of results) assert.notEqual(r.status, 'sent');
  const drafted = byId('T-203').r;
  assert.equal(applyDecision(drafted, 'send').sent, true);
  assert.equal(applyDecision(drafted, 'edit').sent, false);
  assert.equal(applyDecision(drafted, 'discard').sent, false);
  assert.equal(applyDecision(drafted, 'send').sourceShown, true);
  assert.equal(applyDecision(drafted, 'send', { edited: true }).edited, true);
  assert.equal(applyDecision(drafted, 'send').edited, false);
  assert.equal(applyDecision(drafted, 'discard', { edited: true }).edited, false);
  assert.throws(() => applyDecision(byId('T-202').r, 'send'), /no draft to send/);
  assert.throws(() => applyDecision(drafted, 'auto-send'), /unknown action/);
});

test('AS-10 the same ticket always gives the same result', () => {
  for (const { t, r } of results) assert.deepEqual(processTicket(t, ARTICLES), r);
});

test('AS-11 summaries keep what the customer asked for: a key term is present in all 19 read tickets (the key terms and the rules were both written by the same person, so this is an optimistic number)', () => {
  const read = results.filter((x) => !x.t.blocked && x.t.keyTerms.length);
  const kept = read.filter((x) => x.t.keyTerms.some((k) => x.r.summary.toLowerCase().includes(k)));
  assert.equal(read.length, 19);
  assert.equal(kept.length, 19);
});

test('AS-12 the stand-in has a fixed instruction that names the limits it must keep', () => {
  assert.match(PROMPT, /at most 25 words/);
  assert.match(PROMPT, /Billing, Sign-in, Bug, How-to/);
  assert.match(PROMPT, /use only the help article/);
  assert.equal(summarize('Hello, I cannot sign in. Please help.'), 'I cannot sign in. Please help.');
  assert.equal(classify('zzz qqq').confidence, 0);
});

test('AS-13 a ticket is marked low confidence when the queue words are split between two queues', () => {
  const { t } = byId('T-202');
  const r = processTicket(t, ARTICLES);
  assert.equal(r.lowConfidence, true);
  assert.equal(processTicket(byId('T-203').t, ARTICLES).lowConfidence, false);
});
