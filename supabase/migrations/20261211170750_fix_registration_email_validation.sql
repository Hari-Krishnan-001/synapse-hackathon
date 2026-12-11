-- Fix participant email validation using a literal-dot character class.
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
       OR (item.participant->>'email') !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'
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

