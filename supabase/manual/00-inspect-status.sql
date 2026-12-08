-- READ ONLY: inspect the current CHECK constraint before editing status-related logic.
SELECT conname, pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid = 'public.registrations'::regclass AND contype = 'c'
ORDER BY conname;
