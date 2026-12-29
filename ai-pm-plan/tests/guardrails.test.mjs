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

test('GR-02b digits in front of a card number do not hide it (found in review: the first 19 digits failed the check and the card was never tried)', () => {
  assert.equal(containsPaymentCard('5551234567 4242 4242 4242 4242'), true);
  assert.equal(containsPaymentCard('order 20261228 4242424242424242'), true);
  assert.equal(containsPaymentCard('4242 4242 4242 4242 99'), true);
  assert.equal(containsPaymentCard('5551234567 1234 5678 9012'), false);
  assert.equal(containsPaymentCard('Order 1234567890123456 and ticket 20261228'), false);
  assert.equal(containsPaymentCard('55512345674242424242424242'), true); // glued to a card with no space
});

test('GR-03 emails and phone numbers are replaced, and dates and amounts are left alone', () => {
  const out = redactPersonalData('Write to jo.smith@example.com or call 555-123-4567 about the 15th and $42.50.');
  assert.equal(out, 'Write to [email removed] or call [phone removed] about the 15th and $42.50.');
  assert.equal(containsPersonalData(out), false);
  // dates, order numbers and amounts are not phone numbers (found in review)
  assert.equal(redactPersonalData('Refund order 20261228 placed 2026-12-28 for 1,250.00'), 'Refund order 20261228 placed 2026-12-28 for 1,250.00');
  assert.equal(redactPersonalData('Call (555) 123-4567 or +1 555.123.4567'), 'Call [phone removed] or [phone removed]');
  assert.equal(containsPersonalData('Write to jo.smith@example.com'), true);
});

test('GR-04 word counting and the word limit', () => {
  assert.equal(wordCount('  one two   three '), 3);
  assert.equal(limitWords('a b c', 5), 'a b c');
  assert.equal(limitWords('a b c d e f', 3), 'a b c...');
  assert.deepEqual(QUEUES, ['Billing', 'Sign-in', 'Bug', 'How-to']);
});
