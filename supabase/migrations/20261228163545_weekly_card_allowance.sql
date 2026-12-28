-- One new digital card per account per calendar week (America/Sao_Paulo).
-- Previously selected cards stay accessible; paid rights and legacy gifts remain intact.
create table if not exists public.weekly_card_grants (
 user_id uuid not null references auth.users(id) on delete cascade,
 period_start date not null,
 item_id text not null check (length(item_id) between 2 and 140),
 claimed_at timestamptz not null default now(),
 primary key(user_id,period_start), unique(user_id,item_id)
);
alter table public.weekly_card_grants enable row level security;
revoke all on public.weekly_card_grants from public,anon,authenticated;
grant select on public.weekly_card_grants to authenticated;
grant all on public.weekly_card_grants to service_role;
create policy weekly_card_read_own on public.weekly_card_grants for select to authenticated using(user_id=(select auth.uid()));
create or replace function public.weekly_card_access(p_user_id uuid,p_item_id text default null,p_consume boolean default false)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare week_start date; selected text; allowed boolean:=false; items jsonb;
begin
 if p_user_id is null then raise exception 'User required'; end if;
 week_start:=pg_catalog.date_trunc('week',now() at time zone 'America/Sao_Paulo')::date;
 if p_consume then perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('miv-weekly-card:'||p_user_id::text,0)); end if;
 select item_id into selected from public.weekly_card_grants where user_id=p_user_id and period_start=week_start;
 if p_item_id is not null then
  select exists(select 1 from public.weekly_card_grants where user_id=p_user_id and item_id=p_item_id) into allowed;
  if not allowed and selected is null and p_consume then
   insert into public.weekly_card_grants(user_id,period_start,item_id) values(p_user_id,week_start,p_item_id);
   allowed:=true;selected:=p_item_id;
  end if;
 end if;
 select coalesce(jsonb_agg(item_id),'[]'::jsonb) into items from public.weekly_card_grants where user_id=p_user_id;
 return jsonb_build_object('allowed',allowed,'items',items,'remaining',case when selected is null then 1 else 0 end,'current_item',selected,'next_reset_at',((week_start+7)::timestamp at time zone 'America/Sao_Paulo'));
end $$;
revoke all on function public.weekly_card_access(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.weekly_card_access(uuid,text,boolean) to service_role;

create or replace function public.diagnosis_access(p_user_id uuid,p_point_id text default null,p_consume boolean default false)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare policy public.diagnosis_rules%rowtype; plan text; free_ids jsonb; paid_ids jsonb; paid_points jsonb;
 card text; allowed boolean:=false; weekly jsonb;
begin
 if p_user_id is null then raise exception 'User required';end if;
 if p_point_id is not null then
  select card_id into card from public.diagnosis_points where point_id=p_point_id;
  if card is null then raise exception 'Unknown diagnosis point';end if;
 end if;
 select * into strict policy from public.diagnosis_rules where id='global';
 select s.plan into plan from public.user_subscriptions s where s.user_id=p_user_id and s.status='active' and (s.current_period_end is null or s.current_period_end>now()) order by s.created_at desc limit 1;
 plan:=coalesce(plan,'free');
 select coalesce(jsonb_agg(point_id),'[]'::jsonb) into free_ids from public.diagnosis_unlocks where user_id=p_user_id;
 select coalesce(jsonb_agg(c.card_id),'[]'::jsonb) into paid_ids from (
  select distinct p.card_id from public.diagnosis_points p join public.user_purchases b on b.item_id='diagnosis:'||p.card_id and b.user_id=p_user_id and b.status='paid' and b.item_type='card'
  union select c.target_id from public.commerce_products c where c.fulfillment_kind='bundle' and c.active and c.price_cents=0
  union select substring(g.item_id from 11) from public.weekly_card_grants g where g.user_id=p_user_id and g.item_id like 'diagnosis:%'
 ) c;
 select coalesce(jsonb_agg(distinct q.point_id),'[]'::jsonb) into paid_points from (select c.target_id as point_id from public.commerce_products c where c.fulfillment_kind='point' and ((c.active and c.price_cents=0) or exists(select 1 from public.user_purchases p where p.user_id=p_user_id and p.item_id=c.item_id and p.item_type='card' and p.status='paid')) union select substring(g.item_id from 10) from public.weekly_card_grants g where g.user_id=p_user_id and g.item_id like 'solution:%') q;
 allowed:=p_point_id is not null and (plan in ('pro','premium') or free_ids ? p_point_id or paid_ids ? card or paid_points ? p_point_id);
 weekly:=public.weekly_card_access(p_user_id,case when card is not null then 'diagnosis:'||card else null end,p_consume and not allowed);
 if p_point_id is not null and not allowed and (weekly->>'allowed')::boolean then
  paid_ids:=paid_ids||jsonb_build_array(card);allowed:=true;
 end if;
 return jsonb_build_object('allowed',allowed,'plan',plan,'free_points',free_ids,'paid_cards',paid_ids,'paid_points',paid_points,'free_remaining',(weekly->>'remaining')::integer,'free_period','weekly','next_reset_at',weekly->'next_reset_at','card_price_cents',policy.card_price_cents,'mark_allowed',case when plan='premium' then policy.premium_mark_enabled when plan='pro' then policy.pro_mark_enabled else false end);
end $$;
revoke all on function public.diagnosis_access(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.diagnosis_access(uuid,text,boolean) to service_role;
