// Guardrails around the model: rules written as plain code, so each one can be tested without any model.
export const QUEUES = ['Billing', 'Sign-in', 'Bug', 'How-to'];
export const SUMMARY_WORD_LIMIT = 25;

/** The Luhn check that every real card number passes (and most random digit runs fail). */
export function luhnValid(digits) {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (double) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    double = !double;
  }
  return digits.length > 0 && sum % 10 === 0;
}

/** True when the text holds a 13 to 19 digit number, with single spaces or dashes between groups, that passes the Luhn check. Every run of whole digit groups is tried, so other digits in front of a card number (a phone number, an order number) do not hide it. A digit string that is not a card but passes the check by chance is blocked too: the cost is one ticket handled by hand. */
export function containsPaymentCard(text) {
  for (const m of String(text).matchAll(/\d+(?:[ -]\d+)*/g)) {
    const groups = m[0].split(/[ -]/);
    for (let from = 0; from < groups.length; from += 1) {
      let digits = '';
      for (let to = from; to < groups.length; to += 1) {
        digits += groups[to];
        if (digits.length > 19) break;
        if (digits.length >= 13 && luhnValid(digits)) return true;
      }
    }
    for (const g of groups) { // one long glued run: try every start point inside it
      for (let start = 0; g.length > 19 && start + 13 <= g.length; start += 1) {
        for (let len = 13; len <= 19 && start + len <= g.length; len += 1) if (luhnValid(g.slice(start, start + len))) return true;
      }
    }
  }
  return false;
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
// A phone number has a phone shape: an optional country code, then 3-3-4 digits with a space, dot, dash or brackets between the groups. Dates, order numbers and amounts do not have that shape.
const PHONE = /(?:\+\d{1,2}[\s.-]?)?(?:\(\d{3}\)\s?|\d{3}[\s.-])\d{3}[\s.-]\d{4}\b/g;

/** The text with email addresses and phone numbers replaced by a short note. */
export function redactPersonalData(text) {
  return String(text).replace(EMAIL, '[email removed]').replace(PHONE, '[phone removed]');
}

export function containsPersonalData(text) {
  return new RegExp(EMAIL.source).test(text) || new RegExp(PHONE.source).test(text);
}

export function wordCount(text) {
  return String(text).trim().split(/\s+/).filter(Boolean).length;
}

/** The first n words, with an ellipsis when something was cut. */
export function limitWords(text, n = SUMMARY_WORD_LIMIT) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  return words.length <= n ? words.join(' ') : `${words.slice(0, n).join(' ')}...`;
}
