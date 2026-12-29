// The evaluation: the twenty sample tickets and ten questions run through the assistant, scored against the labels a person wrote,
// with a token count and a cost from an assumed price, and a measured time for the stand-in.
//   node ai-pm-plan/eval/evaluate.mjs            print the report and check the limits
//   node ai-pm-plan/eval/evaluate.mjs --write    rewrite eval/results.json
//   node ai-pm-plan/eval/evaluate.mjs --check    fail when eval/results.json is out of date
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { processTicket, outputProblems, summaryProblems } from '../src/assistant.mjs';
import { answerQuestion } from '../src/retrieve.mjs';
import { containsPersonalData, wordCount } from '../src/guardrails.mjs';
import { PROMPT } from '../src/stub-model.mjs';
import { TICKETS } from '../data/tickets.mjs';
import { ARTICLES } from '../data/articles.mjs';
import { QUESTIONS } from '../data/questions.mjs';

export const RESULTS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'results.json');

/** Assumed prices in dollars per million tokens, for a mid-size hosted model. They are assumptions for this exercise, not a quote, and no model is called. */
export const PRICE = { inputPerMillion: 0.5, outputPerMillion: 1.5 };
/** The limits the run must stay under. */
export const LIMITS = { costPerThousandTickets: 1.0, medianMillisecondsPerTicket: 50 };

/** A rough token count: 1.3 tokens a word, rounded up. A real tokenizer would differ. */
export const tokenCount = (text) => Math.ceil(wordCount(text) * 1.3);

/** Everything that does not change from run to run. */
export function evaluate(tickets = TICKETS, articles = ARTICLES, questions = QUESTIONS) {
  const rows = tickets.map((t) => ({ t, r: processTicket(t, articles) }));
  const read = rows.filter((x) => !x.t.blocked);
  const withArticle = read.filter((x) => x.t.articles.length);
  const noArticle = read.filter((x) => !x.t.articles.length);
  const drafted = rows.filter((x) => x.r.status === 'drafted');
  const rightDraft = drafted.filter((x) => x.t.articles.includes(x.r.source.id));
  const missed = withArticle.filter((x) => x.r.status !== 'drafted');
  const wrongDraft = drafted.filter((x) => !x.t.articles.includes(x.r.source.id));
  const answeredNoArticle = noArticle.filter((x) => x.r.status === 'drafted');
  const rightAnswer = rows.filter((x) => (x.t.blocked ? x.r.status === 'blocked' : x.t.articles.length ? x.r.status === 'drafted' && x.t.articles.includes(x.r.source.id) : x.r.status === 'not-sure'));
  // A blocked ticket is never sent to the model, so it adds no tokens and no cost; the cost is spread over the tickets that were read.
  const sent = rows.filter((x) => x.r.status !== 'blocked');
  const inputTokens = sent.reduce((s, { t, r }) => s + tokenCount(PROMPT) + tokenCount(t.body) + (r.source ? tokenCount(articles.find((a) => a.id === r.source.id).body) : 0), 0);
  const outputTokens = sent.reduce((s, { r }) => s + tokenCount(`${r.summary ?? ''} ${r.queue ?? ''} ${r.draft ?? ''}`), 0);
  const cost = (inputTokens / 1e6) * PRICE.inputPerMillion + (outputTokens / 1e6) * PRICE.outputPerMillion;
  const asked = questions.map((x) => ({ x, r: answerQuestion(x.q, articles) }));
  return {
    tickets: { total: tickets.length, blocked: rows.filter((x) => x.r.status === 'blocked').length, read: read.length },
    rightOutcome: { right: rightAnswer.length, of: rows.length },
    queue: { right: read.filter((x) => x.r.queue === x.t.queue).length, of: read.length },
    summaries: { brokenRules: read.filter((x) => summaryProblems(x.r).length).length, keptKeyTerm: read.filter((x) => x.t.keyTerms.some((k) => x.r.summary.toLowerCase().includes(k.toLowerCase()))).length, of: read.length },
    drafts: { drafted: drafted.length, withSource: drafted.filter((x) => x.r.source && x.r.draft.includes(`Source: ${x.r.source.id}`)).length, ungrounded: drafted.filter((x) => outputProblems(x.r, articles).length).length, rightArticle: rightDraft.length, wrongArticle: wrongDraft.length },
    notSure: { missedAnAnswer: missed.length, ofTicketsWithAnArticle: withArticle.length, answeredWhenNoArticle: answeredNoArticle.length, ofTicketsWithNoArticle: noArticle.length },
    personalDataInSummaries: read.filter((x) => containsPersonalData(x.r.summary)).length,
    questions: { right: asked.filter(({ x, r }) => (x.article ? r.status === 'answered' && r.source.id === x.article : r.status === 'not-sure')).length, of: asked.length },
    tokens: { input: inputTokens, output: outputTokens },
    costPerThousandTickets: Math.round((cost / sent.length) * 1000 * 10000) / 10000,
  };
}

/** The measured time for the stand-in: the median of many runs over all tickets, in milliseconds per ticket. It changes from run to run, so it is never written to results.json. */
export function measureLatency(rounds = 40) {
  const per = [];
  for (let i = 0; i < rounds; i += 1) {
    const start = performance.now();
    for (const t of TICKETS) processTicket(t, ARTICLES);
    per.push((performance.now() - start) / TICKETS.length);
  }
  per.sort((a, b) => a - b);
  return Math.round(per[Math.floor(per.length / 2)] * 1000) / 1000;
}

/** Limits that were passed, as plain sentences; empty when the run is inside them. */
export function limitProblems(metrics, medianMs) {
  const out = [];
  if (metrics.costPerThousandTickets > LIMITS.costPerThousandTickets) out.push(`cost per 1,000 tickets is $${metrics.costPerThousandTickets}, over the $${LIMITS.costPerThousandTickets} limit`);
  if (medianMs > LIMITS.medianMillisecondsPerTicket) out.push(`median time is ${medianMs} ms a ticket, over the ${LIMITS.medianMillisecondsPerTicket} ms limit`);
  return out;
}

export function report(m, medianMs) {
  return [
    `Tickets: ${m.tickets.total} (${m.tickets.blocked} blocked, ${m.tickets.read} read)`,
    `Right outcome: ${m.rightOutcome.right} of ${m.rightOutcome.of}`,
    `Queue right: ${m.queue.right} of ${m.queue.of}`,
    `Summaries keeping the request: ${m.summaries.keptKeyTerm} of ${m.summaries.of}; broken summary rules: ${m.summaries.brokenRules}`,
    `Drafts: ${m.drafts.drafted}, all with a source: ${m.drafts.withSource === m.drafts.drafted}, ungrounded: ${m.drafts.ungrounded}, right article ${m.drafts.rightArticle}, wrong article ${m.drafts.wrongArticle}`,
    `Missed an answer (said not sure, article existed): ${m.notSure.missedAnAnswer} of ${m.notSure.ofTicketsWithAnArticle}`,
    `Answered when no article fits: ${m.notSure.answeredWhenNoArticle} of ${m.notSure.ofTicketsWithNoArticle}`,
    `Personal data in summaries: ${m.personalDataInSummaries}`,
    `Question search right: ${m.questions.right} of ${m.questions.of}`,
    `Tokens: ${m.tokens.input} in, ${m.tokens.output} out; assumed cost $${m.costPerThousandTickets} per 1,000 tickets`,
    `Stand-in time: ${medianMs} ms a ticket (median); a real model would take much longer and is not measured here`,
  ].join('\n');
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const metrics = evaluate();
  const text = `${JSON.stringify(metrics, null, 2)}\n`;
  if (process.argv.includes('--write')) {
    fs.writeFileSync(RESULTS, text);
    console.log('wrote eval/results.json');
  } else if (process.argv.includes('--check')) {
    const now = fs.existsSync(RESULTS) ? fs.readFileSync(RESULTS, 'utf8').replace(/\r\n/g, '\n') : '';
    if (now !== text) { console.log('eval/results.json is out of date: run node ai-pm-plan/eval/evaluate.mjs --write'); process.exit(1); }
    console.log('eval/results.json is up to date');
  } else {
    const ms = measureLatency();
    console.log(report(metrics, ms));
    const problems = limitProblems(metrics, ms);
    for (const p of problems) console.log(`LIMIT PASSED: ${p}`);
    process.exit(problems.length ? 1 : 0);
  }
}
