// Parent PIN for the parent-only pages (parent.html dashboard and /parent/writing).
// 1 Dec 2026 security sweep: the server checks it (api/_lib/parent-pin.js); the page only
// remembers it on this device so a parent types it once. Same storage key as public/js/parent.js.
const KEY = 'ha_parent_pin';

export function getParentPin(): string {
  try { return localStorage.getItem(KEY) || ''; } catch { return ''; }
}
export function setParentPin(pin: string) {
  try { localStorage.setItem(KEY, pin.trim()); } catch { /* noop */ }
}
export function clearParentPin() {
  try { localStorage.removeItem(KEY); } catch { /* noop */ }
}

/** Thrown when the server refuses the PIN (missing, wrong, or not set up yet). */
export class ParentPinError extends Error {
  code: string;
  constructor(code: string) { super(code); this.name = 'ParentPinError'; this.code = code; }
}
