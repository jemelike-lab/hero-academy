-- v320 (1 Dec 2026 security sweep): parent-only database functions become server-only.
-- Before: ha_parent_dashboard, ha_create_directive and ha_deactivate_directive accepted anyone
-- holding the public site key, so anyone could read Nigel's progress or add a "note for
-- Ms. Humphrey" that api/mission/today.js puts into his warm-up prompt. The parent page now
-- calls them through /api/parent/directives, which checks PARENT_PIN.
--
-- APPLY ONLY AFTER: this PR is merged, the production deploy is Ready, and PARENT_PIN is set in
-- Vercel. Applied earlier, the old parent page loses its dashboard until the new code is live.
--
-- Undo:
--   grant execute on function public.ha_parent_dashboard(uuid), public.ha_create_directive(uuid, text, jsonb, text),
--     public.ha_deactivate_directive(uuid) to public, anon, authenticated;
revoke execute on function
  public.ha_parent_dashboard(uuid),
  public.ha_create_directive(uuid, text, jsonb, text),
  public.ha_deactivate_directive(uuid)
from public, anon, authenticated;
grant execute on function
  public.ha_parent_dashboard(uuid),
  public.ha_create_directive(uuid, text, jsonb, text),
  public.ha_deactivate_directive(uuid)
to service_role;
