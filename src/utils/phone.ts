/**
 * Normalizes a phone number to digits only.
 */
export const phoneDigits = (phone: string): string => phone.replace(/\D/g, '');

/**
 * Bidirectional phone number match. Handles country code vs local format:
 * - "+971 50 987 6543" matches "50 987 6543" (suffix of longer = shorter)
 * - Requires at least 7 digits in the shorter number to avoid false positives.
 */
export const phonesMatch = (a: string, b: string): boolean => {
  const da = phoneDigits(a);
  const db = phoneDigits(b);
  const min = Math.min(da.length, db.length);
  if (min < 7) return false;
  return da === db || da.endsWith(db) || db.endsWith(da);
};
