const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const service=require('../private/market-report-service.cjs'),handler=require('../api/diagnoses.js');
const uid='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
const source='https://www.ibge.gov.br/pesquisa-fixture',ctx={niche:'Moda feminina',region:'Brasil',focus:'',company_id:null};
const now=new Date('2026-12-01T12:00:00Z');
function fixture(){
 const object={observations:[{text:'A pesquisa mostra crescimento do comércio no período observado.',source_url:source}],statistics:[{metric:'Crescimento do comércio',value:'8,5%',period:'2025',scope:'Brasil, comércio; cenário fictício de teste',published_at:'2026-02-01',source_url:source}],opportunities:['Testar uma seleção menor antes de ampliar o estoque.'],risks:['Confrontar o custo de aquisição com a margem efetiva.'],actions:['Conversar com compradores sobre os motivos de escolha.'],projections:[],scenarios:[{horizon:'Próximos meses',scenario:'Base',text:'A procura pode se manter se o orçamento das famílias permitir.',conditions:'Estabilidade do consumo e oferta adequada ao público.'}],gaps:[],decision_analysis:{reading:'Os sinais justificam um teste pequeno antes da ampliação.',favorable:['Demanda identificada no segmento pesquisado.'],conditions:['Confirmar procura e margem no canal escolhido.'],reconsider:['Rever a oferta se o custo de servir inviabilizar a margem.']}};
 const metadata={groundingChunks:[{web:{uri:source,title:'IBGE · publicação demonstrativa'}}],groundingSupports:[{segment:{text:'A pesquisa mostra crescimento do comércio no período observado. Crescimento do comércio: 8,5% em 2025.'},groundingChunkIndices:[0]}],webSearchQueries:['moda feminina comércio dados setor']};
 return {object,metadata,sources:[{index:0,url:source,provider_url:source,title:'IBGE',domain:'www.ibge.gov.br'}]};
}
async function run(input={},options={}){
 const env={...process.env},old=global.fetch,calls=[];Object.assign(process.env,{SUPABASE_URL:'https://qa.invalid',SUPABASE_PUBLISHABLE_KEY:'fixture',SUPABASE_SECRET_KEY:'fixture',GEMINI_API_KEY:'fixture-only'});
 let releaseFirst;const firstGate=new Promise(resolve=>releaseFirst=resolve);let used=options.used||0,usageExists=!!options.used,report=null,providerCalls=0;const f=fixture();if(options.noSources)f.metadata.groundingChunks=[];
 global.fetch=async(url,opt={})=>{calls.push({url,opt});let data=[];let status=200;
  if(url.includes('/auth/v1/user'))data={id:uid};
  else if(url.includes('/rpc/record_analysis_run')){const v=JSON.parse(opt.body);report={...v.p_report,run_id:'33333333-3333-4333-8333-333333333333'};data={id:report.run_id,report};}
  else if(url.includes('/user_niche_profiles?'))data=options.canonical?[{niche:options.canonical,revision:1}]:[];
  else if(url.includes('/company_users?'))data=options.member?[{company_id:other}]:[];
  else if(url.includes('/rpc/diagnosis_access'))data={plan:options.free?'free':'pro',free_points:options.freePoints||[],paid_points:[],paid_cards:options.purchase?['mercado']:[]};
  else if(url.includes('/user_subscriptions?'))data=options.free?[]:[{plan:'pro',current_period_end:'2099-01-01T00:00:00Z'}];
  else if(url.includes('/subscription_plans?'))data=[{mark_monthly_limit:80}];
  else if(url.includes('/mark_ai_settings?'))data=[{model_name:'model-fixture'}];
  else if(url.includes('/mark_ai_usage?')){
   if(opt.method){const v=JSON.parse(opt.body);used=v.interactions;usageExists=true;data=[v];}else data=usageExists?[{interactions:used}]:[];
  }else if(url.includes('/user_progress?')){
   if(opt.method){const v=JSON.parse(opt.body);if(v.progress_type==='market-research-v1')report=v.data.report;data=[v];}
   else if(url.includes('progress_type=eq.market-research-lock-v1'))data=options.locked?[{data:{expires_at:Date.now()+60000},updated_at:new Date().toISOString()}]:[];
   else data=options.saved?[{data:{report:options.saved}}]:[];
  }else if(url.includes('generativelanguage.googleapis.com')){
   const call=++providerCalls;if(options.parallelProbe&&call===1)await firstGate;if(options.parallelProbe&&call===2)releaseFirst();if(options.timeoutAt===call)throw Object.assign(Error('fixture timeout'),{name:'TimeoutError'});
   status=options.providerError?502:200;
   data={candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(f.object)}]},groundingMetadata:f.metadata}]};
  }
  return {ok:status<400,status,json:async()=>data};
 };
 let status=200,body;const res={setHeader(){},status(n){status=n;return this},json(v){body=v;return v},end(){}};
 const method=options.method||'POST',payload={action:'market-report-generate',confirmed:true,...ctx,...input};
 try{await handler({method,headers:{host:'qa.invalid',...(!options.anonymous?{authorization:'Bearer fixture'}:{}),...(options.origin?{origin:options.origin}:{})},...(method==='GET'?{query:payload}:{body:payload})},res);return {status,body,calls,used,report};}finally{global.fetch=old;for(const k of ['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','SUPABASE_SECRET_KEY','GEMINI_API_KEY'])if(env[k]===undefined)delete process.env[k];else process.env[k]=env[k];}
}
test('niche confirmation is mandatory and free-text instructions/links are rejected',async()=>{
 assert.equal((await run({confirmed:false})).status,400);
 assert.throws(()=>service.validate({...ctx,region:'https://example.com'}));
 assert.throws(()=>service.validate({...ctx,niche:'Visão geral para negócios'}));
 assert.equal(service.validate({...ctx,focus:'Vestuário feminino'}).focus,'Vestuário feminino');
});
test('only recognized primary domains are admitted, with HTTPS and no credential tricks',()=>{
 for(const u of [source,'https://agenciadenoticias.ibge.gov.br/noticia','https://www.sebrae.com.br/estudo','https://www.bcb.gov.br/estatisticas'])assert(service.primary(u),u);
 for(const u of ['https://ibge.gov.br.attacker.invalid/report','https://attacker.invalid/report','http://ibge.gov.br/report','https://x:y@ibge.gov.br/report','https://127.0.0.1/report'])assert(!service.primary(u),u);
});

test('research rejects a second activity and stale canonical niche before consuming quota',async()=>{
 const mixed=await run({niche:'Profissionais da Saúde',focus:'roupas'});
 assert.equal(mixed.status,400);assert.match(mixed.body.error,/Corrigir meu nicho/);
 const stale=await run({}, {canonical:'Profissionais da Saúde'});
 assert.equal(stale.status,409);assert.match(stale.body.error,/atividade mudou/);
 for(const r of [mixed,stale]){assert.equal(r.used,0);assert(!r.calls.some(c=>c.url.includes('generativelanguage')));assert(!r.calls.some(c=>c.url.includes('/mark_ai_usage?')));}
 const matching=await run({}, {canonical:'MODA FEMININA'});assert.equal(matching.status,200);
});

test('historical reports keep their original focus without regenerating or changing the profile',async()=>{
 const saved={...fixture().object,kind:'market-research',niche:ctx.niche,focus:'Roupas femininas para o trabalho'};
 const r=await run({action:'market-report-load',focus:saved.focus},{method:'GET',saved,canonical:'Outra atividade'});
 assert.equal(r.status,200);assert.equal(r.body.report.focus,saved.focus);assert.equal(r.used,0);
 assert(!r.calls.some(c=>c.url.includes('generativelanguage')));
 assert(!r.calls.some(c=>c.url.includes('/user_niche_profiles?')&&c.opt.method));
});

test('progress displays the server stage, accessible labels and no fabricated percentage',()=>{
 const window={};vm.runInNewContext(fs.readFileSync(require.resolve('../market-report.js'),'utf8'),{window});
 const html=window.MivMarketReport.progressHTML('broadening');assert(html.includes('aria-live="polite"'));assert(html.includes('aria-current="step"'));assert(html.includes('estatísticas'));assert(!html.includes('%'));assert(html.includes('market-spinner'));
});
test('statistics require numeric and textual support, publication date and measured period',()=>{
 const f=fixture();assert.equal(service.normalizeResult(f.object,f.sources,f.metadata,ctx,now).statistics.length,1);
 for(const patch of [{value:'99%'},{published_at:'2027-01-01'},{published_at:'2026-02-30'},{period:'2028'},{period:''},{source_url:'https://attacker.invalid'}]){
  const object={...f.object,statistics:[{...f.object.statistics[0],...patch}]};assert.equal(service.normalizeResult(object,f.sources,f.metadata,ctx,now).statistics.length,0,JSON.stringify(patch));
 }
});
test('absence of statistics and projections is reported explicitly, without invented fallback',()=>{
 const f=fixture(),r=service.normalizeResult({...f.object,statistics:[]},f.sources,f.metadata,ctx,now);
 assert.equal(r.statistics.length,0);assert.equal(r.projections.length,0);assert(r.gaps.some(x=>x.includes('estatística')));assert(r.gaps.some(x=>x.includes('projeção')));assert(r.scenarios.length);assert.match(r.decision,/demanda local/);
});

test('a supported statistical period is usable without inventing an exact publication day',()=>{
 const f=fixture();for(const published_at of [null,'2026','2026-02']){const r=service.normalizeResult({...f.object,statistics:[{...f.object.statistics[0],published_at}]},f.sources,f.metadata,ctx,now);assert.equal(r.statistics.length,1);assert.equal(r.statistics[0].published_at,published_at);}
});
test('unsupported numbers and financial promises are not disguised as qualitative scenarios',()=>{
 const f=fixture(),r=service.normalizeResult({...f.object,opportunities:['Ganhe 30% no mês.'],scenarios:[{horizon:'2027',scenario:'Base',text:'Crescerá 30%',conditions:'Nada'}]},f.sources,f.metadata,ctx,now);assert.equal(r.opportunities.length,0);assert.equal(r.scenarios.length,0);
});
test('an ungrounded or unrelated-source result fails closed',()=>{
 const f=fixture();assert.throws(()=>service.normalizeResult(f.object,[],f.metadata,ctx,now));assert.throws(()=>service.normalizeResult(f.object,f.sources,{groundingSupports:[]},ctx,now));
});
test('published forecasts are kept separate from generated scenarios and require evidence',()=>{
 const f=fixture();f.object.projections=[{text:'Projeção do comércio: crescimento de 3%.',horizon:'2027',scope:'Brasil',published_at:'2026-02-01',source_url:source}];
 let r=service.normalizeResult(f.object,f.sources,f.metadata,ctx,now);assert.equal(r.projections.length,0);
 f.metadata.groundingSupports.push({segment:{text:'Projeção do comércio: crescimento de 3%.'},groundingChunkIndices:[0]});r=service.normalizeResult(f.object,f.sources,f.metadata,ctx,now);assert.equal(r.projections.length,1);assert.equal(r.scenarios.length,1);
});
test('generation requires login, the selected company, origin and full card entitlement',async()=>{
 assert.equal((await run({}, {anonymous:true})).status,401);
 const wrong=await run({company_id:other});assert.equal(wrong.status,403);assert(!wrong.calls.some(c=>c.url.includes('generativelanguage')));
 assert.equal((await run({}, {origin:'https://attacker.invalid'})).status,403);
 const free=await run({}, {free:true,freePoints:['base.mercado.demanda']});assert.equal(free.status,402);assert(!free.calls.some(c=>c.url.includes('generativelanguage')));
});
test('a completed grounded report is saved under authenticated ownership and uses one interaction',async()=>{
 const r=await run({user_id:other});assert.equal(r.status,200);assert(r.body.saved);assert.equal(r.used,1);assert.equal(r.report.kind,'market-research');
 const row=JSON.parse(r.calls.find(c=>c.url.includes('/rpc/record_analysis_run')).opt.body);assert.equal(row.p_user_id,uid);assert.equal(row.p_company_id,null);assert.equal(row.p_progress_type,'market-research-v1');
 const generation=JSON.parse(r.calls.find(c=>c.url.includes('generativelanguage')).opt.body);assert(generation.tools[0].google_search);assert(!generation.contents[0].parts[0].text.includes('owner@example'));
 const stages=r.calls.filter(c=>c.url.includes('generativelanguage'));assert.equal(stages.length,3);assert(JSON.parse(stages[1].opt.body).tools);assert(!JSON.parse(stages[2].opt.body).tools);assert(JSON.parse(stages[2].opt.body).contents[0].parts[0].text.includes(source));
});
test('purchasing the card permits research within the account existing free MARK allowance',async()=>{
 const r=await run({}, {free:true,purchase:true});assert.equal(r.status,200);assert.equal(r.body.usage.plan,'free');assert.equal(r.body.usage.limit,5);
});
test('research quota and in-flight lock prevent new provider calls',async()=>{
 for(const options of [{used:80},{locked:true}]){const r=await run({},options);assert.equal(r.status,429);assert(!r.calls.some(c=>c.url.includes('generativelanguage')));}
});
test('failed research refunds its reserved interaction and never saves fictional data',async()=>{
 for(const options of [{providerError:true},{noSources:true}]){const r=await run({},options);assert([422,502].includes(r.status));assert.equal(r.used,0);assert.equal(r.report,null);}
});

test('research provider failure exposes its safe actionable message rather than a draft-preserved claim',async()=>{
 const r=await run({}, {providerError:true});assert.equal(r.status,502);
 assert.match(r.body.error,/pesquisa de mercado não respondeu/);assert(!r.body.error.includes('respostas locais'));assert.equal(r.used,0);
});

test('a timeout in complementary research preserves grounded primary evidence and saves with a visible limitation',async()=>{
 const r=await run({}, {timeoutAt:2});assert.equal(r.status,200);assert.equal(r.used,1);
 assert.equal(r.report.research_warnings.length,1);assert(r.report.observations.length);
 const window={};vm.runInNewContext(fs.readFileSync(require.resolve('../market-report.js'),'utf8'),{window});
 assert(window.MivMarketReport.html(r.report).includes('busca complementar'));
});

test('essential research and interpretation timeouts are actionable and refund quota without saving a fake result',async()=>{
 for(const timeoutAt of [1,3]){
  const r=await run({}, {timeoutAt});assert.equal(r.status,504);assert.equal(r.used,0);assert.equal(r.report,null);
  assert.equal(r.body.refunded,true);assert.equal(r.body.stage,timeoutAt===1?'research':'organizing');assert.match(r.body.error,/demorou mais/);
 }
});
test('reading a saved report does not consume quota or regenerate research',async()=>{
 const saved={...fixture().object,kind:'market-research'};const r=await run({action:'market-report-load'}, {method:'GET',saved});assert.equal(r.status,200);assert(r.body.report);assert.equal(r.used,0);assert(!r.calls.some(c=>c.url.includes('generativelanguage')));
});
test('report keys and user progress remain scoped to company, niche and geographic focus',async()=>{
 assert.notEqual(service.reportKey(ctx),service.reportKey({...ctx,region:'São Paulo'}));assert.notEqual(service.reportKey(ctx),service.reportKey({...ctx,niche:'Restaurantes'}));assert.notEqual(service.reportKey(ctx),service.reportKey({...ctx,company_id:other}));
 assert.equal((await run({action:'market-report-load',report_key:'personal:forged:report'}, {method:'GET'})).status,400);
});
test('report rendering escapes text and creates only HTTPS source links',()=>{
 const window={};vm.runInNewContext(fs.readFileSync(require.resolve('../market-report.js'),'utf8'),{window});const f=fixture(),r=service.normalizeResult(f.object,f.sources,f.metadata,ctx,now);r.niche='<img src=x onerror=alert(1)>';r.observations[0].source_url='javascript:alert(1)';const html=window.MivMarketReport.html(r);assert(!html.includes('<img'));assert(!html.includes('href="javascript:'));assert(html.includes('&lt;img'));assert(html.includes('01/02/2026'));
});

test('local and broader research can run concurrently without doubling the waiting budget',{timeout:2000},async()=>{const r=await run({}, {parallelProbe:true});assert.equal(r.status,200);assert.equal(r.calls.filter(c=>c.url.includes('generativelanguage')).length,3);assert.equal(r.used,1);});

test('complementary national statistics remain eligible even when the main search fills its source budget',async()=>{
 const chunks=Array.from({length:25},(_,i)=>({web:{uri:'https://www.ibge.gov.br/local-'+i,title:'Fonte principal '+i}}));const national='https://portal.cfm.org.br/dados-nacionais';chunks.push({web:{uri:national,title:'Dados nacionais do setor'}});
 const metadata={secondarySourceOffset:25,groundingChunks:chunks,groundingSupports:[{segment:{text:'Quantidade de médicos: 600 em 2025.'},groundingChunkIndices:[25]}]},sources=await service.resolveSources(metadata);assert(sources.some(s=>s.index===25&&s.url===national));assert.equal(sources.length,21);
 const r=service.normalizeResult({observations:[],statistics:[{metric:'Quantidade de médicos',value:'600',period:'2025',scope:'Brasil',scope_relation:'broader',published_at:null,source_url:national}],projections:[]},sources,metadata,{...ctx,niche:'Médico',region:'Votuporanga'},now);assert.equal(r.statistics.length,1);assert.equal(r.statistics[0].scope,'Brasil');assert.equal(r.statistics[0].scope_relation,'broader');
 const window={};vm.runInNewContext(fs.readFileSync(require.resolve('../market-report.js'),'utf8'),{window});const html=window.MivMarketReport.html(r);assert.match(html,/Não confirmamos um indicador exclusivo de Votuporanga/);assert.match(html,/abrangência mais ampla: Brasil/);assert.match(html,/600/);
});
