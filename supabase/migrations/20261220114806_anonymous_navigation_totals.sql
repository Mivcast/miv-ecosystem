create table public.navigation_totals (
 day date not null, event text not null check(event in ('page_view','department_open','card_click','section_open','filter_use','report_export','example_open')),
 target text not null check(length(target)<=160), count bigint not null default 0 check(count>=0),
 primary key(day,event,target)
);
alter table public.navigation_totals enable row level security;
revoke all on public.navigation_totals from public,anon,authenticated;
revoke all on public.navigation_totals from service_role;
grant select,insert,update on public.navigation_totals to service_role;
create function public.increment_navigation_totals(p_events jsonb) returns void language plpgsql security invoker set search_path=public as $$
begin
 if jsonb_typeof(p_events)<>'array' or jsonb_array_length(p_events)>20 then raise exception 'invalid aggregate batch';end if;
 insert into public.navigation_totals(day,event,target,count)
 select (now() at time zone 'America/Sao_Paulo')::date,x.event,x.target,count(*) from jsonb_to_recordset(p_events) as x(event text,target text)
 group by x.event,x.target
 on conflict(day,event,target) do update set count=navigation_totals.count+excluded.count;
end;$$;
revoke all on function public.increment_navigation_totals(jsonb) from public,anon,authenticated;
grant execute on function public.increment_navigation_totals(jsonb) to service_role;
