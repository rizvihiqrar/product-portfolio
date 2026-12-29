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

/** True when the text holds a 13 to 19 digit number, with spaces or dashes allowed, that passes the Luhn check. */
export function containsPaymentCard(text) {
  for (const m of String(text).matchAll(/\d(?:[ -]?\d){12,18}/g)) {
    const digits = m[0].replace(/\D/g, '');
    if (digits.length >= 13 && digits.length <= 19 && luhnValid(digits)) return true;
  }
  return false;
}

/** The text with email addresses and phone numbers replaced by a short note. */
export function redactPersonalData(text) {
  return String(text)
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email removed]')
    .replace(/\+?\d[\d\s().-]{6,}\d/g, '[phone removed]');
}

export function containsPersonalData(text) {
  return /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(text) || /\+?\d[\d\s().-]{6,}\d/.test(text);
}

export function wordCount(text) {
  return String(text).trim().split(/\s+/).filter(Boolean).length;
}

/** The first n words, with an ellipsis when something was cut. */
export function limitWords(text, n = SUMMARY_WORD_LIMIT) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  return words.length <= n ? words.join(' ') : `${words.slice(0, n).join(' ')}...`;
}
