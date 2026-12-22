const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function setup(user={id:'fixture-user'}){
 const saved=new Map(),queued=[],auth=[];
 const q=Object.assign(['Pergunta oficial','Objetivo','Motivo'],{id:'base.mercado.demanda',summary:'Resumo oficial'});
 const context={markEsc:String,mivUser:user,mivActiveCompanyId:null,state:{profile:{niche:'Comércio'}},EVOLUTION_DATA:[{id:'base',title:'Base do Negócio',cards:[{id:'mercado',title:'Mercado e oportunidade',qs:[q]}]}],localStorage:{getItem:key=>saved.get(key)||null,setItem:(key,value)=>saved.set(key,value)},window:{MivDiagnosis:{queue:data=>queued.push(JSON.parse(JSON.stringify(data)))}},document:{getElementById:()=>null},openAuth:mode=>auth.push(mode),pendingAuthAction:null};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../evolution.js'),'utf8'),context);
 return {context,queued,auth,api:context.window.MivEvolution};
}
test('shared responses use the same scoped consultation store and are queued for cloud persistence',()=>{
 const {api,queued}=setup();
 assert.equal(api.saveQuickAnswers({'base.mercado.demanda':2}),true);
 assert.equal(api.localData()['base.mercado.demanda'].answer,2);
 assert.equal(queued.at(-1)['base.mercado.demanda'].answer,2);
 assert.equal(api.saveQuickAnswers({'unrelated.point':0}),false);
 assert.equal(api.localData()['base.mercado.demanda'].answer,2);
});
test('opening a guest card requests authentication for that card without reading a solution',async()=>{
 const {api,context,auth,queued}=setup(null);
 await api.openCard('mercado');
 assert.equal(context.pendingAuthAction.type,'diagnosisCard');
 assert.equal(context.pendingAuthAction.cardId,'mercado');
 assert.deepEqual(auth,['login']);
 assert.equal(queued.length,1); // Existing empty-store schema initialization, not a solution unlock.
 assert.equal(api.saveQuickAnswers({'base.mercado.demanda':2}),false);
});
