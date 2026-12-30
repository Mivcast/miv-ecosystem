const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {unique}=require('../department-catalog.js'),{summary}=require('../strategy-pilot.js');
test('administrative types agree with the native tool and specialist registries',()=>{
 const model=require('../department-catalog.js'),source=fs.readFileSync(require.resolve('../app.js'),'utf8'),context={};vm.createContext(context);vm.runInContext(source.match(/const bases=([^;]+);/)[0]+';this.nativeBases=bases;',context);
 for(const id of context.nativeBases.tools)assert.equal(model.typeOf({id}),'tools',id);
 for(const id of [...context.nativeBases.consult,...context.nativeBases.mivcast])assert.equal(model.typeOf({id}),'specialist',id);
 for(const tool of require('../business-tools-data.js').tools)assert.equal(model.typeOf(tool),'tools',tool.id);
 assert.equal(model.typeOf({id:'assessment:mercado'}),'assessment');assert.equal(model.typeOf({id:'diferenciacao'},require('../department-data.json').resources),'strategy');
});
test('department analysis aliases disappear before filtering, without removing different resources or orphan offers',()=>{
 const analysis={id:'assessment:mercado',assessment:'mercado',kind:'assessment'},strategy={id:'diferenciacao',kind:'resource',title:'Mercado e oportunidade'};
 const rows=[analysis,analysis,{id:'diagnosis:mercado',kind:'resource'},{id:'solution:opaque-question',kind:'resource'},strategy,{id:'external',kind:'resource',item:{commerce:{fulfillment_kind:'bundle',target_id:'mercado'}}},{id:'diagnosis:other',kind:'resource'},{id:'document',kind:'resource',item:{commerce:{fulfillment_kind:'document',target_id:'mercado'}}}];
 assert.deepEqual(unique(rows,[{id:'mercado',qs:[{id:'opaque-question'}]}]).map(e=>e.id),['assessment:mercado','diferenciacao','diagnosis:other','document']);
 assert.equal(rows.length,8);assert.strictEqual(unique(rows,[])[0],analysis);
});
test('a commercial analysis without a department assessment is displayed as its canonical analysis',()=>{
 const cards=[{id:'produto',qs:[{id:'product-question'}]}],canonical={id:'assessment:produto',assessment:'produto',kind:'assessment'},resolve=id=>id===canonical.id?canonical:null;
 assert.deepEqual(unique([{id:'diagnosis:produto',kind:'resource'},{id:'solution:product-question',kind:'resource'}],cards,resolve),[canonical]);
 assert.equal(unique([{id:'document',kind:'resource',title:'Produto'}],cards,resolve)[0].id,'document');
});
test('every official department removes diagnostic and question aliases while preserving its canonical analyses',()=>{
 const context={window:{}};vm.createContext(context);for(const file of ['evolution-data.js','diagnosis-official.js','diagnosis-guidance.js'])vm.runInContext(fs.readFileSync(require.resolve('../'+file),'utf8'),context);const cards=vm.runInContext('EVOLUTION_DATA.flatMap(s=>s.cards)',context);
 for(const area of require('../department-data.json').departments){const ids=[...new Set(area.steps.flatMap(s=>s.ids))].filter(id=>id.startsWith('assessment:'));const rows=ids.flatMap(id=>{const card=cards.find(c=>c.id===id.slice(11));assert(card,id);return [{id,assessment:card.id,kind:'assessment'},{id:'diagnosis:'+card.id,kind:'resource'},...card.qs.map(q=>({id:'solution:'+q.id,kind:'resource'}))];});assert.deepEqual(unique(rows,cards).map(e=>e.id),ids,area.id);}
});
test('pilot counts unknown and out-of-focus answers separately from problems and performance',()=>{
 const sections=[{items:[['a','A','Action A'],['b','B','Action B'],['c','C','Action C'],['d','D','Action D'],['e','E','Action E']]}];
 assert.deepEqual(summary(sections,{}).counts,{correct:0,improve:0,na:0,skip:0,pending:5});
 const result=summary(sections,{'0:a':'correct','0:b':'improve','0:c':'na','0:d':'skip','0:e':'invalid'});assert.equal(result.percent,80);assert.equal(result.reviewed,4);assert.equal(result.counts.pending,1);assert.equal(result.counts.na,1);
 assert.equal(summary([],{}).percent,0);
});
test('administrative resource choices include all new tools and retain commercial ownership links',async()=>{
 const service=require('../private/home-hub-service.cjs'),previous=global.fetch;
 global.fetch=async url=>({ok:true,json:async()=>url.includes('commerce_products?')?[{item_id:'diagnosis:mercado',title:'Mercado',fulfillment_kind:'bundle',target_id:'mercado',active:true,need:'organization'},{item_id:'inactive-product',title:'Inactive',fulfillment_kind:'document',active:false,need:'organization'}]:[]});
 try{const rows=await service.available('https://fixture.invalid','fixture'),tools=require('../business-tools-data.js').tools;for(const tool of tools){const row=rows.find(t=>t.id===tool.id);assert(row);assert.equal(row.department,tool.department);assert.equal(row.kind,'tools');}assert.equal(rows.find(t=>t.id==='diagnosis:mercado').commerce.target_id,'mercado');assert.equal(rows.find(t=>t.id==='diagnosis:mercado').commercialNeed,'organization');assert.equal(rows.find(t=>t.id==='inactive-product').commercialNeed,undefined);assert(!rows.find(t=>t.id==='assessment:mercado').title.includes('Autoavaliação'));const config={market:{title:'Mercado',heading:'Título',desc:'Descrição',importance:'Importância',order:tools.filter(t=>t.department==='market').map(t=>t.id),hiddenIds:[]}};assert.doesNotThrow(()=>require('../private/department-service.cjs').validateConfig(config,new Set(rows.map(t=>t.id))));}finally{global.fetch=previous;}
});
