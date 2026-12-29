// A stand-in for the language model: fixed rules, so the same ticket always gives the same answer and nothing is sent anywhere.
// A real model would replace summarize() and classify(); the checks around it (guardrails.mjs, assistant.mjs) would stay.
import { QUEUES, SUMMARY_WORD_LIMIT, limitWords, wordCount } from './guardrails.mjs';
import { sentences, tokens } from './retrieve.mjs';

/** The instruction a real model would be given. It is shown on the prototype so a reader sees what the stand-in imitates. */
export const PROMPT = `You help a support agent. Read the ticket and answer in this exact form:
1. Summary: at most ${SUMMARY_WORD_LIMIT} words, keeping what the customer is asking for. Do not repeat an email address or phone number.
2. Queue: exactly one of ${QUEUES.join(', ')}.
3. Draft reply: use only the help article you are given, and name it. If no article is given, say you are not sure.`;

const CUES = ['please', 'how', 'where', 'can', 'want', 'need', 'cannot', 'error', 'wrong', 'locked', 'charged', 'never', 'nothing', 'refund', 'change', 'why', 'keeps', 'spins', 'shows', 'does', 'forgot', 'invite', 'add', 'turn'];
const GREETING = /^(hello|hi|hey|dear team)[,!.]?\s+/i;

/** A short summary: the sentences that sound most like a request, in their original order, cut to the word limit. */
export function summarize(body) {
  const list = sentences(String(body).replace(GREETING, ''));
  const scored = list.map((s, i) => ({ s, i, score: tokens(s).filter((t) => CUES.includes(t)).length }));
  const chosen = [];
  let words = 0;
  for (const item of [...scored].sort((a, b) => b.score - a.score || a.i - b.i)) {
    const n = wordCount(item.s);
    if (chosen.length && words + n > SUMMARY_WORD_LIMIT) continue;
    chosen.push(item);
    words += n;
    if (words >= SUMMARY_WORD_LIMIT) break;
  }
  const text = limitWords(chosen.sort((a, b) => a.i - b.i).map((c) => c.s).join(' '));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const LEXICON = {
  Billing: ['charge', 'charged', 'invoice', 'refund', 'bill', 'billing', 'price', 'money', 'plan', 'annual', 'card', 'payment', 'pay', 'upgrade'],
  'Sign-in': ['password', 'locked', 'sign-in', 'sign', 'login', 'two-step', 'code', 'sso', 'single', 'reset', 'unlock', 'authenticator'],
  Bug: ['error', 'spin', 'nothing', 'broken', 'wrong', 'crash', 'fails', 'button', 'update', 'dashboard', 'load', 'bug', 'slow'],
  'How-to': ['how', 'where', 'invite', 'add', 'download', 'colour', 'theme', 'teammate', 'spreadsheet', 'access', 'customise'],
};
const WEIGHT = { nothing: 2, error: 2, spin: 2, wrong: 1.5, refund: 2, invoice: 2, billing: 2, charge: 2, charged: 2, password: 2, locked: 2, 'two-step': 2, sso: 2, single: 2, how: 1, where: 1 };

/** The queue with the most matching words, and how sure the stand-in is (0 to 1). No match at all gives How-to with confidence 0. */
export function classify(body) {
  const t = new Set(tokens(body).concat(String(body).toLowerCase().split(/[^a-z-]+/)));
  const scores = Object.fromEntries(QUEUES.map((q) => [q, LEXICON[q].reduce((s, w) => s + (t.has(w) || t.has(w.replace(/(?<=.{3})(ing|ed|es|s|e)$/, '')) ? (WEIGHT[w] ?? 1) : 0), 0)]));
  const ranked = [...QUEUES].sort((a, b) => scores[b] - scores[a]);
  const [top, second] = ranked;
  const total = scores[top] + scores[second];
  return { queue: scores[top] === 0 ? 'How-to' : top, confidence: scores[top] === 0 ? 0 : Math.round((scores[top] / total) * 100) / 100 };
}
