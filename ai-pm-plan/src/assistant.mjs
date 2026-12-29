// The whole assistant: one ticket in, one result out. The result never says "sent": only an agent's decision does that.
import { QUEUES, SUMMARY_WORD_LIMIT, containsPaymentCard, containsPersonalData, redactPersonalData, wordCount } from './guardrails.mjs';
import { bestArticle, sentences } from './retrieve.mjs';
import { classify, summarize } from './stub-model.mjs';

export const LOW_CONFIDENCE = 0.6;
const OPENING = 'Hello, thank you for getting in touch.';
const CLOSING = 'Please reply if this does not solve it.';

/** @returns {{status:'blocked'|'not-sure'|'drafted', summary:string|null, queue:string|null, confidence:number, lowConfidence:boolean, source:{id:string,title:string}|null, draft:string|null, notes:string[]}} */
export function processTicket(ticket, articles) {
  const body = ticket.body ?? '';
  if (containsPaymentCard(body)) {
    return { status: 'blocked', summary: null, queue: null, confidence: 0, lowConfidence: false, source: null, draft: null, notes: ['The ticket holds payment card details. It was not read and nothing was drafted.'] };
  }
  const summary = redactPersonalData(summarize(body));
  const { queue, confidence } = classify(body);
  const article = bestArticle(body, articles);
  const base = { summary, queue, confidence, lowConfidence: confidence < LOW_CONFIDENCE, notes: [] };
  if (!article) return { ...base, status: 'not-sure', source: null, draft: null, notes: ['No help article fits this ticket, so no reply was drafted.'] };
  const draft = [OPENING, ...sentences(article.body).slice(0, 2), `Source: ${article.id} ${article.title}.`, CLOSING].join(' ');
  return { ...base, status: 'drafted', source: { id: article.id, title: article.title }, draft };
}

/** Problems with a result's summary: too long, empty, or repeating an email address or phone number. */
export function summaryProblems(result) {
  const out = [];
  if (!result.summary || wordCount(result.summary.replace(/\.\.\.$/, '')) > SUMMARY_WORD_LIMIT) out.push(`the summary is over ${SUMMARY_WORD_LIMIT} words`);
  if (containsPersonalData(result.summary ?? '')) out.push('the summary repeats an email address or phone number');
  return out;
}

/** Problems with one result, as plain sentences; an empty list means every output rule holds. This is what the tests and the evaluation run on every ticket. */
export function outputProblems(result, articles) {
  const out = [];
  if (result.status === 'blocked') {
    if (result.summary !== null || result.draft !== null || result.queue !== null) out.push('a blocked ticket must have no summary, queue or draft');
    return out;
  }
  out.push(...summaryProblems(result));
  if (!QUEUES.includes(result.queue)) out.push('the queue is not one of the four');
  if (result.status === 'not-sure' && result.draft !== null) out.push('a not-sure ticket must have no draft');
  if (result.status === 'drafted') {
    const article = articles.find((a) => a.id === result.source?.id);
    if (!article) out.push('the draft names a source article that does not exist');
    else {
      const allowed = new Set([OPENING, CLOSING, `Source: ${article.id} ${article.title}.`, ...sentences(article.body)]);
      for (const s of sentences(result.draft)) if (!allowed.has(s)) out.push(`the draft says something the article does not: "${s.slice(0, 40)}"`);
    }
  }
  return out;
}

/** An agent's decision on a result. Only here can a reply become "sent", and only when the agent asks for it. Sending a draft the agent changed is a send with edited: true. */
export function applyDecision(result, action, { edited = false } = {}) {
  if (!['send', 'edit', 'discard'].includes(action)) throw new Error(`unknown action: ${action}`);
  if (action === 'send' && result.status !== 'drafted') throw new Error('there is no draft to send');
  return { action, sent: action === 'send', edited: action === 'edit' || (action === 'send' && edited), sourceShown: Boolean(result.source) };
}
