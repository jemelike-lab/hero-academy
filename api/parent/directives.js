/**
 * Hero Academy — parent dashboard and "notes for Ms. Humphrey", behind the parent PIN.
 *
 * 1 Dec 2026 security sweep: parent.html used to call ha_parent_dashboard,
 * ha_create_directive and ha_deactivate_directive straight from the browser with the
 * public key, so anyone could read Nigel's progress or add a note that the AI teacher
 * works into his warm-up. Those functions are now server-only (migration
 * v320-parent-pin.sql); this route checks the parent PIN and calls them with the
 * service key.
 *
 * POST /api/parent/directives   header x-parent-pin
 *   { action: 'dashboard' }
 *   { action: 'create', type, payload, by }
 *   { action: 'deactivate', id }
 *
 * Env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PARENT_PIN.
 */
import { parentPinError } from '../_lib/parent-pin.js';

const NIGEL_ID = '2e0e51c5-f120-4152-8aa1-041eeecc8165';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// The directive types parent.html offers (and api/parent/reply.js writes).
const TYPES = ['note_for_humphrey', 'focus_skill', 'skip_zone_today', 'request_quest_category'];
const PARENTS = ['josh', 'bianca'];

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}

async function rpc(fn, args) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(args),
  });
  if (!r.ok) {
    const t = await r.text().catch(() => '');
    throw new Error(`${fn} ${r.status}: ${t.slice(0, 160)}`);
  }
  return r.status === 204 ? null : r.json().catch(() => null);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(500).json({ error: 'not_configured' });
  const denied = await parentPinError(req);
  if (denied) return res.status(denied.status).json({ error: denied.error });

  const b = readBody(req);
  try {
    if (b.action === 'dashboard') {
      return res.status(200).json(await rpc('ha_parent_dashboard', { p_child_id: NIGEL_ID }));
    }
    if (b.action === 'create') {
      const type = String(b.type || '');
      if (!TYPES.includes(type)) return res.status(400).json({ error: 'bad_type' });
      const payload = b.payload && typeof b.payload === 'object' && !Array.isArray(b.payload) ? b.payload : null;
      if (!payload || JSON.stringify(payload).length > 1000) return res.status(400).json({ error: 'bad_payload' });
      if (type === 'note_for_humphrey') {
        const text = String(payload.text || '').trim();
        if (!text) return res.status(400).json({ error: 'empty_note' });
        payload.text = text.slice(0, 300);
      }
      const by = PARENTS.includes(String(b.by || '')) ? String(b.by) : 'parent';
      const row = await rpc('ha_create_directive', { p_child_id: NIGEL_ID, p_directive_type: type, p_payload: payload, p_created_by: by });
      return res.status(200).json({ ok: true, directive: row });
    }
    if (b.action === 'deactivate') {
      const id = String(b.id || '');
      if (!UUID_RE.test(id)) return res.status(400).json({ error: 'bad_id' });
      await rpc('ha_deactivate_directive', { p_directive_id: id });
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: 'bad_action' });
  } catch (err) {
    return res.status(502).json({ error: 'parent_rpc_failed', detail: String(err?.message || err).slice(0, 200) });
  }
}
