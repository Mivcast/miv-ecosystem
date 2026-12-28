const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const engine=require('../private/consultation-engine.cjs'),service=require('../private/consultation-service.cjs'),profiles=require('../card-analysis-config.js'),config=require('../company-information-config.js'),contracts=require('../private/consultation-contracts.cjs');
const usage=require('../private/ai-usage-service.cjs'),jobs=require('../private/consultation-job.cjs');
const user={id:'11111111-1111-4111-8111-111111111111'};
const answers={situation:'Minha oferta precisa ser validada com clientes.',evidence:'Ainda não tenho dados de procura.',attempts:'Conversei com duas pessoas.',branch:'0'};
const known=value=>({status:'known',value,stale:false});
function generated(){return {direct_answer:{headline:'Valide sua oferta antes de investir',text:'Use contatos reais para verificar a necessidade relatada.'},findings:[{title:'Oferta declarada',reading:'A necessidade precisa de validação.',status:'investigate',evidence_keys:['answer:situation']},{title:'Procura a verificar',reading:'A ausência de dados não comprova falta de mercado.',status:'ok',evidence_keys:['invented']}],actions:[{title:'Organize as entrevistas',why:'Precisamos conhecer as dúvidas.',steps:['Liste possíveis clientes.','Registre as respostas.'],example:'Exemplo: pergunte como resolvem o problema hoje.',investment:'none',completion:'Respostas registradas para comparar.'},{title:'Teste uma proposta pequena',why:'Evite o investimento completo antes da validação.',steps:['Apresente uma oferta de teste.'],example:'Exemplo: teste uma entrega com escopo limitado.',investment:'low',completion:'Interesse e objeções registrados.'}],checklist:['Oferta','Público','Procura'].map(title=>({title,reading:'Ponto a confirmar com dados reais.',status:'investigate',evidence_keys:[]})),metrics:[{title:'Interesse nas conversas',how:'Registre contatos e interessados no mesmo período.',interpretation:'Compare os motivos das respostas.'}],research:{observations:[],statistics:[],projections:[]}};}
function args(id='diagnosis:publico'){return {schema:service.schema(id),answers,context:{model:known('Serviços'),financial_band:known('Sem verba disponível'),offers:known('Consultas'),revenue:known(4321)},personalization:{owner:'Pessoa Privada',business:'Empresa Privada'},reference:[{standard:'Roteiro oficial atualizado'}],niche:'Serviços',region:'São Paulo',company_id:null,scenario:false,playbook:{goal:'Objetivo específico'}};}
const normalize=(obj,extra={})=>engine.normalize(obj,{...args(),external:{limitations:[]},metadata:{},sourceRows:[],...extra});

test('all 147 cards share the existing company registry with distinct reviewed purposes',()=>{
 assert.equal(Object.keys(profiles.cards).length,147);
 for(const [id,p]of Object.entries(profiles.cards)){
  assert.strictEqual(config.methods[profiles.methodFor(id)],config.methods[p.context_method],id);
  const s=service.schema(id),c=contracts.get(s);assert(c.instructions.length>80,id);assert(s.questions.length===3,id);
  assert.equal(s.ai_usage,p.mode==='brief'?0:1);
  if(['brief','tool','learning'].includes(p.mode))assert.equal(p.research,false,id);
 }
 assert.notEqual(contracts.get(service.schema('diagnosis:preco')).instructions,contracts.get(service.schema('identidade')).instructions);
 assert.match(contracts.get(service.schema('diagnosis:preco')).instructions,/custos|margem/i);
});
test('unknown or stale inputs never become evidence or a negative diagnosis',()=>{
 const inputs=engine.evidenceInputs({...answers,evidence:'Não sei'},{offers:known('Não possuo essa informação'),model:{...known('Serviços'),stale:true},capacity:{status:'withheld',value:0},unit_price:known(0)});
 assert(!inputs['answer:evidence']);assert(!inputs['company:offers']);assert(!inputs['company:model']);assert(!inputs['company:capacity']);assert.equal(inputs['company:unit_price'],'0');
 const r=normalize(generated());assert.equal(r.findings[1].status,'investigate');assert.deepEqual(r.findings[1].evidence,[]);
 assert.equal(r.findings[0].evidence[0].text,answers.situation);
});
test('incomplete plans and unaffordable recommendations are rejected before a report is saved',()=>{
 for(const mutate of [x=>x.actions.splice(1),x=>x.findings.splice(1),x=>x.checklist.splice(2),x=>x.direct_answer.text='']){const x=generated();mutate(x);assert.throws(()=>normalize(x),e=>e.status===502);}
 const x=generated();x.actions[0].investment='structured';assert.throws(()=>normalize(x),/orçamento/);
 x.actions.forEach(a=>a.investment='low');assert.throws(()=>normalize(x),/orçamento/);
});
test('financial calculations retain declared prices/costs and never label contribution as profit',()=>{
 const r=normalize(generated(),{context:{unit_price:known(100),unit_cost:known(40),fixed_costs:known(601)}});
 assert.equal(r.calculations[0].value,60);assert.equal(r.calculations[1].value,11);assert.match(r.calculations[0].note,/não é lucro líquido/);
});
async function fixture(fn,{providerFail=false,malformed=false,saveFail=false,researchFail=false}={}){
 const before={fetch:global.fetch,key:process.env.GEMINI_API_KEY,reserve:usage.reserve,refund:usage.refund,acquire:jobs.acquire};
 const calls=[],phases=[];let reserved=0,refunded=0,saved=0,released=0;
 process.env.GEMINI_API_KEY='fixture';usage.reserve=async()=>{reserved++;return {used:1,remaining:4,period:'2026-12-01'};};usage.refund=async()=>{refunded++;};
 jobs.acquire=async()=>({stage:async s=>phases.push(s),release:async()=>{released++;}});
 global.fetch=async(url,opt={})=>{calls.push({url,opt});if(url.includes('/mark_ai_settings?'))return {ok:true,json:async()=>[{model_name:'configured-fixture-model'}]};const body=JSON.parse(opt.body);
  if(providerFail||body.tools&&researchFail)return {ok:false,json:async()=>({})};
  return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:body.tools?'Nenhuma fonte confirmada':malformed?'{}':JSON.stringify(generated())}]}}]})};
 };
 const save=async r=>{saved++;if(saveFail)throw Object.assign(Error('Gravação indisponível'),{status:503});return {report:r};};
 try{return await fn({calls,phases,save,stats:()=>({reserved,refunded,saved,released})});}finally{global.fetch=before.fetch;usage.reserve=before.reserve;usage.refund=before.refund;jobs.acquire=before.acquire;if(before.key===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=before.key;}
}
test('research receives public context only; private interpretation receives relevant declared information',async()=>fixture(async f=>{
 const r=await engine.run('https://fixture.invalid','key',user,args(),f.save);
 const research=f.calls.find(c=>JSON.parse(c.opt.body||'{}').tools),payload=JSON.parse(research.opt.body).contents;
 const publicText=JSON.stringify(payload);assert(publicText.includes('São Paulo'));assert(!publicText.includes('Privada'));assert(!publicText.includes('4321'));assert(!publicText.includes(answers.situation));
 const organized=f.calls.find(c=>JSON.parse(c.opt.body||'{}').systemInstruction);const input=JSON.parse(JSON.parse(organized.opt.body).contents[0].parts[0].text);
 assert.equal(input.card.id,'diagnosis:publico');assert.equal(input.context.revenue.value,4321);assert.equal(input.reviewed_reference[0].standard,'Roteiro oficial atualizado');assert.equal(input.personalization.business,'Empresa Privada');
 assert(organized.url.includes('configured-fixture-model'));assert.equal(r.report.engine,'personalized-v2');assert.deepEqual(f.stats(),{reserved:1,refunded:0,saved:1,released:1});assert.deepEqual(f.phases,['research','organizing','saving','complete']);
}));
test('price guidance does not make an unnecessary public search',async()=>fixture(async f=>{
 await engine.run('https://fixture.invalid','key',user,args('diagnosis:preco'),f.save);assert(!f.calls.some(c=>JSON.parse(c.opt.body||'{}').tools));
}));
for(const options of [{providerFail:true},{malformed:true},{saveFail:true}])test('failed generation or persistence refunds the interaction and releases the account job '+JSON.stringify(options),async()=>fixture(async f=>{
 await assert.rejects(engine.run('https://fixture.invalid','key',user,args('diagnosis:preco'),f.save),e=>e.refunded===true);
 assert.equal(f.stats().reserved,1);assert.equal(f.stats().refunded,1);assert.equal(f.stats().released,1);assert.equal(f.stats().saved,options.saveFail?1:0);
},options));
test('incomplete external search still yields explicit limited advice without fabricated sources',async()=>fixture(async f=>{
 const r=await engine.run('https://fixture.invalid','key',user,args(),f.save);assert.equal(r.report.research.sources.length,0);assert(r.report.research.limitations.length);assert.equal(f.stats().refunded,0);
},{researchFail:true}));
test('job lock excludes another simultaneous generation and exposes progress only to the same context',async()=>{
 const before=global.fetch;let current=null;const context={item_id:'diagnosis:preco',company_id:null,niche:'Serviços'};
 global.fetch=async(url,opt={})=>{let data=[];if(opt.method==='POST'){if(!current){current=JSON.parse(opt.body);data=[current];}}else if(opt.method==='PATCH'){if(url.includes(current?.data.token)){current.data=JSON.parse(opt.body).data;data=[current];}}else if(opt.method==='DELETE'){current=null;}else data=current?[current]:[];return {ok:true,json:async()=>data};};
 try{const job=await jobs.acquire('https://fixture.invalid','key',user,context);await assert.rejects(jobs.acquire('https://fixture.invalid','key',user,context),e=>e.status===429);await job.stage('organizing');assert.equal((await jobs.status('https://fixture.invalid','key',user,context)).stage,'organizing');assert.equal((await jobs.status('https://fixture.invalid','key',user,{...context,niche:'Outro'})).stage,null);await job.release();assert.equal((await jobs.status('https://fixture.invalid','key',user,context)).stage,null);}finally{global.fetch=before;}
});
test('rich reports escape all supplied text and printable checklists keep the chosen state',()=>{
 const window={},ctx={window,URL};vm.createContext(ctx);vm.runInContext(fs.readFileSync(require.resolve('../consultation-report.js'),'utf8'),ctx);
 const r=normalize(generated());r.title='<img src=x onerror=alert(1)>';r.research.observations=[{text:'<script>bad()</script>',source_url:'javascript:alert(1)'}];const html=window.MivConsultationReport.html(r);assert(!html.includes('<img'));assert(!html.includes('<script>'));assert(!html.includes('href="javascript'));assert(html.includes('&lt;img'));
 const items=['ok','improve','investigate'].map(s=>({dataset:{consultCheckState:s},hidden:false})),count={},select={value:'improve',closest:()=>({querySelectorAll:()=>items,querySelector:()=>count})};window.MivConsultationReport.bind({querySelectorAll:()=>[select]});assert.deepEqual(items.map(i=>i.hidden),[true,false,true]);assert.match(count.textContent,/1 pontos/);
 const history=fs.readFileSync(require.resolve('../analysis-history.js'),'utf8');assert(history.includes("host.querySelector('.miv-consult-report')?.outerHTML"));
});
