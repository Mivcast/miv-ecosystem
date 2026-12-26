-- Functional checks use synthetic reserved-domain fixtures and roll back every row.
begin;
do $$
declare u uuid:=gen_random_uuid(); outsider uuid:=gen_random_uuid(); company uuid; c public.companies; p public.company_profiles; saved jsonb; stale jsonb; snapshot jsonb; second jsonb; run uuid:=gen_random_uuid();
begin
 insert into auth.users(id,email,raw_user_meta_data) values(u,'fixture+'||u::text||'@example.invalid','{}'::jsonb);
 perform set_config('request.jwt.claim.sub',u::text,true);
 company:=public.create_company('Empresa fictícia de validação','Serviços',null,'Cidade exemplo','SP');
 select * into c from public.companies where id=company;select * into p from public.company_profiles where company_id=company;
 saved:=public.save_company_information(u,company,0,c.updated_at,p.updated_at,'{}','{"average_ticket":0,"business_type":"SaaS"}',jsonb_build_object('budget',jsonb_build_object('status','unknown','value',null)));
 if saved->>'saved'<>'true' then raise exception 'Company information not saved'; end if;
 if (select average_ticket from public.company_profiles where company_id=company)<>0 then raise exception 'Zero was lost';end if;
 stale:=public.save_company_information(u,company,0,c.updated_at,p.updated_at,'{}','{"average_ticket":999}','{}');
 if stale->>'conflict'<>'true' then raise exception 'Concurrent edit was not rejected';end if;
 begin
  perform public.save_company_information(outsider,company,0,c.updated_at,p.updated_at,'{}','{}','{}');
  raise exception 'Missing membership must fail';
 exception when others then if sqlerrm not like '%membership%' then raise;end if;end;
 snapshot:=public.record_analysis_run(u,company,'Serviços','diagnosis:mercado','market','{"title":"Relatório fictício","revision":2,"summary":"original"}','{}','market-research-v1','fixture-report','{}',run);
 second:=public.record_analysis_run(u,company,'Serviços','diagnosis:mercado','market','{"title":"Substituição indevida","summary":"changed"}','{}','market-research-v1','fixture-report','{}',run);
 if second->'report'->>'summary'<>'original' then raise exception 'Existing snapshot was overwritten';end if;
 if (select count(*) from public.user_reports where user_id=u and client_id=run::text)<>1 then raise exception 'Central index missing or duplicated';end if;
 if (select data->'report'->>'run_id' from public.user_progress where user_id=u and progress_type='market-research-v1' and item_id='fixture-report')<>run::text then raise exception 'Latest report link missing';end if;
 saved:=public.save_company_information(u,null,0,null,null,'{}','{}','{"stage":{"status":"known","value":"Somente uma ideia"}}');
 if saved->>'saved'<>'true' then raise exception 'An idea without a company must be supported';end if;
 if has_table_privilege('anon','public.analysis_runs','SELECT') or has_table_privilege('authenticated','public.analysis_runs','SELECT') then raise exception 'Raw reports must only be returned by the authorized API';end if;
 if has_function_privilege('authenticated','public.record_analysis_run(uuid,uuid,text,text,text,jsonb,jsonb,text,text,jsonb,uuid)','EXECUTE') then raise exception 'Browser may not forge generated reports';end if;
end $$;
rollback;
select 'Company context, conflict protection, immutable history and Central index passed; fixtures rolled back' as validation;
