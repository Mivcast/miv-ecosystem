const test=require('node:test'),assert=require('node:assert/strict'),engine=require('../department-check-data.js'),service=require('../private/department-check-service.cjs'),handler=require('../api/diagnoses.js');
const user='11111111-1111-4111-8111-111111111111',company='22222222-2222-4222-8222-222222222222';
const baseline=service.build({},[],[],require('../private/catalog-service.cjs').seed()),area=baseline.departments[0],q=area.questions[0];
async function run(input={},options={}){
 const env={...process.env},old=global.fetch,calls=[];let records=options.records||[];
 Object.assign(process.env,{SUPABASE_URL:'https://qa.invalid',SUPABASE_SECRET_KEY:'fixture',SUPABASE_PUBLISHABLE_KEY:'fixture'});
 global.fetch=async(url,opt={})=>{calls.push({url,opt});let data=[];
  if(url.includes('/auth/v1/user'))data={id:user};
  else if(url.includes('/company_users?'))data=options.member?[{company_id:company}]:[];
  else if(url.includes('/user_progress?')){
   if(opt.method==='POST'){const rows=JSON.parse(opt.body);records=[...records.filter(r=>!rows.some(v=>v.item_id===r.item_id)),...rows];data=rows;}
   else data=records;
  }
  return {ok:true,status:200,json:async()=>data};
 };
 let status=200,body;const res={setHeader(){},status(v){status=v;return this},json(v){body=v;return v},end(){}};
 const method=options.method||'GET',payload={action:'department-check-state',niche:'Moda Feminina',...input};
 try{await handler({method,headers:{host:'qa.invalid',...(!options.anonymous?{authorization:'Bearer fixture'}:{}),...(options.origin?{origin:options.origin}:{})},...(method==='GET'?{query:payload}:{body:payload})},res);return {status,body,calls,records};}finally{global.fetch=old;for(const k of ['SUPABASE_URL','SUPABASE_SECRET_KEY','SUPABASE_PUBLISHABLE_KEY'])if(env[k]===undefined)delete process.env[k];else process.env[k]=env[k];}
}
test('all eight departments have a free assessment with deduplicated linked topics',()=>{
 assert.equal(baseline.departments.length,8);for(const a of baseline.departments){assert(a.questions.length>0);assert.equal(new Set(a.questions.map(q=>q.id)).size,a.questions.length);assert(a.questions.every(q=>q.question&&q.resources.length));}
 const market=baseline.departments.find(a=>a.id==='market');assert(market.questions.some(q=>q.id==='market'));assert(market.questions.some(q=>q.id==='audience'));assert.equal(market.questions.filter(q=>q.id==='difference').length,1);
});
test('assessment and commerce versions of a card do not add duplicate weight',()=>{
 const custom=service.build({},[],[{item_id:'diagnosis:mercado',title:'Mercado',need:'organization',active:true},{item_id:'solution:base.mercado.demanda',title:'Demanda',need:'organization',active:true}]);const a=custom.departments.find(a=>a.id==='market');assert.equal(a.questions.filter(q=>q.id==='market').length,1);assert.equal(a.questions.find(q=>q.id==='market').resources.filter(r=>r.id==='assessment:mercado').length,1);
});
test('services are assessed by competence, never by buying or hiring them',()=>{
 assert.equal(engine.topicFor('svc-logo'),'identity');assert.equal(engine.topicFor('svc-vetor'),'identity');assert.equal(engine.topicFor('svc-manual'),'identity');
 const brand=baseline.departments.find(a=>a.id==='brand'),identity=brand.questions.find(q=>q.id==='identity');assert(identity.resources.some(r=>r.id==='svc-logo'));assert(!/comprou|contratou|pagou/i.test(identity.question));
});
test('published additions get a question and hidden/disabled cards stop contributing',()=>{
 const custom=service.build({market:{order:['new-guide'],hiddenIds:['markia-app']}},[{item_id:'new-guide',title:'Guia novo',active:true}]);assert(custom.departments[0].questions.some(q=>q.resources.some(r=>r.id==='new-guide')));
 const disabled=service.build({market:{order:['new-guide']}},[{item_id:'new-guide',title:'Guia novo',active:false}]);assert(!disabled.departments[0].questions.some(q=>q.resources.some(r=>r.id==='new-guide')));
});
test('one good answer cannot produce a complete score while other topics remain pending',()=>{
 const s=engine.compute(area.questions,{[q.id]:{answer:2}});assert(s.percent<100);assert(!s.complete);assert.equal(s.pending.length,area.questions.length-1);assert.equal(s.gaps.length,0);
});
test('a hundred percent requires every applicable topic at the highest declared level',()=>{
 const answers=Object.fromEntries(area.questions.map(q=>[q.id,{answer:2}]));assert.equal(engine.compute(area.questions,answers).percent,100);assert(engine.compute(area.questions,answers).complete);answers[q.id].answer=1;assert(engine.compute(area.questions,answers).percent<100);
});
test('rounding cannot turn a partial answer into a hundred percent',()=>{
 const questions=Array.from({length:1000},(_,i)=>({id:'q'+i})),answers=Object.fromEntries(questions.map(q=>[q.id,{answer:2}]));answers.q0.answer=1;assert.equal(engine.compute(questions,answers).percent,99);
});
test('not applicable needs a reason, is excluded, and cannot create a score by itself',()=>{
 assert.throws(()=>service.validateAnswer({answer:'na',naReason:'n/a'}));
 const answers=Object.fromEntries(area.questions.map(q=>[q.id,{answer:'na',naReason:'Não se aplica ao modelo deste negócio.'}]));const s=engine.compute(area.questions,answers);assert.equal(s.percent,null);assert.equal(s.label,'Sem pontos aplicáveis');assert.equal(s.applicable,0);
 answers[q.id]={answer:2};assert.equal(engine.compute(area.questions,answers).percent,100);
});
test('shared topics update relevant departments consistently without changing task progress',()=>{
 const answers={audience:{answer:2}},s=service.summaries(baseline,answers);for(const a of baseline.departments.filter(a=>a.questions.some(q=>q.id==='audience')))assert.equal(s[a.id].answered,1);assert(!Object.hasOwn(s,'steps'));
});
test('public schema needs no login but saving and reading personal answers require an account',async()=>{
 assert.equal((await run({action:'department-check-schema'},{anonymous:true})).status,200);assert.equal((await run({},{anonymous:true})).status,401);
});
test('a free account can save without purchases, AI access or consuming a courtesy',async()=>{
 const r=await run({action:'department-check-save',department:area.id,revision:baseline.revision,answers:{[q.id]:{answer:1}},user_id:company,percent:100},{method:'POST'});assert.equal(r.status,200);assert(r.body.saved);assert(r.body.summaries.market.percent<100);
 assert(!r.calls.some(c=>/diagnosis_access|mark_ai_usage|user_purchases|generativelanguage/.test(c.url)));
 const row=r.records[0];assert.equal(row.user_id,user);assert.equal(row.progress_type,'department-competency-v1');assert.equal(row.company_id,null);
});
test('another company and cross-origin writes are rejected before any progress mutation',async()=>{
 const wrong=await run({company_id:company});assert.equal(wrong.status,403);assert(!wrong.calls.some(c=>c.url.includes('user_progress')));
 assert.equal((await run({action:'department-check-save'},{method:'POST',origin:'https://attacker.invalid'})).status,403);
});
test('stored answers are scoped by company, user and niche and foreign rows are ignored',async()=>{
 const own=service.prefix(null,'Moda Feminina')+q.id,foreign=service.prefix(company,'Moda Feminina')+q.id;
 const r=await run({}, {records:[{item_id:own,data:{answer:1}},{item_id:foreign,data:{answer:2}}]});assert.equal(r.body.answers[q.id].answer,1);assert(r.calls.find(c=>c.url.includes('progress_type=eq.department-competency-v1')).url.includes('user_id=eq.'+user));
 assert.notEqual(service.prefix(null,'Moda Feminina'),service.prefix(null,'Restaurantes'));
});
test('stale questionnaires, fabricated topic IDs and invalid answer types cannot be saved',async()=>{
 for(const patch of [{revision:'stale'},{answers:{forged:{answer:2}}},{answers:{[q.id]:{answer:100}}}]){
  const r=await run({action:'department-check-save',department:area.id,revision:baseline.revision,answers:{[q.id]:{answer:2}},...patch},{method:'POST'});assert([400,409].includes(r.status));assert(!r.calls.some(c=>c.opt.method==='POST'&&c.url.includes('user_progress')));
 }
});
test('fixed assessment slot precedes filters and the first carousel resources',()=>{
 const fs=require('node:fs'),source=fs.readFileSync(require.resolve('../department-journey.js'),'utf8');assert(source.indexOf('id="env-selfcheck"')<source.indexOf("content+=section('env-analysis'"));assert(source.includes('class="dept-check-carousel-slot" data-department-check-slot="${a.id}"'));assert(source.includes('Meu termômetro'));
});

test('a completed report advances only its related topic and ignores simulations and other company/niche data',()=>{
 const base={item_id:'diagnosis:mercado',company_id:null,niche:'Moda Feminina',created_at:'2026-12-28T10:00:00Z'};
 const evidence=service.automaticEvidence(baseline,{runs:[base,{...base,item_id:'diagnosis:publico',scenario:true},{...base,company_id:company},{...base,niche:'Médico'}]},null,'Moda Feminina');
 assert.deepEqual(Object.keys(evidence),['market']);assert.equal(evidence.market.answer,1);assert.match(evidence.market.source,/aplicação ainda a confirmar/);
});

test('manual corrections stay possible and newer evidence updates a related thermometer without erasing declared mastery or NA',()=>{
 const early='2026-12-27T10:00:00Z',late='2026-12-28T10:00:00Z';
 const system={market:{answer:1,updated_at:late,automatic:true,source:'Análise concluída'}};
 assert.equal(service.mergeAnswers({market:{answer:0,updated_at:early}},system).market.answer,1);
 assert.equal(service.mergeAnswers({market:{answer:2,updated_at:early}},system).market.answer,2);
 assert.equal(service.mergeAnswers({market:{answer:'na',naReason:'Não se aplica a esta operação.',updated_at:early}},system).market.answer,'na');
 assert.equal(service.mergeAnswers({market:{answer:0,updated_at:'2026-12-29T00:00:00Z'}},system).market.answer,0);
 assert.equal(service.mergeAnswers({market:{answer:2,updated_at:early}},{market:{answer:0,updated_at:late,exact:true}}).market.answer,0);
});

test('fully answered analysis uses actual diagnostic answers rather than assuming a generated report means a healthy business',()=>{
 const c=require('../private/catalog-service.cjs').seed().flatMap(s=>s.cards).find(c=>c.id==='mercado');
 const data=Object.fromEntries(c.qs.map(q=>[q.id,{answer:0,updated_at:'2026-12-27T10:00:00Z'}]));
 const input={workspaces:[{company_id:null,niche:'Moda Feminina',data}],runs:[{item_id:'diagnosis:mercado',company_id:null,niche:'Moda Feminina',created_at:'2026-12-28T10:00:00Z'}]};
 let e=service.automaticEvidence(baseline,input,null,'Moda Feminina');assert.equal(e.market.answer,0);assert(e.market.exact);
 for(const row of Object.values(data))row.answer=2;
 e=service.automaticEvidence(baseline,input,null,'Moda Feminina');assert.equal(e.market.answer,2);
 delete data[c.qs[0].id];e=service.automaticEvidence(baseline,input,null,'Moda Feminina');assert.equal(e.market.answer,1);assert(!e.market.exact);
});

test('application steps affect related topics only within the same company and recorded niche',()=>{
 const b=require('../department-data.json'),a=b.departments.find(a=>a.id==='market'),step=a.steps.findIndex(s=>s.ids.some(id=>engine.topicFor(id)==='market'));
 const row={item_id:'personal:market:'+step,data:{status:'done',niche:'Moda Feminina'},updated_at:'2026-12-28T10:00:00Z'};
 assert.equal(service.automaticEvidence(baseline,{steps:[row]},null,'Moda Feminina').market.answer,2);
 assert.deepEqual(service.automaticEvidence(baseline,{steps:[row]},null,'Médico'),{});
 assert.deepEqual(service.automaticEvidence(baseline,{steps:[{...row,data:{status:'done'}}]},null,'Moda Feminina'),{});
});

test('the department map reads the same thermometer as the self-assessment and refreshes after synchronized changes',()=>{
 const fs=require('node:fs'),journey=fs.readFileSync(require.resolve('../department-journey.js'),'utf8'),check=fs.readFileSync(require.resolve('../department-check.js'),'utf8');
 const map=journey.slice(journey.indexOf('function renderMap()'),journey.indexOf('function requestArea('));
 assert(map.includes('thermometerValue(a)'));assert(!map.includes('score(a).pct'));
 assert(journey.includes("window.MivDepartmentCheck?.summary(area.id,owner)"));assert(journey.includes('miv:department-check-updated'));
 for(const event of ['miv:consultation-saved','miv:analysis-progress-saved','miv:journey-saved'])assert(check.includes(event));
});

test('a nine-point evaluation with ten of eighteen points remains 56 percent after loading and merging without newer evidence',()=>{
 const questions=Array.from({length:9},(_,i)=>({id:'topic'+i})),scores=[2,2,2,1,1,1,1,0,0];
 const answers=Object.fromEntries(questions.map((q,i)=>[q.id,{answer:scores[i],updated_at:'2026-12-28T10:00:00Z'}]));
 const effective=service.mergeAnswers(answers,{});assert.equal(engine.compute(questions,effective).percent,56);
 assert.equal(engine.compute(questions,JSON.parse(JSON.stringify(effective))).percent,56);
});

test('printable diagnostic checklist distinguishes strengths, improvement, investigation and justified non-applicability',()=>{
 const questions=Array.from({length:6},(_,i)=>({id:'p'+i,title:'Assunto '+i,question:'Pergunta '+i,resources:[]}));const rows=engine.checklist(questions,{p0:{answer:2},p1:{answer:1},p2:{answer:0},p3:{answer:'na',naReason:'Negócio sem atendimento presencial'},p4:{answer:'na',naReason:''}});
 assert.deepEqual(rows.map(r=>r.state),['ok','improve','improve','na','investigate','investigate']);assert.equal(rows[0].progress,'done');assert.equal(rows[1].progress,'doing');assert.equal(rows[2].progress,'todo');assert.match(rows[5].status,/ainda não avaliado/);assert.equal(rows[3].note,'Negócio sem atendimento presencial');assert.equal(rows.filter(r=>r.state==='investigate').length,2);
});
