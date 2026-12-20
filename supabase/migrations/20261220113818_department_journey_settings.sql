-- Additive shared navigation settings. Existing accounts, plans and progress are preserved.
create table public.department_settings (
 id text primary key check(id='global'),
 revision integer not null default 1 check(revision>0),
 document jsonb not null default '{}'::jsonb check(jsonb_typeof(document)='object'),
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id) on delete set null
);
alter table public.department_settings enable row level security;
revoke all on public.department_settings from public,anon,authenticated;
grant select,update on public.department_settings to service_role;
insert into public.department_settings(id) values('global');
-- Progress uses existing user_progress rows with progress_type='department-v2'; no previous rows are rewritten.
