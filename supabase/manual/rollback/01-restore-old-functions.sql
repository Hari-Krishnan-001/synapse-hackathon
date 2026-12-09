-- ROLLBACK SUPPORT: restore the exact pre-change public registration functions.
-- These bodies were read from the live project before this branch was prepared.
CREATE OR REPLACE FUNCTION public.create_synapse_registration(
  p_id uuid, p_team_name text, p_college_name text, p_leader_name text,
  p_leader_email text, p_leader_phone text, p_members jsonb,
  p_payment_transaction_id text, p_payment_screenshot_path text
)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_number bigint; v_group bigint; v_letter text := ''; v_team_code text;
  v_registration public.registrations;
BEGIN
  IF p_id IS NULL OR nullif(trim(p_team_name), '') IS NULL OR nullif(trim(p_college_name), '') IS NULL
     OR nullif(trim(p_leader_name), '') IS NULL OR nullif(trim(p_leader_email), '') IS NULL
     OR nullif(trim(p_leader_phone), '') IS NULL OR nullif(trim(p_payment_transaction_id), '') IS NULL
     OR nullif(trim(p_payment_screenshot_path), '') IS NULL THEN
    RAISE EXCEPTION 'Required registration details are missing';
  END IF;
  IF jsonb_typeof(p_members) <> 'array' OR jsonb_array_length(p_members) NOT BETWEEN 3 AND 4 THEN
    RAISE EXCEPTION 'A team must contain 3 or 4 participants including the leader';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_members) member
    WHERE member->>'role' = 'leader' AND lower(member->>'email') = lower(trim(p_leader_email))
      AND nullif(trim(member->>'id_card_path'), '') IS NOT NULL
  ) THEN RAISE EXCEPTION 'Leader details and ID proof are incomplete'; END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_members) member
    WHERE nullif(trim(member->>'name'), '') IS NULL OR nullif(trim(member->>'email'), '') IS NULL
      OR nullif(trim(member->>'phone'), '') IS NULL OR nullif(trim(member->>'id_card_path'), '') IS NULL
      OR member->>'role' NOT IN ('leader','member')
  ) THEN RAISE EXCEPTION 'Every participant must have complete details and an ID proof'; END IF;
  IF (SELECT count(*) FROM jsonb_array_elements(p_members) member WHERE member->>'role'='leader') <> 1 THEN
    RAISE EXCEPTION 'A registration must contain exactly one team leader';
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
    leader_phone, members, payment_transaction_id, payment_screenshot_path, status
  ) VALUES (
    p_id, v_team_code, trim(p_team_name), trim(p_college_name), trim(p_leader_name),
    lower(trim(p_leader_email)), trim(p_leader_phone), p_members,
    trim(p_payment_transaction_id), trim(p_payment_screenshot_path), 'pending'
  ) RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

CREATE OR REPLACE FUNCTION public.approve_synapse_team(p_team_code text)
RETURNS public.registrations LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'private'
AS $function$
DECLARE v_registration public.registrations;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_synapse_staff() THEN
    RAISE EXCEPTION 'Not authorized to approve registrations';
  END IF;
  SELECT * INTO v_registration FROM public.registrations
  WHERE team_code = upper(trim(p_team_code)) FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  IF jsonb_array_length(v_registration.members) NOT BETWEEN 3 AND 4 THEN RAISE EXCEPTION 'Invalid team size'; END IF;
  IF nullif(v_registration.payment_transaction_id, '') IS NULL
     OR nullif(v_registration.payment_screenshot_path, '') IS NULL THEN
    RAISE EXCEPTION 'Payment details are incomplete';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_registration.members) member
    WHERE nullif(trim(member->>'id_card_path'), '') IS NULL) THEN
    RAISE EXCEPTION 'One or more ID proofs are missing';
  END IF;
  INSERT INTO public.approved_teams(team_code, approved_by)
  VALUES (v_registration.team_code, auth.uid()) ON CONFLICT (team_code) DO NOTHING;
  UPDATE public.registrations SET status = 'approved', updated_at = now()
  WHERE team_code = v_registration.team_code RETURNING * INTO v_registration;
  RETURN v_registration;
END;
$function$;

-- Remove new functions/columns only after restoring the old definitions above.
DROP FUNCTION IF EXISTS public.reject_synapse_team(text, text);
DROP FUNCTION IF EXISTS public.get_team_for_verification(text);
DROP FUNCTION IF EXISTS private.synapse_registration_rules();
ALTER TABLE public.registrations
  DROP COLUMN IF EXISTS rejection_reason,
  DROP COLUMN IF EXISTS reviewed_by,
  DROP COLUMN IF EXISTS reviewed_at,
  DROP COLUMN IF EXISTS fifth_member;
