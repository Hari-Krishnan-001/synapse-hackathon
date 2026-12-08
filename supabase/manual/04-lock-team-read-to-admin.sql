-- STEP 4 — MUST BE RUN LAST, only after frontend and Edge Function deployment/verification.
-- Coordinators must use get_team_for_verification(p_team_code), not direct table SELECT.
BEGIN;
DROP POLICY IF EXISTS "Staff can read registrations" ON public.registrations;
DROP POLICY IF EXISTS "Staff can read approved teams" ON public.approved_teams;
CREATE POLICY "Admins can read registrations" ON public.registrations FOR SELECT TO authenticated
  USING ((SELECT private.is_synapse_admin()));
CREATE POLICY "Admins can read approved teams" ON public.approved_teams FOR SELECT TO authenticated
  USING ((SELECT private.is_synapse_admin()));
COMMIT;

-- ROLLBACK: restore coordinator/admin read access (only as a temporary recovery action).
BEGIN;
DROP POLICY IF EXISTS "Admins can read registrations" ON public.registrations;
DROP POLICY IF EXISTS "Admins can read approved teams" ON public.approved_teams;
CREATE POLICY "Staff can read registrations" ON public.registrations FOR SELECT TO authenticated USING (private.is_synapse_staff());
CREATE POLICY "Staff can read approved teams" ON public.approved_teams FOR SELECT TO authenticated USING (private.is_synapse_staff());
COMMIT;
