import test from 'node:test';
import assert from 'node:assert/strict';
import { tokens, retrieve, bestArticle, answerQuestion, sentences, MIN_SCORE } from '../src/retrieve.mjs';
import { ARTICLES } from '../data/articles.mjs';

test('RT-01 tokens drops small words and treats charge, charged and charges as one word', () => {
  assert.deepEqual(tokens('How do I get the charges?'), ['charg']);
  assert.deepEqual(tokens('charged'), tokens('charge'));
  assert.ok(tokens('two-step sign-in').includes('two-step'));
});

test('RT-02 the right article comes first for a clear question, and every article is scored', () => {
  const ranked = retrieve('How do I reset my password?', ARTICLES);
  assert.equal(ranked.length, ARTICLES.length);
  assert.equal(ranked[0].id, 'H-01');
  assert.ok(ranked[0].score > ranked[1].score);
  assert.ok(ranked[0].matched.includes('password'));
});

test('RT-03 a clear question is answered with the article own sentences and the source named', () => {
  const r = answerQuestion('How do I invite a teammate to my account?', ARTICLES);
  assert.equal(r.status, 'answered');
  assert.deepEqual(r.source, { id: 'H-07', title: 'Invite a Teammate' });
  const article = ARTICLES.find((a) => a.id === 'H-07');
  for (const s of sentences(r.answer)) assert.ok(sentences(article.body).includes(s), `the answer sentence is not in the article: ${s}`);
});

test('RT-04 a question no article covers is not answered, and no source is given', () => {
  for (const q of ['What is the weather in Toronto today?', 'Can I change the colour theme to dark?', 'Why did my price go up?'.replace('price go up', 'logo look blue')]) {
    const r = answerQuestion(q, ARTICLES);
    assert.equal(r.status, 'not-sure', q);
    assert.equal(r.answer, null);
    assert.equal(r.source, null);
    assert.match(r.message, /will not guess/);
  }
});

test('RT-05 one shared word is not enough, and a score under the minimum is not an answer', () => {
  assert.equal(bestArticle('export', ARTICLES), null);
  const [top] = retrieve('The export button does nothing in Firefox', ARTICLES);
  assert.ok(top.score < MIN_SCORE);
  assert.equal(bestArticle('The export button does nothing in Firefox', ARTICLES), null);
  assert.equal(bestArticle('', ARTICLES), null);
});

test('RT-06 the same question always gives the same answer', () => {
  const q = 'Where do I download my report as a spreadsheet?';
  assert.deepEqual(answerQuestion(q, ARTICLES), answerQuestion(q, ARTICLES));
});
