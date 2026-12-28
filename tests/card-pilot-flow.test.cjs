const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
function flowFixture({saved=null}={}){
 const nodes=new Map(),markup=[];let html='',collects=0,generations=0;const requests=[];
 const node=key=>{if(!nodes.has(key))nodes.set(key,{disabled:false,textContent:'',innerHTML:'',replaceChildren(){this.innerHTML='';},append(){},querySelector:selector=>node(key+' '+selector)});return nodes.get(key);};
 const panel={isConnected:true,closest:()=>({scrollTo(){}}),querySelector:node,querySelectorAll:()=>[node('[data-card-new]'),node('[data-card-saved]')]};Object.defineProperty(panel,'innerHTML',{get:()=>html,set:v=>{html=v;markup.push(v);}});
 const window={MivCardContext:{ownerScope:()=> 'owner'},MivCompanyInformation:{collect:async(host,method,options)=>{collects++;assert.equal(method,'card:diagnosis:publico');assert.match(options.continueLabel,/Confirmar e gerar análise/);return {scenario:false,overrides:[]};}},MivConsultationReport:{progress:()=>'<p>Estamos preparando…</p>',bind(){}},dispatchEvent(){}};
 const ctx={window,crypto:{randomUUID:()=> 'request-id'},setInterval:()=>1,clearInterval(){},Event:class{},loadWorkspaceFromSupabase:async()=>{},document:{querySelectorAll:()=>[]}};
 vm.createContext(ctx);vm.runInContext(read('card-analysis-flow.js'),ctx);
 const api=async(action,id,input)=>{requests.push({action,id,input});if(action==='consultation-load')return {saved};if(action==='consultation-save'){generations++;return {report:{title:'Público ideal',context_used:{}}};}return {};};
 return {panel,nodes,markup,requests,window,api,stats:()=>({collects,generations}),options:{api,context:()=>({user:'owner',niche:'Comércio'}),scope:()=> 'scope',reportHTML:()=>'<article class="miv-consult-report">Relatório</article>'}};
}
test('opening an analysis displays saved state without an interview or an automatic charged generation',async()=>{
 const f=flowFixture();await f.window.MivCardAnalysisFlow.mount(f.panel,'diagnosis:publico',{context_method:'card:diagnosis:publico'}, {},f.options);
 assert.deepEqual(f.stats(),{collects:0,generations:0});assert(f.markup.join('').includes('Ver análise já gerada'));assert(!f.markup.join('').includes('<textarea'));assert(!f.markup.join('').includes('Mediano'));
 await f.nodes.get('[data-card-new]').onclick();assert.deepEqual(f.stats(),{collects:1,generations:1});const save=f.requests.find(r=>r.action==='consultation-save');assert.equal(save.input.context_only,true);assert.equal(save.input.generate_personalized,true);assert.equal(save.input.answers,undefined);assert.equal(save.input.request_id,'request-id');assert.equal(f.nodes.get('[data-card-new]').disabled,false);
});
test('reopening the saved result never collects company data or generates another version',async()=>{
 const f=flowFixture({saved:{report:{title:'Resultado já salvo'}}});await f.window.MivCardAnalysisFlow.mount(f.panel,'diagnosis:publico',{}, {},f.options);assert.deepEqual(f.stats(),{collects:0,generations:0});assert(f.nodes.get('[data-card-result]').innerHTML.includes('Relatório'));assert.match(f.nodes.get('[data-card-status]').textContent,/não usa outra interação/);
});
test('department cards mount only the pilot-style analysis; the full consultancy retains its separate assessment',async()=>{
 const source=read('evolution.js'),start=source.indexOf('  async function openAssessmentCard('),end=source.indexOf('  function openComplete(',start),body=source.slice(start,end);const mounted=[];
 const ctx={mivUser:{id:'owner'},rows:()=>[{card:{id:'publico',title:'Público ideal'}}],dialog:(title,html)=>{assert(!html.includes('ev-card-assessment'));return {querySelector:()=> 'host'};},window:{MivConsultation:{mount:(host,id)=>mounted.push({host,id})}}};vm.createContext(ctx);vm.runInContext(body+';this.open=openAssessmentCard',ctx);await ctx.open('publico');assert.deepEqual(mounted,[{host:'host',id:'diagnosis:publico'}]);assert(!body.includes('assessmentQuestion'));assert(source.slice(end).includes('ev-wizard-question'));
});
test('thermometer refreshes mutate ring and label nodes without rebuilding shelves, forms or scroll',()=>{
 const source=read('department-journey.js'),start=source.indexOf(' function refreshThermometers()'),end=source.indexOf(' function requestArea(',start),body=source.slice(start,end),attrs={'stroke-dashoffset':'100'},text={textContent:'—'};
 const ring={querySelector:()=>({getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v}),getAttribute:()=>null};ring.querySelector=selector=>selector==='b'?text:{getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v};
 const ctx={renderMap(){},document:{querySelectorAll:()=>[{dataset:{thermometer:'market'},querySelector:()=>ring}]},areas:[{id:'market'}],thermometer:()=>({percent:56}),thermometerValue:()=> '56%',setText:(el,v)=>el.textContent=v,state:{route:'environments'}};
 vm.createContext(ctx);vm.runInContext(body+';refreshThermometers()',ctx);assert.equal(text.textContent,'56%');assert.equal(attrs['stroke-dashoffset'],'44');assert(!body.includes('innerHTML'));assert(!body.includes('scrollTo'));assert(!body.includes('renderLocalCentral'));assert(source.includes("window.addEventListener('miv:department-check-updated',refreshThermometers)"));
});
test('same-owner thermometer refresh keeps prior answers visible until new data arrives',async()=>{
 const source=read('department-check.js'),start=source.indexOf(' async function load('),end=source.indexOf(' function results(',start),body=source.slice(start,end);let complete,refreshes=0;
 const ctx={scope:()=> 'owner',context:()=>({user:'owner'}),api:()=>new Promise(r=>complete=r),refresh:()=>refreshes++,Date};
 vm.createContext(ctx);vm.runInContext("let snapshot={answers:{market:{answer:2}},departments:[]},loadedScope='owner',inflight=null,epoch=0,lastAttempt=0,lastAttemptScope='',version=0;"+body+";this.run=load;this.current=()=>snapshot;",ctx);
 const pending=ctx.run(true);assert.equal(ctx.current().answers.market.answer,2);assert.equal(refreshes,0);complete({answers:{market:{answer:2}},departments:[]});await pending;assert.equal(refreshes,0);
 const update=ctx.run(true);complete({answers:{market:{answer:1}},departments:[]});await update;assert.equal(refreshes,1);assert.equal(ctx.current().answers.market.answer,1);
});
