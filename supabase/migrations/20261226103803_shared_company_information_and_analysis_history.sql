-- Additive extension of the existing company profile, never a competing company database.
alter table public.company_profiles add column if not exists information jsonb not null default '{}'::jsonb;
alter table public.company_profiles add column if not exists information_revision integer not null default 0;
grant select,insert,update on public.companies,public.company_profiles to service_role;
grant select,insert on public.user_reports to service_role;

create table if not exists public.analysis_runs (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 company_id uuid references public.companies(id) on delete set null,
 item_id text not null, kind text not null check(kind in ('market','consultation')),
 niche text not null, title text not null, report jsonb not null,
 context jsonb not null default '{}'::jsonb,
 methodology_version text not null default '1',created_at timestamptz not null default now(),
 legacy_progress_id uuid unique references public.user_progress(id) on delete set null
);
create index if not exists analysis_runs_owner_context on public.analysis_runs(user_id,company_id,item_id,created_at desc);
alter table public.analysis_runs enable row level security;
revoke all on public.analysis_runs from anon,authenticated;
grant select,insert,delete on public.analysis_runs to service_role;
create policy "Read own analysis runs in linked companies" on public.analysis_runs for select to authenticated
 using ((select auth.uid())=user_id and (company_id is null or exists(select 1 from public.company_users c where c.company_id=analysis_runs.company_id and c.user_id=(select auth.uid()))));

create or replace function public.save_company_information(
 p_user_id uuid,p_company_id uuid,p_revision integer,p_company_updated_at timestamptz,p_profile_updated_at timestamptz,
 p_company_patch jsonb,p_profile_patch jsonb,p_information jsonb
) returns jsonb language plpgsql security invoker set search_path=public as $$
declare c public.companies; p public.company_profiles; d public.user_progress; patched public.company_profiles; stamp timestamptz:=clock_timestamp();
begin
 if p_company_id is null then
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text||':company-information',0));
  select * into d from public.user_progress where user_id=p_user_id and progress_type='company-information-v1' and item_id='personal' for update;
  if coalesce((d.data->>'revision')::integer,0)<>p_revision or d.updated_at is distinct from p_profile_updated_at then return jsonb_build_object('conflict',true); end if;
  insert into public.user_progress(user_id,company_id,progress_type,item_id,data,updated_at)
   values(p_user_id,null,'company-information-v1','personal',jsonb_build_object('revision',p_revision+1,'fields',coalesce(d.data->'fields','{}'::jsonb)||p_information),stamp)
   on conflict(user_id,progress_type,item_id) do update set data=excluded.data,updated_at=excluded.updated_at;
  return jsonb_build_object('saved',true);
 end if;
 if not exists(select 1 from public.company_users where user_id=p_user_id and company_id=p_company_id) then raise exception 'Company membership required'; end if;
 select * into c from public.companies where id=p_company_id for update;
 insert into public.company_profiles(company_id) values(p_company_id) on conflict do nothing;
 select * into p from public.company_profiles where company_id=p_company_id for update;
 if p.information_revision<>p_revision or c.updated_at is distinct from p_company_updated_at or p.updated_at is distinct from p_profile_updated_at then return jsonb_build_object('conflict',true); end if;
 update public.companies set name=case when p_company_patch?'name' then p_company_patch->>'name' else name end,
 city=case when p_company_patch?'city' then p_company_patch->>'city' else city end,
 state=case when p_company_patch?'state' then p_company_patch->>'state' else state end,updated_at=stamp where id=p_company_id;
 patched:=jsonb_populate_record(p,p_profile_patch);
 update public.company_profiles set owner_name=patched.owner_name,business_type=patched.business_type,service_area=patched.service_area,
 products_services=patched.products_services,target_audience=patched.target_audience,average_ticket=patched.average_ticket,team_size=patched.team_size,
 differentials=patched.differentials,current_goals=patched.current_goals,main_difficulties=patched.main_difficulties,current_channels=patched.current_channels,other_info=patched.other_info,
 information=information||p_information,information_revision=information_revision+1,updated_at=stamp where company_id=p_company_id;
 return jsonb_build_object('saved',true);
end $$;
revoke all on function public.save_company_information(uuid,uuid,integer,timestamptz,timestamptz,jsonb,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.save_company_information(uuid,uuid,integer,timestamptz,timestamptz,jsonb,jsonb,jsonb) to service_role;

create or replace function public.record_analysis_run(
 p_user_id uuid,p_company_id uuid,p_niche text,p_item_id text,p_kind text,p_report jsonb,p_context jsonb,
 p_progress_type text,p_progress_item text,p_progress_data jsonb,p_run_id uuid default null
) returns jsonb language plpgsql security invoker set search_path=public as $$
declare run_id uuid:=coalesce(p_run_id,gen_random_uuid()); output jsonb; prior public.analysis_runs;
begin
 if p_company_id is not null and not exists(select 1 from public.company_users where user_id=p_user_id and company_id=p_company_id) then raise exception 'Company membership required'; end if;
 if p_progress_type not in ('market-research-v1','card-consultation-v1') then raise exception 'Unsupported analysis type'; end if;
 select * into prior from public.analysis_runs where id=run_id;
 if found then
  if prior.user_id<>p_user_id then raise exception 'Invalid execution'; end if;
  return jsonb_build_object('id',run_id,'report',prior.report);
 end if;
 output:=p_report||jsonb_build_object('run_id',run_id);
 insert into public.analysis_runs(id,user_id,company_id,item_id,kind,niche,title,report,context,methodology_version)
 values(run_id,p_user_id,p_company_id,p_item_id,p_kind,p_niche,coalesce(p_report->>'title','Análise empresarial'),output,coalesce(p_context,'{}'),coalesce(p_report->>'revision','1'));
 insert into public.user_reports(user_id,company_id,client_id,name,status,meta)
 values(p_user_id,p_company_id,run_id::text,coalesce(p_report->>'title','Análise empresarial'),'Concluído',jsonb_build_object('analysis_run_id',run_id,'analysis_kind',p_kind,'sourceItemId',p_item_id,'niche',p_niche));
 insert into public.user_progress(user_id,company_id,progress_type,item_id,data,updated_at)
 values(p_user_id,p_company_id,p_progress_type,p_progress_item,p_progress_data||jsonb_build_object('report',output),clock_timestamp())
 on conflict(user_id,progress_type,item_id) do update set data=excluded.data,updated_at=excluded.updated_at;
 return jsonb_build_object('id',run_id,'report',output);
end $$;
revoke all on function public.record_analysis_run(uuid,uuid,text,text,text,jsonb,jsonb,text,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.record_analysis_run(uuid,uuid,text,text,text,jsonb,jsonb,text,text,jsonb,uuid) to service_role;

-- Preserve the currently available legacy results. Past overwritten versions cannot be reconstructed.
insert into public.analysis_runs(user_id,company_id,item_id,kind,niche,title,report,context,methodology_version,created_at,legacy_progress_id)
select user_id,company_id,case when progress_type='market-research-v1' then 'diagnosis:mercado' else data->>'item_id' end,
 case when progress_type='market-research-v1' then 'market' else 'consultation' end,
 coalesce(nullif(data->'report'->>'niche',''),nullif(data->>'niche',''),'Atividade não registrada'),
 coalesce(data->'report'->>'title',data->>'title','Análise empresarial'),data->'report','{}'::jsonb,'legacy',updated_at,id
from public.user_progress where progress_type in ('market-research-v1','card-consultation-v1') and jsonb_typeof(data->'report')='object'
 and (progress_type='market-research-v1' or data->>'item_id' is not null)
on conflict(legacy_progress_id) do nothing;
insert into public.user_reports(user_id,company_id,client_id,name,status,meta,created_at)
select user_id,company_id,id::text,title,'Concluído',jsonb_build_object('analysis_run_id',id,'analysis_kind',kind,'sourceItemId',item_id,'niche',niche,'imported_legacy',true),created_at
from public.analysis_runs where legacy_progress_id is not null on conflict(user_id,client_id) do nothing;
update public.user_progress p set data=jsonb_set(p.data,'{report,run_id}',to_jsonb(r.id::text),true)
from public.analysis_runs r where r.legacy_progress_id=p.id and not (p.data->'report'?'run_id');
