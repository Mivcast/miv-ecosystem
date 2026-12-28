const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');

test('generated badges follow persisted card history and clear on niche or account changes',async()=>{
 const listeners={},classes=new Set();let badge=null,niche='Médico',requestCount=0;
 const card={dataset:{analysisItem:'diagnosis:mercado'},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},querySelector:selector=>selector==='[data-analysis-generated]'?badge:{prepend:node=>badge=node}};
 const host={dataset:{},isConnected:true,innerHTML:'',querySelectorAll:()=>[],querySelector:()=>({textContent:''})};
 const document={querySelector:()=>({}),querySelectorAll:selector=>selector==='[data-analysis-item]'?[card]:[host],createElement:()=>({dataset:{},remove:()=>badge=null})};
 const window={addEventListener:(name,fn)=>listeners[name]=fn,MivNiche:{current:()=>niche},MivCompanyInformation:{request:async()=>{requestCount++;return {runs:[{id:'saved',item_id:'diagnosis:mercado',niche:'Médico',title:'Mercado',created_at:'2026-09-14'}]};}}};
 const sandbox={window,document,mivUser:{id:'owner'},mivActiveCompanyId:null,MutationObserver:class{observe(){}},setTimeout,clearTimeout};
 vm.runInNewContext(fs.readFileSync(require.resolve('../analysis-history.js'),'utf8'),sandbox);await new Promise(setImmediate);
 assert.equal(requestCount,1);assert.equal(badge.textContent,'✓ Análise gerada · 1 versão salva');assert(classes.has('has-generated-analysis'));
 await window.MivAnalysisHistory.mount();assert.equal(requestCount,1);
 niche='Restaurante';await window.MivAnalysisHistory.mount();assert.equal(badge,null);assert(!classes.has('has-generated-analysis'));
 niche='Médico';await window.MivAnalysisHistory.mount();assert(badge);
 sandbox.mivUser=null;listeners['miv-session-ready']();await new Promise(setImmediate);assert.equal(badge,null);assert.equal(requestCount,1);
});
