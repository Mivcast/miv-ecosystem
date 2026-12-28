const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class Element{
 closest(){return this.dialog||(this.dialog={scrollTop:700});}
 constructor(){this.dataset={};this.isConnected=true;this.children=new Map();this.html='';this.textContent='';}
 set innerHTML(v){this.html=v;this.children.clear();}get innerHTML(){return this.html;}
 querySelector(selector){if(selector==='[data-market-workspace]')return null;if(!this.children.has(selector))this.children.set(selector,new Element());return this.children.get(selector);}
 querySelectorAll(selector){if(selector==='[data-market-run]')return [Object.assign(this.querySelector(selector),{dataset:{marketRun:'33333333-3333-4333-8333-333333333333'}})];return [];}
 prepend(el){this.panel=el;}append(){}replaceChildren(...items){this.textContent=items.join('');}
}
test('reopening a card lists saved versions and opening one never starts another research',async()=>{
 const calls=[],host=new Element(),window={MivCardContext:{scope:()=> 'owner',ownerScope:()=> 'owner',context:()=>({niche:'Médico',company_id:null,user:'u'})}},user={id:'u'};
 const report={niche:'Médico',region:'Brasil',researched_at:'2026-12-26T12:00:00Z',statistics:[],observations:[],opportunities:[],risks:[],projections:[],scenarios:[],actions:[],gaps:[],sources:[]};
 const sandbox={window,mivUser:user,mivSupabase:{auth:{getSession:async()=>({data:{session:{user,access_token:'fixture'}}})}},document:{createElement:()=>new Element(),createTextNode:v=>v},URL,URLSearchParams,AbortSignal,fetch:async url=>{const action=new URL('https://fixture.invalid'+url).searchParams.get('action');calls.push(action);return {ok:true,json:async()=>action==='market-report-list'?{runs:[{id:'33333333-3333-4333-8333-333333333333',niche:'Médico',created_at:report.researched_at}],legacy:[]}:{run:{report}}};}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../market-report.js'),'utf8'),sandbox);await window.MivMarketReport.mount(host);
 assert.equal(host.panel.closest('dialog').scrollTop,0);
 assert.deepEqual(calls,['market-report-list']);assert(host.panel.querySelector('[data-market-result]').innerHTML.includes('Ver última análise gerada'));
 host.panel.closest('dialog').scrollTop=700;
 await host.panel.querySelector('[data-market-result]').querySelector('[data-market-run]').onclick();assert.deepEqual(calls,['market-report-list','analysis-run-load']);assert(host.panel.querySelector('[data-market-result]').innerHTML.includes('Imprimir / salvar PDF'));assert(!calls.includes('market-report-generate'));assert.equal(host.panel.closest('dialog').scrollTop,0);
});

test('new research uses one combined intake and keeps its corrected activity, region and scenario',async()=>{
 const calls=[],host=new Element(),user={id:'u'};let confirmations=0,intakes=0;
 const window={MivCardContext:{scope:()=> 'owner',ownerScope:()=> 'owner',context:()=>({niche:'Médico',company_id:null,user:'u'}),confirm:()=>{confirmations++;throw Error('A separate confirmation must not open');}},MivCompanyInformation:{collect:async(element,id,options)=>{intakes++;assert.equal(id,'mercado');assert.equal(options.region,'Votuporanga / SP');return {niche:'Neurologista',region:'São Paulo',confirmed:true,scenario:true,overrides:[{key:'goals',status:'known',value:'Iniciar consultório'}]};}}};
 let generated;
 const sandbox={window,mivUser:user,mivSupabase:{auth:{getSession:async()=>({data:{session:{user,access_token:'fixture'}}})}},document:{createElement:()=>new Element(),createTextNode:v=>v},URL,URLSearchParams,AbortSignal,crypto:{randomUUID:()=> 'fixture-run'},getCompanyProfile:()=>({city:'Votuporanga',region:'SP'}),setInterval:()=>1,clearInterval:()=>{},Event:class{},fetch:async(url,options)=>{const action=options.method==='POST'?JSON.parse(options.body).action:new URL('https://fixture.invalid'+url).searchParams.get('action');calls.push(action);if(action==='market-report-generate'){generated=JSON.parse(options.body);return {ok:false,status:503,json:async()=>({error:'Fixture research unavailable'})};}return {ok:true,json:async()=>({runs:[],legacy:[]})};}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../market-report.js'),'utf8'),sandbox);await window.MivMarketReport.mount(host);await host.panel.querySelector('[data-market-new]').onclick();
 assert.equal(confirmations,0);assert.equal(intakes,1);assert.deepEqual(calls,['market-report-list','market-report-generate']);assert.equal(generated.niche,'Neurologista');assert.equal(generated.region,'São Paulo');assert.equal(generated.scenario,true);assert.equal(generated.overrides[0].key,'goals');assert.equal(generated.confirmed,true);assert(!('user' in generated));assert.equal(host.panel.closest('dialog').scrollTop,0);
});
