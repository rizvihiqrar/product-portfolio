import test from 'node:test';
import assert from 'node:assert/strict';
import { luhnValid, containsPaymentCard, redactPersonalData, containsPersonalData, wordCount, limitWords, QUEUES } from '../src/guardrails.mjs';

test('GR-01 the Luhn check accepts a valid test card number and rejects a one-digit change', () => {
  assert.equal(luhnValid('4242424242424242'), true);
  assert.equal(luhnValid('4242424242424243'), false);
  assert.equal(luhnValid(''), false);
});

test('GR-02 a card number is found with spaces or dashes, and ordinary numbers are not mistaken for one', () => {
  assert.equal(containsPaymentCard('card 4242 4242 4242 4242 expiry 08/28'), true);
  assert.equal(containsPaymentCard('4242-4242-4242-4242'), true);
  assert.equal(containsPaymentCard('Order 1234567890123456 was late'), false); // 16 digits, fails the Luhn check
  assert.equal(containsPaymentCard('Call 555-123-4567 today'), false);
  assert.equal(containsPaymentCard('Invoice 2026-12-28 total 4,200'), false);
});

test('GR-03 emails and phone numbers are replaced, and dates and amounts are left alone', () => {
  const out = redactPersonalData('Write to jo.smith@example.com or call 555-123-4567 about the 15th and $42.50.');
  assert.equal(out, 'Write to [email removed] or call [phone removed] about the 15th and $42.50.');
  assert.equal(containsPersonalData(out), false);
  assert.equal(containsPersonalData('Write to jo.smith@example.com'), true);
});

test('GR-04 word counting and the word limit', () => {
  assert.equal(wordCount('  one two   three '), 3);
  assert.equal(limitWords('a b c', 5), 'a b c');
  assert.equal(limitWords('a b c d e f', 3), 'a b c...');
  assert.deepEqual(QUEUES, ['Billing', 'Sign-in', 'Bug', 'How-to']);
});
