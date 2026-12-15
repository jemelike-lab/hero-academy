// Parent PIN check for the parent-only routes (parent dashboard, notes for Ms. Humphrey,
// writing review). 1 Dec 2026 security sweep: those pages used to be gated only by a
// #josh / #bianca hash, and their database functions accepted anyone with the public key.
//
// Env: PARENT_PIN (at least 6 characters). Without it the parent routes answer 503, so a
// missing setting fails closed instead of opening the page.
import { createHash, timingSafeEqual } from 'node:crypto';

const MIN_LEN = 6;
const sha = (s) => createHash('sha256').update(String(s), 'utf8').digest();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Returns null when the request carries the right PIN, otherwise { status, error }.
 * Wrong PINs wait ~0.8 s before answering, to slow down guessing.
 */
export async function parentPinError(req) {
  const expected = String(process.env.PARENT_PIN || '').trim();
  if (expected.length < MIN_LEN) return { status: 503, error: 'parent_pin_not_set' };
  const given = String(req.headers?.['x-parent-pin'] || '').trim();
  if (!given) return { status: 401, error: 'parent_pin_required' };
  const ok = timingSafeEqual(sha(given), sha(expected));
  if (ok) return null;
  await sleep(800);
  return { status: 401, error: 'parent_pin_wrong' };
}
