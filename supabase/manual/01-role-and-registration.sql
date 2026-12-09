-- STEP 1: registration policy, audit columns, and staff-only verification RPCs.
-- Shared DB constants live in private.synapse_registration_rules().
-- Keep synchronized with src/lib/registrationConfig.js and the submit-registration Edge Function.
BEGIN;
CREATE OR REPLACE FUNCTION private.synapse_registration_rules()
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path = ''
AS $ SELECT pg_catalog.jsonb_build_object('min_team_size', 4, 'max_team_size', 5, 'fee_per_person', 400); $;
REVOKE ALL ON FUNCTION private.synapse_registration_rules() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.registrations
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS fifth_member jsonb;

CREATE OR REPLACE FUNCTION public.create_synapse_registration(
  p_id uuid, p_team_name text, p_college_name text, p_leader_name text,
  p_leader_email text, p_leader_phone text, p_members jsonb,
  p_payment_transaction_id text, p_payment_screenshot_path text
)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
  v_number bigint; v_group bigint; v_letter text := ''; v_team_code text;
  v_registration public.registrations;
  v_min_team_size integer := (private.synapse_registration_rules()->>'min_team_size')::integer;
  v_max_team_size integer := (private.synapse_registration_rules()->>'max_team_size')::integer;
  v_emails text[]; v_email text;
BEGIN
  IF p_id IS NULL OR nullif(trim(p_team_name), '') IS NULL OR nullif(trim(p_college_name), '') IS NULL
     OR nullif(trim(p_leader_name), '') IS NULL OR nullif(trim(p_leader_email), '') IS NULL
     OR nullif(trim(p_leader_phone), '') IS NULL OR nullif(trim(p_payment_transaction_id), '') IS NULL
     OR nullif(trim(p_payment_screenshot_path), '') IS NULL THEN
    RAISE EXCEPTION 'Required registration details are missing';
  END IF;
  IF jsonb_typeof(p_members) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Participant details must be a JSON array';
  END IF;
  IF jsonb_array_length(p_members) NOT BETWEEN v_min_team_size AND v_max_team_size THEN
    RAISE EXCEPTION 'A team must contain % or % participants including the leader', v_min_team_size, v_max_team_size;
  END IF;
  SELECT array_agg(lower(trim(member->>'email'))) INTO v_emails
  FROM jsonb_array_elements(p_members) AS member;
  IF coalesce(array_length(v_emails, 1), 0) <> jsonb_array_length(p_members) OR EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_members) AS member
    WHERE nullif(trim(member->>'name'), '') IS NULL OR length(trim(member->>'name')) > 100
       OR nullif(trim(member->>'email'), '') IS NULL OR length(trim(member->>'email')) > 254
       OR trim(member->>'email') <> lower(trim(member->>'email'))
       OR trim(member->>'email') !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\\.[a-z0-9-]+)*\\.[a-z]{2,}
       OR nullif(trim(member->>'phone'), '') IS NULL
       OR nullif(trim(member->>'id_card_path'), '') IS NULL
       OR member->>'role' NOT IN ('leader', 'member')
  ) THEN RAISE EXCEPTION 'Every participant must have valid details and an ID proof'; END IF;
  IF (SELECT count(DISTINCT email) FROM unnest(v_emails) AS email) <> jsonb_array_length(p_members) THEN
    RAISE EXCEPTION 'Each participant must use a different email address';
  END IF;
  -- Serialize registrations sharing an email so concurrent requests cannot race past the global check.
  FOR v_email IN SELECT DISTINCT email FROM unnest(v_emails) AS email ORDER BY email LOOP
    PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_email, 0));
  END LOOP;
  IF EXISTS (
    SELECT 1
    FROM public.registrations r
    WHERE lower(trim(coalesce(r.leader_email, ''))) = ANY(v_emails)
       OR EXISTS (
         SELECT 1 FROM jsonb_array_elements(
           CASE WHEN jsonb_typeof(r.members) = 'array' THEN r.members ELSE '[]'::jsonb END
         ) AS existing_member
         WHERE lower(trim(coalesce(existing_member->>'email', ''))) = ANY(v_emails)
       )
  ) THEN
    RAISE EXCEPTION 'Email % is already registered', (
      SELECT email FROM unnest(v_emails) AS email
      WHERE EXISTS (
        SELECT 1 FROM public.registrations r
        WHERE lower(trim(coalesce(r.leader_email, ''))) = email
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(
               CASE WHEN jsonb_typeof(r.members) = 'array' THEN r.members ELSE '[]'::jsonb END
             ) AS existing_member
             WHERE lower(trim(coalesce(existing_member->>'email', ''))) = email
           )
      ) LIMIT 1
    );
  END IF;
  IF (SELECT count(*) FROM jsonb_array_elements(p_members) AS member WHERE member->>'role' = 'leader') <> 1
     OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p_members) AS member
       WHERE member->>'role' = 'leader' AND lower(trim(member->>'email')) = lower(trim(p_leader_email))) THEN
    RAISE EXCEPTION 'Registration must contain exactly one matching team leader';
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
    id, team_code, team_name, college_name, leader_name, leader_email, leader_phone,
    members, fifth_member, payment_transaction_id, payment_screenshot_path, status
  ) VALUES (
    p_id, v_team_code, trim(p_team_name), trim(p_college_name), trim(p_leader_name),
    lower(trim(p_leader_email)), trim(p_leader_phone), p_members,
    CASE WHEN jsonb_array_length(p_members) = 5 THEN p_members->4 ELSE NULL END,
    trim(p_payment_transaction_id), trim(p_payment_screenshot_path), 'pending'
  ) RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.approve_synapse_team(p_team_code text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
  v_registration public.registrations;
  v_min_team_size integer := (private.synapse_registration_rules()->>'min_team_size')::integer;
  v_max_team_size integer := (private.synapse_registration_rules()->>'max_team_size')::integer;
  v_emails text[];
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to approve registrations'; END IF;
  SELECT * INTO v_registration FROM public.registrations
  WHERE team_code = upper(trim(p_team_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  IF v_registration.status <> 'pending' THEN RAISE EXCEPTION 'Only pending teams can be approved'; END IF;
  IF jsonb_typeof(v_registration.members) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Participant details must be a JSON array';
  END IF;
  IF jsonb_array_length(v_registration.members) NOT BETWEEN v_min_team_size AND v_max_team_size THEN
    RAISE EXCEPTION 'A team must contain % or % participants', v_min_team_size, v_max_team_size;
  END IF;
  SELECT array_agg(lower(trim(member->>'email'))) INTO v_emails
  FROM jsonb_array_elements(v_registration.members) AS member;
  IF coalesce(array_length(v_emails, 1), 0) <> jsonb_array_length(p_members)
     OR (SELECT count(DISTINCT email) FROM unnest(v_emails) AS email) <> jsonb_array_length(p_members) THEN
    RAISE EXCEPTION 'Team participant emails must be present and unique';
  END IF;
  IF nullif(v_registration.payment_transaction_id, '') IS NULL
     OR nullif(v_registration.payment_screenshot_path, '') IS NULL THEN
    RAISE EXCEPTION 'Payment details are incomplete';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_registration.members) AS member
    WHERE nullif(trim(member->>'id_card_path'), '') IS NULL) THEN
    RAISE EXCEPTION 'One or more ID proofs are missing';
  END IF;
  INSERT INTO public.approved_teams(team_code, approved_by)
  VALUES (v_registration.team_code, auth.uid()) ON CONFLICT (team_code) DO NOTHING;
  UPDATE public.registrations SET status = 'approved', reviewed_by = auth.uid(),
    reviewed_at = now(), rejection_reason = NULL, updated_at = now()
  WHERE team_code = v_registration.team_code RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reject_synapse_team(p_team_code text, p_reason text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE v_registration public.registrations;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to reject registrations'; END IF;
  UPDATE public.registrations SET status = 'rejected',
    rejection_reason = nullif(left(trim(coalesce(p_reason, '')), 1000), ''),
    reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
  WHERE team_code = upper(trim(p_team_code)) AND status = 'pending'
  RETURNING * INTO v_registration;
  IF NOT FOUND THEN
    IF EXISTS (SELECT 1 FROM public.registrations WHERE team_code = upper(trim(p_team_code))) THEN
      RAISE EXCEPTION 'This team is not pending and cannot be rejected';
    END IF;
    RAISE EXCEPTION 'Registration not found';
  END IF;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_team_for_verification(p_team_code text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE v_registration public.registrations;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to view team verification details'; END IF;
  SELECT * INTO v_registration FROM public.registrations WHERE team_code = upper(trim(p_team_code));
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  RETURN v_registration;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_synapse_registration(uuid, text, text, text, text, text, jsonb, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_synapse_registration(uuid, text, text, text, text, text, jsonb, text, text) TO service_role;
REVOKE ALL ON FUNCTION public.approve_synapse_team(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_synapse_team(text) TO authenticated;
REVOKE ALL ON FUNCTION public.reject_synapse_team(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_team_for_verification(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_synapse_team(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_team_for_verification(text) TO authenticated;
COMMIT;

-- ROLLBACK: first restore old create/approve function bodies from rollback/01-restore-old-functions.sql,
-- then run:
-- DROP FUNCTION IF EXISTS public.reject_synapse_team(text, text);
-- DROP FUNCTION IF EXISTS public.get_team_for_verification(text);
-- DROP FUNCTION IF EXISTS private.synapse_registration_rules();
-- ALTER TABLE public.registrations DROP COLUMN IF EXISTS rejection_reason, DROP COLUMN IF EXISTS reviewed_by, DROP COLUMN IF EXISTS reviewed_at;

       OR nullif(trim(member->>'phone'), '') IS NULL
       OR nullif(trim(member->>'id_card_path'), '') IS NULL
       OR member->>'role' NOT IN ('leader', 'member')
  ) THEN RAISE EXCEPTION 'Every participant must have valid details and an ID proof'; END IF;
  IF (SELECT count(DISTINCT email) FROM unnest(v_emails) AS email) <> jsonb_array_length(p_members) THEN
    RAISE EXCEPTION 'Each participant must use a different email address';
  END IF;
  -- Serialize registrations sharing an email so concurrent requests cannot race past the global check.
  FOR v_email IN SELECT DISTINCT email FROM unnest(v_emails) AS email ORDER BY email LOOP
    PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_email, 0));
  END LOOP;
  IF EXISTS (
    SELECT 1
    FROM public.registrations r
    WHERE lower(trim(coalesce(r.leader_email, ''))) = ANY(v_emails)
       OR EXISTS (
         SELECT 1 FROM jsonb_array_elements(
           CASE WHEN jsonb_typeof(r.members) = 'array' THEN r.members ELSE '[]'::jsonb END
         ) AS existing_member
         WHERE lower(trim(coalesce(existing_member->>'email', ''))) = ANY(v_emails)
       )
  ) THEN
    RAISE EXCEPTION 'Email % is already registered', (
      SELECT email FROM unnest(v_emails) AS email
      WHERE EXISTS (
        SELECT 1 FROM public.registrations r
        WHERE lower(trim(coalesce(r.leader_email, ''))) = email
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(
               CASE WHEN jsonb_typeof(r.members) = 'array' THEN r.members ELSE '[]'::jsonb END
             ) AS existing_member
             WHERE lower(trim(coalesce(existing_member->>'email', ''))) = email
           )
      ) LIMIT 1
    );
  END IF;
  IF (SELECT count(*) FROM jsonb_array_elements(p_members) AS member WHERE member->>'role' = 'leader') <> 1
     OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p_members) AS member
       WHERE member->>'role' = 'leader' AND lower(trim(member->>'email')) = lower(trim(p_leader_email))) THEN
    RAISE EXCEPTION 'Registration must contain exactly one matching team leader';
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
    id, team_code, team_name, college_name, leader_name, leader_email, leader_phone,
    members, fifth_member, payment_transaction_id, payment_screenshot_path, status
  ) VALUES (
    p_id, v_team_code, trim(p_team_name), trim(p_college_name), trim(p_leader_name),
    lower(trim(p_leader_email)), trim(p_leader_phone), p_members,
    CASE WHEN jsonb_array_length(p_members) = 5 THEN p_members->4 ELSE NULL END,
    trim(p_payment_transaction_id), trim(p_payment_screenshot_path), 'pending'
  ) RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.approve_synapse_team(p_team_code text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
  v_registration public.registrations;
  v_min_team_size integer := (private.synapse_registration_rules()->>'min_team_size')::integer;
  v_max_team_size integer := (private.synapse_registration_rules()->>'max_team_size')::integer;
  v_emails text[];
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to approve registrations'; END IF;
  SELECT * INTO v_registration FROM public.registrations
  WHERE team_code = upper(trim(p_team_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  IF v_registration.status <> 'pending' THEN RAISE EXCEPTION 'Only pending teams can be approved'; END IF;
  IF jsonb_typeof(v_registration.members) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Participant details must be a JSON array';
  END IF;
  IF jsonb_array_length(v_registration.members) NOT BETWEEN v_min_team_size AND v_max_team_size THEN
    RAISE EXCEPTION 'A team must contain % or % participants', v_min_team_size, v_max_team_size;
  END IF;
  SELECT array_agg(lower(trim(member->>'email'))) INTO v_emails
  FROM jsonb_array_elements(v_registration.members) AS member;
  IF coalesce(array_length(v_emails, 1), 0) <> jsonb_array_length(p_members)
     OR (SELECT count(DISTINCT email) FROM unnest(v_emails) AS email) <> jsonb_array_length(p_members) THEN
    RAISE EXCEPTION 'Team participant emails must be present and unique';
  END IF;
  IF nullif(v_registration.payment_transaction_id, '') IS NULL
     OR nullif(v_registration.payment_screenshot_path, '') IS NULL THEN
    RAISE EXCEPTION 'Payment details are incomplete';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_registration.members) AS member
    WHERE nullif(trim(member->>'id_card_path'), '') IS NULL) THEN
    RAISE EXCEPTION 'One or more ID proofs are missing';
  END IF;
  INSERT INTO public.approved_teams(team_code, approved_by)
  VALUES (v_registration.team_code, auth.uid()) ON CONFLICT (team_code) DO NOTHING;
  UPDATE public.registrations SET status = 'approved', reviewed_by = auth.uid(),
    reviewed_at = now(), rejection_reason = NULL, updated_at = now()
  WHERE team_code = v_registration.team_code RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reject_synapse_team(p_team_code text, p_reason text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE v_registration public.registrations;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to reject registrations'; END IF;
  UPDATE public.registrations SET status = 'rejected',
    rejection_reason = nullif(left(trim(coalesce(p_reason, '')), 1000), ''),
    reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
  WHERE team_code = upper(trim(p_team_code)) AND status = 'pending'
  RETURNING * INTO v_registration;
  IF NOT FOUND THEN
    IF EXISTS (SELECT 1 FROM public.registrations WHERE team_code = upper(trim(p_team_code))) THEN
      RAISE EXCEPTION 'This team is not pending and cannot be rejected';
    END IF;
    RAISE EXCEPTION 'Registration not found';
  END IF;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_team_for_verification(p_team_code text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE v_registration public.registrations;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to view team verification details'; END IF;
  SELECT * INTO v_registration FROM public.registrations WHERE team_code = upper(trim(p_team_code));
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  RETURN v_registration;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_synapse_registration(uuid, text, text, text, text, text, jsonb, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_synapse_registration(uuid, text, text, text, text, text, jsonb, text, text) TO service_role;
REVOKE ALL ON FUNCTION public.approve_synapse_team(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_synapse_team(text) TO authenticated;
REVOKE ALL ON FUNCTION public.reject_synapse_team(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_team_for_verification(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_synapse_team(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_team_for_verification(text) TO authenticated;
COMMIT;

-- ROLLBACK: first restore old create/approve function bodies from rollback/01-restore-old-functions.sql,
-- then run:
-- DROP FUNCTION IF EXISTS public.reject_synapse_team(text, text);
-- DROP FUNCTION IF EXISTS public.get_team_for_verification(text);
-- DROP FUNCTION IF EXISTS private.synapse_registration_rules();
-- ALTER TABLE public.registrations DROP COLUMN IF EXISTS rejection_reason, DROP COLUMN IF EXISTS reviewed_by, DROP COLUMN IF EXISTS reviewed_at;

       OR nullif(trim(member->>'phone'), '') IS NULL
       OR nullif(trim(member->>'id_card_path'), '') IS NULL
       OR member->>'role' NOT IN ('leader', 'member')
  ) THEN RAISE EXCEPTION 'Every participant must have valid details and an ID proof'; END IF;
  IF (SELECT count(DISTINCT email) FROM unnest(v_emails) AS email) <> jsonb_array_length(p_members) THEN
    RAISE EXCEPTION 'Each participant must use a different email address';
  END IF;
  -- Serialize registrations sharing an email so concurrent requests cannot race past the global check.
  FOR v_email IN SELECT DISTINCT email FROM unnest(v_emails) AS email ORDER BY email LOOP
    PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_email, 0));
  END LOOP;
  IF EXISTS (
    SELECT 1
    FROM public.registrations r
    WHERE lower(trim(coalesce(r.leader_email, ''))) = ANY(v_emails)
       OR EXISTS (
         SELECT 1 FROM jsonb_array_elements(
           CASE WHEN jsonb_typeof(r.members) = 'array' THEN r.members ELSE '[]'::jsonb END
         ) AS existing_member
         WHERE lower(trim(coalesce(existing_member->>'email', ''))) = ANY(v_emails)
       )
  ) THEN
    RAISE EXCEPTION 'Email % is already registered', (
      SELECT email FROM unnest(v_emails) AS email
      WHERE EXISTS (
        SELECT 1 FROM public.registrations r
        WHERE lower(trim(coalesce(r.leader_email, ''))) = email
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(
               CASE WHEN jsonb_typeof(r.members) = 'array' THEN r.members ELSE '[]'::jsonb END
             ) AS existing_member
             WHERE lower(trim(coalesce(existing_member->>'email', ''))) = email
           )
      ) LIMIT 1
    );
  END IF;
  IF (SELECT count(*) FROM jsonb_array_elements(p_members) AS member WHERE member->>'role' = 'leader') <> 1
     OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p_members) AS member
       WHERE member->>'role' = 'leader' AND lower(trim(member->>'email')) = lower(trim(p_leader_email))) THEN
    RAISE EXCEPTION 'Registration must contain exactly one matching team leader';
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
    id, team_code, team_name, college_name, leader_name, leader_email, leader_phone,
    members, fifth_member, payment_transaction_id, payment_screenshot_path, status
  ) VALUES (
    p_id, v_team_code, trim(p_team_name), trim(p_college_name), trim(p_leader_name),
    lower(trim(p_leader_email)), trim(p_leader_phone), p_members,
    CASE WHEN jsonb_array_length(p_members) = 5 THEN p_members->4 ELSE NULL END,
    trim(p_payment_transaction_id), trim(p_payment_screenshot_path), 'pending'
  ) RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.approve_synapse_team(p_team_code text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
  v_registration public.registrations;
  v_min_team_size integer := (private.synapse_registration_rules()->>'min_team_size')::integer;
  v_max_team_size integer := (private.synapse_registration_rules()->>'max_team_size')::integer;
  v_emails text[];
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to approve registrations'; END IF;
  SELECT * INTO v_registration FROM public.registrations
  WHERE team_code = upper(trim(p_team_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  IF v_registration.status <> 'pending' THEN RAISE EXCEPTION 'Only pending teams can be approved'; END IF;
  IF jsonb_typeof(v_registration.members) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Participant details must be a JSON array';
  END IF;
  IF jsonb_array_length(v_registration.members) NOT BETWEEN v_min_team_size AND v_max_team_size THEN
    RAISE EXCEPTION 'A team must contain % or % participants', v_min_team_size, v_max_team_size;
  END IF;
  SELECT array_agg(lower(trim(member->>'email'))) INTO v_emails
  FROM jsonb_array_elements(v_registration.members) AS member;
  IF coalesce(array_length(v_emails, 1), 0) <> jsonb_array_length(p_members)
     OR (SELECT count(DISTINCT email) FROM unnest(v_emails) AS email) <> jsonb_array_length(p_members) THEN
    RAISE EXCEPTION 'Team participant emails must be present and unique';
  END IF;
  IF nullif(v_registration.payment_transaction_id, '') IS NULL
     OR nullif(v_registration.payment_screenshot_path, '') IS NULL THEN
    RAISE EXCEPTION 'Payment details are incomplete';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_registration.members) AS member
    WHERE nullif(trim(member->>'id_card_path'), '') IS NULL) THEN
    RAISE EXCEPTION 'One or more ID proofs are missing';
  END IF;
  INSERT INTO public.approved_teams(team_code, approved_by)
  VALUES (v_registration.team_code, auth.uid()) ON CONFLICT (team_code) DO NOTHING;
  UPDATE public.registrations SET status = 'approved', reviewed_by = auth.uid(),
    reviewed_at = now(), rejection_reason = NULL, updated_at = now()
  WHERE team_code = v_registration.team_code RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reject_synapse_team(p_team_code text, p_reason text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE v_registration public.registrations;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to reject registrations'; END IF;
  UPDATE public.registrations SET status = 'rejected',
    rejection_reason = nullif(left(trim(coalesce(p_reason, '')), 1000), ''),
    reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
  WHERE team_code = upper(trim(p_team_code)) AND status = 'pending'
  RETURNING * INTO v_registration;
  IF NOT FOUND THEN
    IF EXISTS (SELECT 1 FROM public.registrations WHERE team_code = upper(trim(p_team_code))) THEN
      RAISE EXCEPTION 'This team is not pending and cannot be rejected';
    END IF;
    RAISE EXCEPTION 'Registration not found';
  END IF;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_team_for_verification(p_team_code text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE v_registration public.registrations;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to view team verification details'; END IF;
  SELECT * INTO v_registration FROM public.registrations WHERE team_code = upper(trim(p_team_code));
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  RETURN v_registration;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_synapse_registration(uuid, text, text, text, text, text, jsonb, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_synapse_registration(uuid, text, text, text, text, text, jsonb, text, text) TO service_role;
REVOKE ALL ON FUNCTION public.approve_synapse_team(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_synapse_team(text) TO authenticated;
REVOKE ALL ON FUNCTION public.reject_synapse_team(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_team_for_verification(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_synapse_team(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_team_for_verification(text) TO authenticated;
COMMIT;

-- ROLLBACK: first restore old create/approve function bodies from rollback/01-restore-old-functions.sql,
-- then run:
-- DROP FUNCTION IF EXISTS public.reject_synapse_team(text, text);
-- DROP FUNCTION IF EXISTS public.get_team_for_verification(text);
-- DROP FUNCTION IF EXISTS private.synapse_registration_rules();
-- ALTER TABLE public.registrations DROP COLUMN IF EXISTS rejection_reason, DROP COLUMN IF EXISTS reviewed_by, DROP COLUMN IF EXISTS reviewed_at;

       OR nullif(trim(member->>'phone'), '') IS NULL
       OR nullif(trim(member->>'id_card_path'), '') IS NULL
       OR member->>'role' NOT IN ('leader', 'member')
  ) THEN RAISE EXCEPTION 'Every participant must have valid details and an ID proof'; END IF;
  IF (SELECT count(DISTINCT email) FROM unnest(v_emails) AS email) <> jsonb_array_length(p_members) THEN
    RAISE EXCEPTION 'Each participant must use a different email address';
  END IF;
  -- Serialize registrations sharing an email so concurrent requests cannot race past the global check.
  FOR v_email IN SELECT DISTINCT email FROM unnest(v_emails) AS email ORDER BY email LOOP
    PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_email, 0));
  END LOOP;
  IF EXISTS (
    SELECT 1
    FROM public.registrations r
    WHERE lower(trim(coalesce(r.leader_email, ''))) = ANY(v_emails)
       OR EXISTS (
         SELECT 1 FROM jsonb_array_elements(
           CASE WHEN jsonb_typeof(r.members) = 'array' THEN r.members ELSE '[]'::jsonb END
         ) AS existing_member
         WHERE lower(trim(coalesce(existing_member->>'email', ''))) = ANY(v_emails)
       )
  ) THEN
    RAISE EXCEPTION 'Email % is already registered', (
      SELECT email FROM unnest(v_emails) AS email
      WHERE EXISTS (
        SELECT 1 FROM public.registrations r
        WHERE lower(trim(coalesce(r.leader_email, ''))) = email
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(
               CASE WHEN jsonb_typeof(r.members) = 'array' THEN r.members ELSE '[]'::jsonb END
             ) AS existing_member
             WHERE lower(trim(coalesce(existing_member->>'email', ''))) = email
           )
      ) LIMIT 1
    );
  END IF;
  IF (SELECT count(*) FROM jsonb_array_elements(p_members) AS member WHERE member->>'role' = 'leader') <> 1
     OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p_members) AS member
       WHERE member->>'role' = 'leader' AND lower(trim(member->>'email')) = lower(trim(p_leader_email))) THEN
    RAISE EXCEPTION 'Registration must contain exactly one matching team leader';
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
    id, team_code, team_name, college_name, leader_name, leader_email, leader_phone,
    members, fifth_member, payment_transaction_id, payment_screenshot_path, status
  ) VALUES (
    p_id, v_team_code, trim(p_team_name), trim(p_college_name), trim(p_leader_name),
    lower(trim(p_leader_email)), trim(p_leader_phone), p_members,
    CASE WHEN jsonb_array_length(p_members) = 5 THEN p_members->4 ELSE NULL END,
    trim(p_payment_transaction_id), trim(p_payment_screenshot_path), 'pending'
  ) RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.approve_synapse_team(p_team_code text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
  v_registration public.registrations;
  v_min_team_size integer := (private.synapse_registration_rules()->>'min_team_size')::integer;
  v_max_team_size integer := (private.synapse_registration_rules()->>'max_team_size')::integer;
  v_emails text[];
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to approve registrations'; END IF;
  SELECT * INTO v_registration FROM public.registrations
  WHERE team_code = upper(trim(p_team_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  IF v_registration.status <> 'pending' THEN RAISE EXCEPTION 'Only pending teams can be approved'; END IF;
  IF jsonb_typeof(v_registration.members) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Participant details must be a JSON array';
  END IF;
  IF jsonb_array_length(v_registration.members) NOT BETWEEN v_min_team_size AND v_max_team_size THEN
    RAISE EXCEPTION 'A team must contain % or % participants', v_min_team_size, v_max_team_size;
  END IF;
  SELECT array_agg(lower(trim(member->>'email'))) INTO v_emails
  FROM jsonb_array_elements(v_registration.members) AS member;
  IF coalesce(array_length(v_emails, 1), 0) <> jsonb_array_length(p_members)
     OR (SELECT count(DISTINCT email) FROM unnest(v_emails) AS email) <> jsonb_array_length(p_members) THEN
    RAISE EXCEPTION 'Team participant emails must be present and unique';
  END IF;
  IF nullif(v_registration.payment_transaction_id, '') IS NULL
     OR nullif(v_registration.payment_screenshot_path, '') IS NULL THEN
    RAISE EXCEPTION 'Payment details are incomplete';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_registration.members) AS member
    WHERE nullif(trim(member->>'id_card_path'), '') IS NULL) THEN
    RAISE EXCEPTION 'One or more ID proofs are missing';
  END IF;
  INSERT INTO public.approved_teams(team_code, approved_by)
  VALUES (v_registration.team_code, auth.uid()) ON CONFLICT (team_code) DO NOTHING;
  UPDATE public.registrations SET status = 'approved', reviewed_by = auth.uid(),
    reviewed_at = now(), rejection_reason = NULL, updated_at = now()
  WHERE team_code = v_registration.team_code RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reject_synapse_team(p_team_code text, p_reason text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE v_registration public.registrations;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to reject registrations'; END IF;
  UPDATE public.registrations SET status = 'rejected',
    rejection_reason = nullif(left(trim(coalesce(p_reason, '')), 1000), ''),
    reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
  WHERE team_code = upper(trim(p_team_code)) AND status = 'pending'
  RETURNING * INTO v_registration;
  IF NOT FOUND THEN
    IF EXISTS (SELECT 1 FROM public.registrations WHERE team_code = upper(trim(p_team_code))) THEN
      RAISE EXCEPTION 'This team is not pending and cannot be rejected';
    END IF;
    RAISE EXCEPTION 'Registration not found';
  END IF;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_team_for_verification(p_team_code text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE v_registration public.registrations;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN RAISE EXCEPTION 'Not authorized to view team verification details'; END IF;
  SELECT * INTO v_registration FROM public.registrations WHERE team_code = upper(trim(p_team_code));
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  RETURN v_registration;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_synapse_registration(uuid, text, text, text, text, text, jsonb, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_synapse_registration(uuid, text, text, text, text, text, jsonb, text, text) TO service_role;
REVOKE ALL ON FUNCTION public.approve_synapse_team(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_synapse_team(text) TO authenticated;
REVOKE ALL ON FUNCTION public.reject_synapse_team(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_team_for_verification(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_synapse_team(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_team_for_verification(text) TO authenticated;
COMMIT;

-- ROLLBACK: first restore old create/approve function bodies from rollback/01-restore-old-functions.sql,
-- then run:
-- DROP FUNCTION IF EXISTS public.reject_synapse_team(text, text);
-- DROP FUNCTION IF EXISTS public.get_team_for_verification(text);
-- DROP FUNCTION IF EXISTS private.synapse_registration_rules();
-- ALTER TABLE public.registrations DROP COLUMN IF EXISTS rejection_reason, DROP COLUMN IF EXISTS reviewed_by, DROP COLUMN IF EXISTS reviewed_at;
