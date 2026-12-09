-- STEP 3: least-privilege table grants. service_role is deliberately untouched.
BEGIN;
REVOKE ALL PRIVILEGES ON TABLE public.registrations, public.approved_teams, public.announcements,
  public.sponsors, public.mentors, public.staff_roles FROM anon, authenticated;
GRANT SELECT ON TABLE public.announcements, public.sponsors, public.mentors TO anon;
GRANT SELECT ON TABLE public.registrations, public.approved_teams, public.announcements,
  public.sponsors, public.mentors, public.staff_roles TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.announcements, public.sponsors, public.mentors, public.staff_roles TO authenticated;
COMMIT;

-- ROLLBACK (restores the broad grants that existed before; not recommended):
GRANT ALL PRIVILEGES ON TABLE public.registrations, public.approved_teams, public.announcements,
  public.sponsors, public.mentors, public.staff_roles TO anon, authenticated;
