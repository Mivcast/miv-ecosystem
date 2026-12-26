-- Repair backend access for existing market reports, consultations and department checks.
-- Browser grants, RLS policies, customer data and commercial access remain unchanged.
grant select, insert, update, delete on table public.user_progress to service_role;
do $$
begin
 if not (select relrowsecurity from pg_class where oid = 'public.user_progress'::regclass) then
  raise exception 'user_progress must retain RLS';
 end if;
 if not has_table_privilege('service_role', 'public.user_progress', 'SELECT,INSERT,UPDATE,DELETE') then
  raise exception 'Backend privileges were not restored';
 end if;
end $$;
