-- First-access identification is distinct from permission to send marketing.
create table public.first_access_contacts (
 id uuid primary key,
 phone text not null unique check (phone ~ '^[0-9]{10,15}$'),
 name text not null check (length(name) between 2 and 100),
 niche text not null check (length(niche) between 3 and 100),
 fingerprint text not null,
 created_at timestamptz not null default now()
);
alter table public.first_access_contacts enable row level security;
revoke all on public.first_access_contacts from public, anon, authenticated;
grant select, insert, update on public.first_access_contacts to service_role;
create index first_access_contacts_rate on public.first_access_contacts(fingerprint,created_at);

create function public.capture_first_access_contact(
 p_request_id uuid, p_phone text, p_name text, p_niche text,
 p_consent_version text, p_consent_text text, p_opt_in boolean, p_fingerprint text
) returns text language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(p_fingerprint,0));
 if exists(select 1 from public.first_access_contacts where id=p_request_id) then return 'saved'; end if;
 if (select count(*) from public.first_access_contacts where fingerprint=p_fingerprint and created_at>now()-interval '1 hour')>=5 then return 'limited'; end if;
 insert into public.first_access_contacts(id,phone,name,niche,fingerprint)
 values(p_request_id,p_phone,p_name,p_niche,p_fingerprint)
 on conflict(phone) do update set name=excluded.name,niche=excluded.niche;
 if p_opt_in then
  insert into public.marketing_leads(id,phone,name,niche,consent_version,consent_text,fingerprint)
  values(p_request_id,p_phone,p_name,p_niche,p_consent_version,p_consent_text,p_fingerprint)
  on conflict(phone) do update set name=excluded.name,niche=excluded.niche,
    consent_version=excluded.consent_version,consent_text=excluded.consent_text,
    consented_at=now(),status='active',withdrawn_at=null;
 end if;
 return 'saved';
end;
$$;
revoke all on function public.capture_first_access_contact(uuid,text,text,text,text,text,boolean,text) from public,anon,authenticated;
grant execute on function public.capture_first_access_contact(uuid,text,text,text,text,text,boolean,text) to service_role;
-- Additive migration: reverting application code may leave these restricted records intact.
