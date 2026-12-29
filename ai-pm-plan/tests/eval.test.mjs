import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { evaluate, measureLatency, limitProblems, report, tokenCount, LIMITS, PRICE, RESULTS } from '../eval/evaluate.mjs';
import { proofRows, checkProofRows, checkCaseStudy, DOCS } from '../tools/docs-check.mjs';
import { TICKETS } from '../data/tickets.mjs';
import { ARTICLES } from '../data/articles.mjs';
import { QUESTIONS } from '../data/questions.mjs';
import path from 'node:path';

const m = evaluate();
const committed = JSON.parse(fs.readFileSync(RESULTS, 'utf8'));
const caseStudy = fs.readFileSync(path.join(DOCS, '06-case-study.md'), 'utf8');

test('EV-01 the committed results are what a fresh run gives', () => {
  assert.deepEqual(m, committed);
  assert.equal(fs.readFileSync(RESULTS, 'utf8').replace(/\r\n/g, '\n'), `${JSON.stringify(m, null, 2)}\n`);
});

test('EV-02 the numbers on the twenty tickets and ten questions', () => {
  assert.deepEqual(m.tickets, { total: 20, blocked: 1, read: 19 });
  assert.deepEqual(m.rightOutcome, { right: 16, of: 20 });
  assert.deepEqual(m.queue, { right: 19, of: 19 });
  assert.deepEqual(m.drafts, { drafted: 11, withSource: 11, ungrounded: 0, rightArticle: 10, wrongArticle: 1 });
  assert.deepEqual(m.notSure, { missedAnAnswer: 3, ofTicketsWithAnArticle: 13, answeredWhenNoArticle: 1, ofTicketsWithNoArticle: 6 });
  assert.equal(m.personalDataInSummaries, 0);
  assert.deepEqual(m.questions, { right: 10, of: 10 });
});

test('EV-03 the outcomes add up: every ticket is a right answer, a missed answer, a wrong draft or a blocked ticket', () => {
  const wrong = m.notSure.missedAnAnswer + m.drafts.wrongArticle;
  assert.equal(m.rightOutcome.right + wrong, m.tickets.total);
  assert.equal(m.drafts.rightArticle + m.drafts.wrongArticle, m.drafts.drafted);
});

test('EV-04 the evaluation notices when the labels or the assistant disagree (each kind put back once)', () => {
  const relabel = (id, change) => TICKETS.map((t) => (t.id === id ? { ...t, ...change } : t));
  assert.equal(evaluate(relabel('T-203', { queue: 'Bug' })).queue.right, 18);
  assert.equal(evaluate(relabel('T-203', { articles: ['H-04'] })).drafts.wrongArticle, 2);
  assert.equal(evaluate(relabel('T-202', { articles: ['H-12'] })).notSure.missedAnAnswer, 4);
  const noBilling = evaluate(TICKETS, ARTICLES.filter((a) => a.id !== 'H-12')); // the article behind a wrong draft and a right one is gone
  assert.equal(noBilling.notSure.missedAnAnswer, 4);
  assert.equal(noBilling.drafts.wrongArticle, 0);
  assert.equal(evaluate(TICKETS, ARTICLES, [{ q: 'How do I reset my password?', article: 'H-07' }]).questions.right, 0);
  assert.equal(evaluate(relabel('T-219', { blocked: false })).tickets.read, 20);
});

test('EV-05 cost uses the assumed prices and a rough token count', () => {
  assert.equal(tokenCount('one two three four five'), 7);
  assert.deepEqual(PRICE, { inputPerMillion: 0.5, outputPerMillion: 1.5 });
  const expected = ((m.tokens.input / 1e6) * PRICE.inputPerMillion + (m.tokens.output / 1e6) * PRICE.outputPerMillion) / 19 * 1000; // 19 tickets were read: the blocked one adds no tokens
  assert.ok(Math.abs(m.costPerThousandTickets - expected) < 0.0001);
  assert.ok(m.costPerThousandTickets < LIMITS.costPerThousandTickets);
});

test('EV-06 the limits fail the run when cost or time passes them, and pass inside them', () => {
  assert.deepEqual(limitProblems(m, 1), []);
  assert.match(limitProblems({ ...m, costPerThousandTickets: 1.5 }, 1).join('\n'), /cost per 1,000 tickets is \$1.5, over the \$1 limit/);
  assert.match(limitProblems(m, 80).join('\n'), /median time is 80 ms a ticket, over the 50 ms limit/);
});

test('EV-07 the measured time for the stand-in is a small positive number inside the limit', () => {
  const ms = measureLatency(5);
  assert.ok(ms >= 0 && ms < LIMITS.medianMillisecondsPerTicket, String(ms));
});

test('EV-08 the report names every measure and says the time is not a real-model time', () => {
  const text = report(m, 0.3);
  for (const w of ['Right outcome: 16 of 20', 'Queue right: 19 of 19', 'Missed an answer', 'Answered when no article fits: 1 of 6', 'Question search right: 10 of 10', 'not measured here']) assert.ok(text.includes(w), w);
});

test('EV-11 a blocked ticket adds no tokens and no cost, and a capitalised key term still counts as kept (both found in review)', () => {
  const without = evaluate(TICKETS.filter((t) => t.id !== 'T-219'));
  assert.deepEqual(m.tokens, without.tokens);
  assert.equal(m.costPerThousandTickets, without.costPerThousandTickets);
  const loud = TICKETS.map((t) => (t.id === 'T-203' ? { ...t, keyTerms: ['BILLING DATE'] } : t));
  assert.equal(evaluate(loud).summaries.keptKeyTerm, 19);
});

test('EV-09 the question set holds five answerable and five unanswerable questions', () => {
  assert.equal(QUESTIONS.filter((q) => q.article).length, 5);
  assert.equal(QUESTIONS.filter((q) => !q.article).length, 5);
});

test('EV-10 the case study and the proof numbers match the evaluation, and a wrong number or a missing row is caught', () => {
  assert.deepEqual(checkCaseStudy(caseStudy, m), []);
  assert.equal(proofRows(m).length, 11);
  assert.match(checkProofRows(caseStudy.replace('| 16 of 20 |', '| 18 of 20 |'), m, 'x').join('\n'), /"Tickets with the right outcome" says 18 of 20 but the evaluation gives 16 of 20/);
  assert.match(checkProofRows(caseStudy.replace('| Question search right | 10 of 10 |', ''), m, 'x').join('\n'), /"Question search right" is missing/);
  assert.match(checkCaseStudy(caseStudy.replace('## What Changed', '## Changes'), m).join('\n'), /"What Changed" is missing/);
});
