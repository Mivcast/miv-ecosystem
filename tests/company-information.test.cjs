const test=require('node:test'),assert=require('node:assert/strict');
const config=require('../company-information-config.js'),service=require('../private/company-information-service.cjs');
const calc=require('../private/market-research-v2.cjs').calculations;
const user={id:'11111111-1111-4111-8111-111111111111'},company='22222222-2222-4222-8222-222222222222';
const original={company_id:company,owner_name:'Não enviar responsável',business_type:'SaaS',average_ticket:0,current_goals:'Validar procura',information_revision:0,information:{stage:{value:'Somente uma ideia',status:'known',updated_at:'2026-12-01T00:00:00Z'}},updated_at:'2026-12-01T00:00:00Z'};
async function fixture(fn,options={}){const before=global.fetch,calls=[],p=structuredClone(original),c={id:company,name:'Não enviar nome',city:'São Paulo',state:'SP',updated_at:original.updated_at};
 global.fetch=async(url,opt={})=>{calls.push({url,opt});let data=[];
  if(url.includes('/company_users?'))data=options.member===false?[]:[{company_id:company}];
  else if(url.includes('/companies?'))data=[structuredClone(c)];
  else if(url.includes('/company_profiles?'))data=[structuredClone(p)];
  else if(url.includes('/rpc/save_company_information')){const v=JSON.parse(opt.body);if(options.conflict)data={conflict:true};else{Object.assign(p,v.p_profile_patch);Object.assign(c,v.p_company_patch);p.information={...p.information,...v.p_information};p.information_revision++;data={saved:true};}}
  return {ok:true,json:async()=>data};};try{return await fn({calls,p,c});}finally{global.fetch=before;}}

test('one registry maps existing profile fields and configures all 20 independent analyses',()=>{
 assert.equal(Object.keys(config.methods).filter(k=>!k.startsWith('card:')).length,20);assert.equal(Object.keys(config.views).length,8);
 assert.equal(config.fields.ticket.column,'average_ticket');assert.equal(config.fields.model.column,'business_type');
 for(const [id,m] of Object.entries(config.methods)){assert(m.essential.length,id);for(const key of [...m.essential,...m.complementary,...m.conditional||[]])assert(config.fields[key],id+':'+key);}
});
test('relevant context excludes private identity and irrelevant operating numbers for an idea',async()=>fixture(async()=>{
 const state=await service.load('https://fixture.invalid','key',user,company),context=service.contextFrom(state,'mercado');
 assert(!context.owner);assert(!context.business);assert(!JSON.stringify(context).includes(original.owner_name));
 assert(!service.contextFrom(state,'indicadores').revenue);assert.equal(state.values.ticket.value,0);assert.equal(state.values.ticket.status,'known');
}));
test('another company is denied before reading company data',async()=>fixture(async({calls})=>{
 await assert.rejects(service.load('https://fixture.invalid','key',user,company),e=>e.status===403);
 assert(!calls.some(c=>c.url.includes('/company_profiles?')));
},{member:false}));
test('unknown, not applicable, withheld and approximate remain distinct from performance',()=>{
 const values=service.validateEdits([{key:'budget',status:'unknown',value:999},{key:'capital',status:'withheld'},{key:'facade',status:'not_applicable'},{key:'ticket',status:'known',value:0,approximate:true}]);
 assert.equal(values[0].value,'');assert.equal(values[1].status,'withheld');assert.equal(values[2].status,'not_applicable');assert.equal(values[3].value,0);assert(values[3].approximate);
 for(const value of ['', ' ',true,-1,'NaN',[],{}])assert.throws(()=>service.validateEdits([{key:'budget',status:'known',value}]));
 for(const key of ['__proto__','constructor','invented'])assert.throws(()=>service.validateEdits([{key,status:'known',value:'texto'}]));
});
test('editing a real known value needs confirmation and a matching version',async()=>fixture(async({calls})=>{
 const state=await service.load('https://fixture.invalid','key',user,company),input={company_id:company,version:state.version,edits:[{key:'ticket',status:'known',value:100}]};
 await assert.rejects(service.save('https://fixture.invalid','key',user,input),e=>e.status===409);
 await assert.rejects(service.save('https://fixture.invalid','key',user,{...input,version:'stale',confirm_changes:true}),e=>e.status===409);
 assert(!calls.some(c=>c.url.includes('/rpc/save_company_information')));
 const saved=await service.save('https://fixture.invalid','key',user,{...input,confirm_changes:true});assert.equal(saved.state.values.ticket.value,100);
 const row=JSON.parse(calls.find(c=>c.url.includes('/rpc/save_company_information')).opt.body);assert.equal(row.p_user_id,user.id);assert.equal(row.p_profile_patch.average_ticket,100);assert(!('value' in row.p_information.ticket));
}));
test('simulated values can inform one analysis without replacing company facts',async()=>fixture(async({calls,p})=>{
 const state=await service.load('https://fixture.invalid','key',user,company);
 const result=await service.save('https://fixture.invalid','key',user,{company_id:company,version:state.version,analysis_id:'mercado',scenario:true,edits:[{key:'unit_price',status:'known',value:100}]});
 assert(result.scenario);assert.equal(result.context.unit_price.value,100);assert.equal(p.average_ticket,0);assert(!calls.some(c=>c.url.includes('/rpc/save_company_information')));
}));
test('database revision conflicts are not reported as saved',async()=>fixture(async()=>{
 const state=await service.load('https://fixture.invalid','key',user,company);await assert.rejects(service.save('https://fixture.invalid','key',user,{company_id:company,version:state.version,edits:[{key:'budget',status:'known',value:10}]}),e=>e.status===409);
},{conflict:true}));
test('financial calculations use supplied numbers and omit unknown or invalid denominators',()=>{
 const f=value=>({status:'known',value});const rows=calc({unit_price:f(100),unit_cost:f(60),fixed_costs:f(4000)});assert.equal(rows[0].value,40);assert.equal(rows[1].value,100);
 assert.equal(calc({unit_price:f(100),unit_cost:f(110),fixed_costs:f(4000)}).length,1);
 assert.equal(calc({unit_price:f(0),unit_cost:f(0)}).length,0);assert.equal(calc({unit_price:f(100),unit_cost:{status:'unknown',value:''}}).length,0);
});

test('the same analysis selects relevant metrics by business model and stage',()=>{
 assert(config.keysForAnalysis('indicadores',{model:{value:'SaaS'}}).includes('mrr'));
 assert(!config.keysForAnalysis('indicadores',{model:{value:'Comércio físico'}}).includes('mrr'));
 assert(!config.keysForAnalysis('presenca',{model:{value:'Comércio eletrônico'}}).includes('facade'));
 assert.deepEqual(config.keysForAnalysis('constructor'),[]);
});

test('every business field explains the actual answer and stage choices retain their stored values',()=>{
 for(const field of Object.values(config.fields)){
  assert(field.question?.endsWith('?'),field.id);
  assert(field.help?.length>5,field.id);
  if(field.options){assert(!field.options.includes('Informado'));assert(!field.options.includes('Não sei'));}
 }
 for(const stage of ['Somente uma ideia','Planejando começar','Começando agora','Já atua no mercado']){
  assert(config.fields.stage.options.includes(stage));assert(config.fields.stage.optionLabels[stage]);
  assert.equal(service.validateEdits([{key:'stage',status:'known',value:stage}])[0].value,stage);
 }
 assert(config.fields.offers.help.includes('neurologia'));
 assert(config.fields.goals.suggestions.length>1);
});

test('completion distinguishes actual data, zero, blanks and answers without a value',()=>{
 const keys=['team','budget','goals','stage','offers','city'];
 const result=config.completion(keys,{team:{status:'known',value:0},budget:{status:'withheld'},goals:{status:'unknown'},stage:{status:'known',value:'  '},offers:{status:'known',value:'Consultas'}});
 assert.deepEqual(result,{total:6,filled:2,missing:4,answeredWithoutValue:2});
 assert.deepEqual(config.completion([],{}),{total:0,filled:0,missing:0,answeredWithoutValue:0});
});

test('15 optional business conditions reuse shared fields once and explain why they matter',()=>{
 assert.equal(config.foundations.length,15);
 const keys=config.foundations.flatMap(c=>c.keys);assert.equal(new Set(keys).size,keys.length);
 for(const c of config.foundations){assert(c.description.length>35);assert(c.why.length>60);for(const key of c.keys)assert(config.fields[key],key);}
 for(const id of Object.keys(config.methods))for(const key of config.foundationKeys)assert(config.candidateKeys(id).includes(key),id+': '+key);
 assert.equal(config.fields.model.column,'business_type');assert.equal(config.fields.channels.column,'current_channels');assert(config.fields.operation.options.includes('B2G'));
 const edits=service.validateEdits([{key:'financial_band',status:'known',value:'Sem verba disponível'},{key:'offer_type',status:'known',value:'Serviços'},{key:'maturity',status:'unknown'}]);assert.equal(edits[2].value,'');
});

test('personalized copy distinguishes a planned business without inventing an existing operation',()=>{
 const value=x=>({status:'known',value:x});const values={owner:value('Fabiano Silva'),business:value('Clínica Dr. Fabiano'),stage:value('Planejando começar')};
 const p=config.presentation(values);assert.equal(p.name,'Fabiano');assert(p.prelaunch);
 assert.match(config.marketDescription(p),/Clínica Dr. Fabiano/);assert.match(config.marketDescription(p),/poderá atuar/);assert.match(config.personalIntroduction(p),/^Fabiano,/);
 assert(!config.marketDescription(config.presentation({})).includes('undefined'));
 assert(!config.keysForAnalysis('indicadores',values).includes('revenue'));
 assert.equal(config.presentation({}, {full_name:'Ana Souza'}).name,'Ana');
});
