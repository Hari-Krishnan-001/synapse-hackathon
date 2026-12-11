-- SYNAPSE security and registration integrity hardening.
-- Coordinators may inspect one team through the get-team-verification Edge Function.
-- Admin-only operations remain protected by both RLS and SECURITY DEFINER checks.

CREATE TABLE IF NOT EXISTS private.registration_participant_emails (
  normalized_email text PRIMARY KEY,
  registration_id uuid NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE private.registration_participant_emails ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.registration_participant_emails FROM PUBLIC, anon, authenticated;

DO $$
DECLARE duplicate_email text;
BEGIN
  SELECT lower(btrim(participant->>'email'))
  INTO duplicate_email
  FROM public.registrations r
  CROSS JOIN LATERAL jsonb_array_elements(r.members) AS participant
  WHERE nullif(btrim(participant->>'email'), '') IS NOT NULL
  GROUP BY lower(btrim(participant->>'email'))
  HAVING count(*) > 1
  LIMIT 1;

  IF duplicate_email IS NOT NULL THEN
    RAISE EXCEPTION 'Existing registrations contain a duplicate participant email (%). Resolve it before applying this migration.', duplicate_email;
  END IF;
END;
$$;

INSERT INTO private.registration_participant_emails (normalized_email, registration_id)
SELECT lower(btrim(participant->>'email')), r.id
FROM public.registrations r
CROSS JOIN LATERAL jsonb_array_elements(r.members) AS participant
WHERE nullif(btrim(participant->>'email'), '') IS NOT NULL
ON CONFLICT (normalized_email) DO NOTHING;

ALTER TABLE public.registrations ADD COLUMN IF NOT EXISTS idempotency_key uuid;
CREATE UNIQUE INDEX IF NOT EXISTS registrations_idempotency_key_uidx
  ON public.registrations (idempotency_key);

DROP FUNCTION IF EXISTS public.create_synapse_registration(
  uuid, text, text, text, text, text, jsonb, text, text
);

CREATE OR REPLACE FUNCTION public.create_synapse_registration(
  p_id uuid,
  p_team_name text,
  p_college_name text,
  p_leader_name text,
  p_leader_email text,
  p_leader_phone text,
  p_members jsonb,
  p_payment_transaction_id text,
  p_payment_screenshot_path text,
  p_idempotency_key uuid
)
RETURNS public.registrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_number bigint;
  v_group bigint;
  v_letter text := '';
  v_team_code text;
  v_registration public.registrations;
BEGIN
  IF p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'An idempotency key is required';
  END IF;

  SELECT * INTO v_registration
  FROM public.registrations
  WHERE idempotency_key = p_idempotency_key;
  IF FOUND THEN RETURN v_registration; END IF;

  IF p_id IS NULL
     OR nullif(btrim(p_team_name), '') IS NULL
     OR nullif(btrim(p_college_name), '') IS NULL
     OR nullif(btrim(p_leader_name), '') IS NULL
     OR nullif(btrim(p_leader_email), '') IS NULL
     OR nullif(btrim(p_leader_phone), '') IS NULL
     OR nullif(btrim(p_payment_transaction_id), '') IS NULL
     OR nullif(btrim(p_payment_screenshot_path), '') IS NULL THEN
    RAISE EXCEPTION 'Required registration details are missing';
  END IF;

  IF jsonb_typeof(p_members) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_members) NOT BETWEEN 4 AND 5 THEN
    RAISE EXCEPTION 'A team must contain 4 or 5 participants including the leader';
  END IF;

  IF (SELECT count(*)
      FROM jsonb_array_elements(p_members) AS item(participant)
      WHERE item.participant->>'role' = 'leader') <> 1
     OR NOT EXISTS (
       SELECT 1
       FROM jsonb_array_elements(p_members) AS item(participant)
       WHERE item.participant->>'role' = 'leader'
         AND lower(btrim(item.participant->>'email')) = lower(btrim(p_leader_email))
         AND nullif(btrim(item.participant->>'id_card_path'), '') IS NOT NULL
     ) THEN
    RAISE EXCEPTION 'Registration must contain exactly one complete team leader';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_members) AS item(participant)
    WHERE nullif(btrim(item.participant->>'name'), '') IS NULL
       OR nullif(btrim(item.participant->>'email'), '') IS NULL
       OR nullif(btrim(item.participant->>'phone'), '') IS NULL
       OR nullif(btrim(item.participant->>'id_card_path'), '') IS NULL
       OR item.participant->>'role' NOT IN ('leader', 'member')
       OR (item.participant->>'email') !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
  ) THEN
    RAISE EXCEPTION 'Every participant must have valid contact details and an ID proof';
  END IF;

  IF (SELECT count(DISTINCT lower(btrim(item.participant->>'email')))
      FROM jsonb_array_elements(p_members) AS item(participant)) <> jsonb_array_length(p_members) THEN
    RAISE EXCEPTION 'Each participant must use a different email address';
  END IF;

  v_number := nextval('public.synapse_registration_number_seq');
  v_group := (v_number - 1) / 5;
  WHILE v_group >= 0 LOOP
    v_letter := chr(65 + (v_group % 26)::integer) || v_letter;
    v_group := (v_group / 26) - 1;
    EXIT WHEN v_group < 0;
  END LOOP;
  v_team_code := 'SYN-' || v_letter || lpad(v_number::text, 3, '0');

  INSERT INTO public.registrations (
    id, team_code, team_name, college_name, leader_name, leader_email,
    leader_phone, members, payment_transaction_id, payment_screenshot_path,
    status, idempotency_key
  ) VALUES (
    p_id, v_team_code, btrim(p_team_name), btrim(p_college_name),
    btrim(p_leader_name), lower(btrim(p_leader_email)), btrim(p_leader_phone),
    p_members, btrim(p_payment_transaction_id), btrim(p_payment_screenshot_path),
    'pending', p_idempotency_key
  )
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING * INTO v_registration;

  IF NOT FOUND THEN
    SELECT * INTO v_registration
    FROM public.registrations
    WHERE idempotency_key = p_idempotency_key;
    RETURN v_registration;
  END IF;

  BEGIN
    INSERT INTO private.registration_participant_emails (normalized_email, registration_id)
    SELECT lower(btrim(item.participant->>'email')), v_registration.id
    FROM jsonb_array_elements(p_members) AS item(participant);
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'One or more email addresses are already registered with another team'
      USING ERRCODE = '23505';
  END;

  RETURN v_registration;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_synapse_registration(
  uuid, text, text, text, text, text, jsonb, text, text, uuid
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_synapse_registration(
  uuid, text, text, text, text, text, jsonb, text, text, uuid
) TO service_role;

CREATE OR REPLACE FUNCTION public.approve_synapse_team(p_team_code text)
RETURNS public.registrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE v_registration public.registrations;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_admin() THEN
    RAISE EXCEPTION 'Only an administrator can approve registrations';
  END IF;

  SELECT * INTO v_registration
  FROM public.registrations
  WHERE team_code = upper(btrim(p_team_code))
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  IF v_registration.status = 'rejected' THEN
    RAISE EXCEPTION 'A rejected team cannot be approved';
  END IF;
  IF jsonb_array_length(v_registration.members) NOT BETWEEN 4 AND 5 THEN
    RAISE EXCEPTION 'A team must contain 4 or 5 participants including the leader';
  END IF;
  IF nullif(v_registration.payment_transaction_id, '') IS NULL
     OR nullif(v_registration.payment_screenshot_path, '') IS NULL THEN
    RAISE EXCEPTION 'Payment details are incomplete';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_registration.members) AS item(member)
    WHERE nullif(btrim(item.member->>'id_card_path'), '') IS NULL
  ) THEN
    RAISE EXCEPTION 'One or more ID proofs are missing';
  END IF;

  INSERT INTO public.approved_teams(team_code, approved_by)
  VALUES (v_registration.team_code, auth.uid())
  ON CONFLICT (team_code) DO NOTHING;

  UPDATE public.registrations
  SET status = 'approved', updated_at = now()
  WHERE team_code = v_registration.team_code
  RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reject_synapse_team(p_team_code text)
RETURNS public.registrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE v_registration public.registrations;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_admin() THEN
    RAISE EXCEPTION 'Only an administrator can reject registrations';
  END IF;
  IF nullif(btrim(p_team_code), '') IS NULL THEN
    RAISE EXCEPTION 'A team code is required';
  END IF;

  SELECT * INTO v_registration
  FROM public.registrations
  WHERE team_code = upper(btrim(p_team_code))
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  IF v_registration.status = 'approved' THEN
    RAISE EXCEPTION 'An approved team cannot be rejected';
  END IF;
  IF v_registration.status = 'rejected' THEN RETURN v_registration; END IF;

  UPDATE public.registrations
  SET status = 'rejected', updated_at = now()
  WHERE team_code = v_registration.team_code
  RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

REVOKE ALL ON FUNCTION public.approve_synapse_team(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reject_synapse_team(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_synapse_team(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reject_synapse_team(text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Staff can read registrations" ON public.registrations;
DROP POLICY IF EXISTS "Admins can read registrations" ON public.registrations;
CREATE POLICY "Admins can read registrations"
ON public.registrations FOR SELECT TO authenticated
USING ((SELECT private.is_synapse_admin()));

DROP POLICY IF EXISTS "Staff can read approved teams" ON public.approved_teams;
DROP POLICY IF EXISTS "Admins can read approved teams" ON public.approved_teams;
CREATE POLICY "Admins can read approved teams"
ON public.approved_teams FOR SELECT TO authenticated
USING ((SELECT private.is_synapse_admin()));

DROP POLICY IF EXISTS "Staff can read rejected teams" ON public.rejected_teams;
DROP POLICY IF EXISTS "Admins can read rejected teams" ON public.rejected_teams;
CREATE POLICY "Admins can read rejected teams"
ON public.rejected_teams FOR SELECT TO authenticated
USING ((SELECT private.is_synapse_admin()));

DROP POLICY IF EXISTS "Admins can insert site contact config" ON public.site_contact_config;
DROP POLICY IF EXISTS "Admins can update site contact config" ON public.site_contact_config;
DROP POLICY IF EXISTS "Admins can delete site contact config" ON public.site_contact_config;
CREATE POLICY "Admins can insert site contact config"
ON public.site_contact_config FOR INSERT TO authenticated
WITH CHECK ((SELECT private.is_synapse_admin()));
CREATE POLICY "Admins can update site contact config"
ON public.site_contact_config FOR UPDATE TO authenticated
USING ((SELECT private.is_synapse_admin()))
WITH CHECK ((SELECT private.is_synapse_admin()));
CREATE POLICY "Admins can delete site contact config"
ON public.site_contact_config FOR DELETE TO authenticated
USING ((SELECT private.is_synapse_admin()));

REVOKE ALL PRIVILEGES ON TABLE
  public.announcements, public.approved_teams, public.mentors, public.registrations,
  public.rejected_teams, public.site_contact_config, public.sponsors, public.staff_roles
FROM anon, authenticated;

GRANT SELECT ON TABLE
  public.announcements, public.mentors, public.sponsors, public.site_contact_config
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.announcements, public.mentors, public.sponsors, public.site_contact_config, public.staff_roles
TO authenticated;

GRANT SELECT ON TABLE
  public.registrations, public.approved_teams, public.rejected_teams
TO authenticated;

GRANT SELECT ON TABLE
  public.announcements, public.mentors, public.sponsors, public.site_contact_config
TO authenticated;

REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;

GRANT USAGE ON SCHEMA private TO authenticated;
REVOKE ALL ON FUNCTION private.is_synapse_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_synapse_admin() TO authenticated, service_role;
REVOKE ALL ON FUNCTION private.is_synapse_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_synapse_staff() TO authenticated, service_role;

DROP POLICY IF EXISTS "Staff can view registration documents" ON storage.objects;

DROP POLICY IF EXISTS "Synapse staff can upload public images" ON storage.objects;
DROP POLICY IF EXISTS "Synapse staff can delete public images" ON storage.objects;
CREATE POLICY "Admins can upload public images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'Image' AND (SELECT private.is_synapse_admin()));
CREATE POLICY "Admins can delete public images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'Image' AND (SELECT private.is_synapse_admin()));

DROP POLICY IF EXISTS "Synapse staff upload winners photos" ON storage.objects;
DROP POLICY IF EXISTS "Synapse staff delete winners photos" ON storage.objects;
DROP POLICY IF EXISTS "Synapse staff update winners photos" ON storage.objects;
CREATE POLICY "Admins upload winners photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_admin()));
CREATE POLICY "Admins delete winners photos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_admin()));
CREATE POLICY "Admins update winners photos"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_admin()))
WITH CHECK (bucket_id = 'synapse-winners' AND (SELECT private.is_synapse_admin()));

GRANT EXECUTE ON FUNCTION public.get_synapse_public_stats() TO anon, authenticated, service_role;
