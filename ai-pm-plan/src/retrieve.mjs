// Finds the help article that answers a question. Plain word matching weighted by how rare a word is, no model, so it is repeatable.
const STOP = new Set(['a', 'an', 'and', 'are', 'as', 'at', 'be', 'but', 'by', 'can', 'could', 'did', 'do', 'does', 'for', 'from', 'get', 'go', 'had', 'has', 'have', 'how', 'i', 'if', 'in', 'is', 'it', 'its', 'me', 'my', 'no', 'not', 'of', 'on', 'one', 'or', 'our', 'out', 'please', 'so', 'that', 'the', 'then', 'there', 'they', 'this', 'to', 'up', 'us', 'was', 'we', 'what', 'when', 'where', 'which', 'who', 'why', 'will', 'with', 'would', 'you', 'your', 'am', 'been', 'still', 'only', 'all', 'any', 'now']);

/** Lower-case words with the ends of plurals and -ing/-ed cut off, and small words dropped. */
export function tokens(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean).flatMap((w) => (w.includes('-') ? [w, ...w.split('-')] : [w]))
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => w.replace(/(?<=.{3})(ing|ed|es|s|e)$/, ''));
}

/** Every article scored against the question: the sum of the rarity weights of the words they share, words in the title counting double. */
export function retrieve(question, articles) {
  const docs = articles.map((a) => ({ a, body: new Set(tokens(a.body)), title: new Set(tokens(a.title)) }));
  const df = new Map();
  for (const d of docs) for (const t of new Set([...d.body, ...d.title])) df.set(t, (df.get(t) ?? 0) + 1);
  const idf = (t) => Math.log((docs.length + 1) / ((df.get(t) ?? 0) + 0.5));
  const q = [...new Set(tokens(question))];
  return docs.map((d) => {
    const matched = q.filter((t) => d.body.has(t) || d.title.has(t));
    const score = matched.reduce((s, t) => s + idf(t) * (d.title.has(t) ? 2 : 1), 0);
    return { id: d.a.id, title: d.a.title, score: Math.round(score * 100) / 100, matched };
  }).sort((x, y) => y.score - x.score || x.id.localeCompare(y.id));
}

/** The smallest score and the smallest number of shared words for an article to count as an answer. Below this the assistant says it is not sure. */
export const MIN_SCORE = 6.0;
export const MIN_SHARED_WORDS = 2;

/** The best article for a question, or null when none is close enough. */
export function bestArticle(question, articles) {
  const [top] = retrieve(question, articles);
  if (!top || top.score < MIN_SCORE || top.matched.length < MIN_SHARED_WORDS) return null;
  return articles.find((a) => a.id === top.id) ?? null;
}

/** Sentences of a text, cut at full stops, question marks and exclamation marks that are followed by a space. */
export function sentences(text) {
  return String(text).split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
}

/** The Q and A feature: the answer is the article's own first two sentences with the article named, or an honest "I do not know". */
export function answerQuestion(question, articles) {
  const article = bestArticle(question, articles);
  if (!article) return { status: 'not-sure', answer: null, source: null, message: 'I could not find a help article that answers this, so I will not guess.' };
  return { status: 'answered', answer: sentences(article.body).slice(0, 2).join(' '), source: { id: article.id, title: article.title } };
}
