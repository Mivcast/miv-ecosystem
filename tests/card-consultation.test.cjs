const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const service=require('../private/consultation-service.cjs'),source=require('../private/consultation-playbooks.json'),handler=require('../api/diagnoses.js');
const uid='11111111-1111-4111-8111-111111111111',company='22222222-2222-4222-8222-222222222222';
const answers={situation:'Tenho uma loja com vendas presenciais.',evidence:'Registrei dez pedidos reais no último mês.',attempts:'Testei uma campanha local.',branch:'0'};
async function run(input,{method='POST',anonymous=false,plan='free',free=[],member=false,origin,resources=[],commerce=[],saved=null,weekly=false,repeated=null}={}){
 let claimed=false;const before=global.fetch,env={...process.env},calls=[];Object.assign(process.env,{SUPABASE_URL:'https://qa.invalid',SUPABASE_SECRET_KEY:'fixture',SUPABASE_PUBLISHABLE_KEY:'fixture',GEMINI_API_KEY:'fixture'});
 global.fetch=async(url,opt={})=>{calls.push({url,opt});let data=[];
  if(url.includes('/auth/v1/user'))data={id:uid};
  else if(url.includes('/rpc/record_analysis_run')){const v=JSON.parse(opt.body);data={id:'33333333-3333-4333-8333-333333333333',report:{...v.p_report,run_id:'33333333-3333-4333-8333-333333333333'}};}
  else if(url.includes('/rpc/diagnosis_access'))data={plan,free_points:free,paid_points:[],paid_cards:claimed?['mercado']:[]};
  else if(url.includes('/rpc/weekly_card_access')){const v=JSON.parse(opt.body);claimed=claimed||weekly&&v.p_consume===true;data={allowed:claimed,remaining:claimed?0:1,items:claimed?['diagnosis:mercado']:[]};}
  else if(url.includes('/user_subscriptions?'))data=plan==='free'?[]:[{plan,current_period_end:'2099-01-01'}];
  else if(url.includes('/mark_ai_usage?'))data=opt.method?[JSON.parse(opt.body)]:[];
  else if(url.includes('/subscription_plans?'))data=[{mark_monthly_limit:80}];
  else if(url.includes('/user_progress?')&&opt.method==='POST')data=[JSON.parse(opt.body)];
  else if(url.includes('generativelanguage.googleapis.com'))data={candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({direct_answer:{headline:'Próximo passo para sua loja',text:'Comece verificando a procura e adaptando a proposta ao público que você descreveu.'},findings:[{title:'Procura a confirmar',reading:'O resultado precisa ser conferido com interessados.',status:'investigate',evidence_keys:[]},{title:'Ponto declarado',reading:'Você informou uma loja com atendimento presencial.',status:'ok',evidence_keys:['answer:situation']}],actions:[{title:'Organizar a comparação',why:'A comparação ajuda a decidir.',steps:['Anote as dúvidas e as ofertas.'],example:'Exemplo de tabela para adaptar.',investment:'none',completion:'Tabela preenchida com observações.'},{title:'Conferir o primeiro teste',why:'A decisão precisa de evidências.',steps:['Registre as dúvidas recebidas.'],example:'Exemplo para adaptar à oferta.',investment:'none',completion:'Ter as dúvidas registradas para comparar.'}],checklist:[{title:'Conferir a procura',reading:'Validar com contatos reais.',status:'investigate',evidence_keys:[]},{title:'Registrar os testes',reading:'Acompanhar os retornos.',status:'investigate',evidence_keys:[]},{title:'Registrar a validação',reading:'Ainda é necessário conferir a hipótese.',status:'investigate',evidence_keys:[]}],metrics:[],research:{observations:[],statistics:[],projections:[]}})}]}}]};
  else if(url.includes('/analysis_runs?'))data=repeated?[repeated]:[];
  else if(url.includes('/company_users?'))data=member?[{company_id:company}]:[];
  else if(url.includes('/ecosystem_cards?'))data=resources;
  else if(url.includes('/commerce_products?'))data=commerce;
  else if(url.includes('/user_progress?')&&opt.method!=='POST')data=saved?[{data:saved}]:[];
  return {ok:true,status:200,json:async()=>data};
 };
 let status=200,body;const res={setHeader(){},status(v){status=v;return this},json(v){body=v;return v},end(){}};
 try{await handler({method,headers:{host:'qa.invalid',...(!anonymous?{authorization:'Bearer test'}:{}),...(origin?{origin}:{})},...(method==='GET'?{query:input}:{body:input})},res);return {status,body,calls};}finally{global.fetch=before;for(const k of ['SUPABASE_URL','SUPABASE_SECRET_KEY','SUPABASE_PUBLISHABLE_KEY','GEMINI_API_KEY'])if(env[k]===undefined)delete process.env[k];else process.env[k]=env[k];}
}
const input=(id='canais')=>({action:'consultation-save',item_id:id,niche:'Comércio',answers,generate_personalized:true});
test('every native card and all 60 assessment questions have reviewed interviews',()=>{
 const app=fs.readFileSync(require.resolve('../app.js'),'utf8');const block=app.slice(app.indexOf('const items=['),app.indexOf('const items=[')+60000);const ids=[...block.matchAll(/\bid:'([^']+)'/g)].map(m=>m[1]);
 const native=Object.keys(source.cards).filter(id=>!id.includes(':'));assert.equal(native.length,64);const online=['curso-vendas','guia-conteudo','guia-google','ia-negocios','livro-marketing','video-oferta','video-trafego'];for(const id of native){assert(ids.includes(id)||online.includes(id),id);const s=service.schema(id);assert.equal(s.questions.length,3);assert.equal(s.branches.length,3);assert(source.topics[s.topic].steps.length>=2);}
 const sections=require('../private/diagnosis-content.json');for(const s of sections)for(const c of s.cards){assert(service.schema('diagnosis:'+c.id));for(const q of c.qs)assert(service.schema('solution:'+q.id));}
});
test('public schemas expose questions and difficulty labels, never private recommendations',()=>{
 const value=service.schema('diagnosis:mercado');assert(!JSON.stringify(value).includes('first_action'));assert(!value.branches[0].interpretation);assert(!value.example);assert.throws(()=>service.schema('invented:card'));
});
test('topic and selected difficulty change concrete advice, without inventing financial results',()=>{
 const a=service.report('diagnosis:mercado',answers),b=service.report('diagnosis:mercado',{...answers,branch:'1'}),c=service.report('svc-logo',answers);
 assert.notEqual(a.first_action,b.first_action);assert.notEqual(a.first_action,c.first_action);assert.equal(a.answers.evidence,answers.evidence);assert.equal(c.mode,'brief');assert.match(c.measure,/contratação/);assert.match(a.basis,/hipóteses/);
});
test('incomplete or malformed answers cannot produce a confident report',()=>{
 for(const a of [{},{...answers,evidence:'sim'},{...answers,branch:'99'},{...answers,situation:'x'.repeat(3001)}])assert.throws(()=>service.validate('canais',a));
 assert(!service.validate('canais',{...answers,plan:'premium'}).plan);
});
test('consultation data requires authentication and rejects another company before reading or writing',async()=>{
 assert.equal((await run(input(),{anonymous:true})).status,401);
 const r=await run({...input(),company_id:company});assert.equal(r.status,403);assert(!r.calls.some(c=>c.url.includes('/user_progress?')));
});
test('save uses authenticated ownership and company/niche scoped progress rows',async()=>{
 const a=await run({...input(),user_id:company}),b=await run({...input(),niche:'Outra empresa'});assert.equal(a.status,200);assert(a.body.report);
 const row=r=>JSON.parse(r.calls.find(c=>c.url.includes('/rpc/record_analysis_run')&&c.opt.method==='POST').opt.body);
 assert.equal(row(a).p_user_id,uid);assert.equal(row(a).p_progress_type,'card-consultation-v1');assert.notEqual(row(a).p_progress_item,row(b).p_progress_item);assert.equal(row(a).p_progress_data.answers.evidence,answers.evidence);
});
test('one courtesy point cannot unlock the complete card or a different question',async()=>{
 const point='base.mercado.demanda';const a=await run(input('diagnosis:mercado'),{free:[point]});assert.equal(a.status,200);assert(a.body.requires_access);assert.equal(a.body.report,null);
 const b=await run(input('solution:'+point),{free:[point]});assert.equal(b.status,200);assert(b.body.report.reference.length===1);
 const other=require('../private/diagnosis-content.json')[0].cards[0].qs.find(q=>q.id!==point).id;
 const c=await run(input('solution:'+other),{free:[point]});assert(c.body.requires_access);
});
test('paid guidance remains protected; saved reports are hidden after access expires',async()=>{
 const paid=await run(input('identidade'),{resources:[{active:true,access_level:'Pro'}]});assert(paid.body.requires_access);
 const good=await run(input('identidade'),{plan:'pro',resources:[{active:true,access_level:'Pro'}]});assert(good.body.report);
 const old={item_id:'identidade',title:'Identidade',answers,report:good.body.report};
 const expired=await run({action:'consultation-load',item_id:'identidade',niche:'Comércio'},{method:'GET',resources:[{active:true,access_level:'Pro'}],saved:old});assert.equal(expired.body.saved.report,null);assert(expired.body.saved.requires_access);
});
test('Pro cannot unlock a Premium native card through the interview',async()=>{
 const r=await run(input('markia-app'),{plan:'pro',resources:[{active:true,access_level:'Premium'}]});assert(r.body.requires_access);
});
test('cross-origin writes fail and public schema follows the current assessment catalog',async()=>{
 assert.equal((await run(input(),{origin:'https://attacker.invalid'})).status,403);
 const r=await run({action:'consultation-schema',item_id:'solution:base.mercado.demanda'},{method:'GET',anonymous:true});assert.equal(r.status,200);assert.match(r.body.questions[0].label,/Sobre a pergunta/);assert(!r.body.standard);
});
test('saved response text is escaped when rendering reports',()=>{
 const vm=require('node:vm'),window={addEventListener(){}};const context={window,openCalendar(){},openMonthlyPlanModal(){},MutationObserver:class{observe(){}},document:{getElementById(){return null},querySelector(){return {}}},setTimeout,clearTimeout};vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../card-consultation.js'),'utf8'),context);
 const report=service.report('canais',{...answers,situation:'<img src=x onerror=alert(1)>',evidence:'<script>alert(1)</script>'});const html=window.MivConsultation.reportHTML(report);assert(!html.includes('<script>'));assert(!html.includes('<img'));assert(html.includes('&lt;script&gt;'));
});
test('the report uses the administrative catalog as the source of the specific answer',async()=>{
 const doc=require('../private/catalog-service.cjs').seed();const q=doc[0].cards[0].qs[0];const before=global.fetch;global.fetch=async url=>({ok:true,json:async()=>url.includes('/rpc/diagnosis_access')?{plan:'premium',free_points:[],paid_points:[],paid_cards:[]}:url.includes('/diagnosis_catalog?')?[{revision:99,document:doc}]:[]});
 try{q.text='Pergunta atualizada pelo administrador';q.standard='Resposta atualizada pelo administrador';const s=await service.publishedSchema('https://qa.invalid','fixture','solution:'+q.id),ref=await service.authorize('https://qa.invalid','fixture',{id:uid},'solution:'+q.id);assert.equal(s.title,q.text);assert.equal(ref[0].standard,q.standard);}finally{global.fetch=before;}
});

test('a weekly choice unlocks its entire analysis card without claiming another topic',async()=>{
 const r=await run(input('diagnosis:mercado'),{weekly:true});assert.equal(r.status,200);assert(r.body.report);assert.equal(r.body.report.reference.length,3);
 const claims=r.calls.filter(c=>c.url.includes('/rpc/weekly_card_access')&&JSON.parse(c.opt.body).p_consume);assert.equal(claims.length,1);assert.equal(JSON.parse(claims[0].opt.body).p_item_id,'diagnosis:mercado');assert.equal(JSON.parse(claims[0].opt.body).p_user_id,uid);
});

test('replaying a saved request returns the immutable version without provider or quota calls',async()=>{
 const request_id='44444444-4444-4444-8444-444444444444',report={title:'Versão original',answers};
 const repeated={item_id:'canais',company_id:null,niche:'Comércio',report};
 const r=await run({...input(),request_id},{repeated});assert.equal(r.status,200);assert(r.body.replayed);assert.equal(r.body.report.title,'Versão original');assert(!r.calls.some(c=>c.url.includes('generativelanguage')||c.url.includes('/mark_ai_usage?')||c.url.includes('/rpc/record_analysis_run')));
 for(const patch of [{item_id:'identidade'},{niche:'Serviços'},{answers:{...answers,situation:'Outro objetivo completamente diferente.'}}])assert.equal((await run({...input(),request_id,...patch},{repeated})).status,409);
});
test('professional services prepare a scoped briefing without consuming an AI interaction',async()=>{
 const r=await run(input('svc-logo'),{plan:'pro',resources:[{active:true,access_level:'Pro'}]});assert.equal(r.status,200);assert.equal(r.body.report.engine,'structured-brief-v2');assert.match(r.body.report.disclosure,/contratação|execução/i);assert(!r.calls.some(c=>c.url.includes('generativelanguage')||c.url.includes('/mark_ai_usage?')));
});
test('commerce promises use the authoritative product title while consultancy retains its original question',async()=>{
 const id='solution:vendas.processo.motivos-perda';
 const r=await run({action:'consultation-schema',item_id:id,catalog_source:'commerce'},{method:'GET',anonymous:true,commerce:[{title:'Prepare seu time comercial',problem:'Defina treinamento e rotina comercial.'}]});
 assert.equal(r.status,200);assert.equal(r.body.title,'Prepare seu time comercial');assert.equal(r.body.goal,'Defina treinamento e rotina comercial.');assert.match(r.body.questions[0].label,/Prepare seu time/);
 const original=await run({action:'consultation-schema',item_id:id},{method:'GET',anonymous:true});assert.notEqual(original.body.title,r.body.title);
});

test('pilot-style generation uses canonical company context without mandatory interview answers',async()=>{
 const request={...input('diagnosis:publico'),context_only:true};delete request.answers;
 const r=await run(request,{plan:'pro'});assert.equal(r.status,200);assert(r.body.report);assert.equal(r.body.report.context_only,true);assert.equal(r.body.report.answers.situation,'');assert.equal(r.body.report.answers.evidence,'');assert.equal(r.body.report.answers.branch,'');
 const organized=r.calls.find(c=>c.url.includes('generativelanguage')&&JSON.parse(c.opt.body).systemInstruction),payload=JSON.parse(JSON.parse(organized.opt.body).contents[0].parts[0].text);assert.equal(payload.context_only,true);assert.equal(payload.answers.evidence,'');assert.equal(payload.card.id,'diagnosis:publico');assert(!payload.selected_difficulty);
 assert(r.body.report.findings.every(f=>f.status==='investigate'));
});
test('context-only requests still require membership, access and an explicit AI generation confirmation',async()=>{
 const request={...input(),context_only:true};delete request.answers;
 assert.equal((await run({...request,company_id:company})).status,403);
 const denied=await run({...request,item_id:'diagnosis:publico'});assert(denied.body.requires_access);assert(!denied.calls.some(c=>c.url.includes('generativelanguage')));
 const noConsent=await run({...request,generate_personalized:false});assert.equal(noConsent.status,409);assert(!noConsent.calls.some(c=>c.url.includes('generativelanguage')));
 assert.equal((await run({...request,item_id:'svc-logo'},{plan:'pro'})).status,400);
});
