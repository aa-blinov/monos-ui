/**
 * A rough strength score for PasswordField when the host brings none: 0 (empty
 * or trivially guessable) to 4. It rewards length first, then a mix of kinds,
 * and marks down the patterns people reach for. It is a hint for the person
 * typing, not a security check; a host with a real estimator (zxcvbn, a server
 * policy) passes its own `score`. Internal.
 */

// The handful that top every leaked list. A password built on one of them is
// weak however long the tail.
const COMMON = [
  'password',
  'passw0rd',
  'qwerty',
  'letmein',
  'welcome',
  'admin',
  'iloveyou',
  'monkey',
  'dragon',
  'abc123',
  '123456',
  '111111',
  'football',
  'baseball',
  'sunshine',
  'princess',
];

const SEQUENCES = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** True when `text` holds a run of `length` letters or digits in keyboard or alphabet order, either way. */
function hasSequence(text, length = 4) {
  const lower = text.toLowerCase();
  for (const line of SEQUENCES) {
    const both = [line, [...line].reverse().join('')];
    for (const order of both) {
      for (let start = 0; start + length <= order.length; start += 1) {
        if (lower.includes(order.slice(start, start + length))) return true;
      }
    }
  }
  return false;
}

/** The kinds of character in `text`: lower case, upper case, digits and the rest. */
export function characterKinds(text) {
  let kinds = 0;
  if (/\p{Ll}/u.test(text)) kinds += 1;
  if (/\p{Lu}/u.test(text)) kinds += 1;
  if (/\p{N}/u.test(text)) kinds += 1;
  if (/[^\p{L}\p{N}]/u.test(text)) kinds += 1;
  return kinds;
}

export function passwordStrength(password) {
  const text = String(password ?? '');
  if (!text) return 0;
  // Characters, not UTF-16 units, so a password in another script counts fairly.
  const length = [...text].length;
  let score = 0;
  if (length >= 8) score += 1;
  if (length >= 12) score += 1;
  if (length >= 16) score += 1;
  const kinds = characterKinds(text);
  if (kinds >= 3) score += 1;
  if (kinds === 4 && length >= 10) score += 1;

  const lower = text.toLowerCase();
  if (COMMON.some((word) => lower.includes(word))) score = Math.min(score, 1);
  if (/(.)\1\1/u.test(text)) score -= 1;
  if (hasSequence(text)) score -= 1;
  if (new Set(text).size <= 2) score = 0;
  if (length < 8) score = Math.min(score, 1);
  return Math.max(0, Math.min(4, score));
}
