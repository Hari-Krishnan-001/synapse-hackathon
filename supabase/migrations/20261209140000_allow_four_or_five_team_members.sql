CREATE OR REPLACE FUNCTION public.create_synapse_registration(
  p_id uuid,
  p_team_name text,
  p_college_name text,
  p_leader_name text,
  p_leader_email text,
  p_leader_phone text,
  p_members jsonb,
  p_payment_transaction_id text,
  p_payment_screenshot_path text
)
RETURNS public.registrations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_number bigint;
  v_group bigint;
  v_letter text := '';
  v_team_code text;
  v_registration public.registrations;
BEGIN
  IF p_id IS NULL
     OR nullif(trim(p_team_name), '') IS NULL
     OR nullif(trim(p_college_name), '') IS NULL
     OR nullif(trim(p_leader_name), '') IS NULL
     OR nullif(trim(p_leader_email), '') IS NULL
     OR nullif(trim(p_leader_phone), '') IS NULL
     OR nullif(trim(p_payment_transaction_id), '') IS NULL
     OR nullif(trim(p_payment_screenshot_path), '') IS NULL THEN
    RAISE EXCEPTION 'Required registration details are missing';
  END IF;

  IF jsonb_typeof(p_members) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Participant data must be a JSON array';
  END IF;
  IF jsonb_array_length(p_members) NOT BETWEEN 4 AND 5 THEN
    RAISE EXCEPTION 'A team must contain 4 or 5 participants including the leader';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_members) AS participant
    WHERE participant->>'role' = 'leader'
      AND lower(participant->>'email') = lower(trim(p_leader_email))
      AND nullif(trim(participant->>'id_card_path'), '') IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Leader details and ID proof are incomplete';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_members) AS participant
    WHERE nullif(trim(participant->>'name'), '') IS NULL
       OR nullif(trim(participant->>'email'), '') IS NULL
       OR nullif(trim(participant->>'phone'), '') IS NULL
       OR nullif(trim(participant->>'id_card_path'), '') IS NULL
       OR participant->>'role' NOT IN ('leader', 'member')
  ) THEN
    RAISE EXCEPTION 'Every participant must have complete details and an ID proof';
  END IF;

  IF (SELECT count(*) FROM jsonb_array_elements(p_members) AS participant WHERE participant->>'role' = 'leader') <> 1 THEN
    RAISE EXCEPTION 'A registration must contain exactly one team leader';
  END IF;

  IF (SELECT count(DISTINCT lower(trim(participant->>'email'))) FROM jsonb_array_elements(p_members) AS participant) <> jsonb_array_length(p_members) THEN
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
    leader_phone, members, payment_transaction_id, payment_screenshot_path, status
  ) VALUES (
    p_id, v_team_code, trim(p_team_name), trim(p_college_name),
    trim(p_leader_name), lower(trim(p_leader_email)), trim(p_leader_phone),
    p_members, trim(p_payment_transaction_id), trim(p_payment_screenshot_path), 'pending'
  ) RETURNING * INTO v_registration;

  RETURN v_registration;
END;
$function$;
