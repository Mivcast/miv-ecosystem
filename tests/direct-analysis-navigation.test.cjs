const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

test('login resumes the selected analysis without routing away from its environment',()=>{
 const source=fs.readFileSync(require.resolve('../app.js'),'utf8');
 const start=source.indexOf('function runPendingAuthAction()');
 const end=source.indexOf('let dynamicCatalogReady',start);
 const calls=[],queued=[];
 const context={pendingAuthAction:{type:'diagnosis',pointId:'mercado-q1'},route:name=>calls.push(['route',name]),setTimeout:callback=>queued.push(callback),window:{MivEvolution:{openSolution:id=>calls.push(['solution',id])}}};
 vm.createContext(context);vm.runInContext(source.slice(start,end),context);
 assert.equal(context.runPendingAuthAction(),true);
 assert.equal(context.pendingAuthAction,null);
 queued.forEach(callback=>callback());
 assert.deepEqual(calls,[['solution','mercado-q1']]);
});

test('login resumes the entire selected card assessment before any solution',()=>{
 const source=fs.readFileSync(require.resolve('../app.js'),'utf8');
 const start=source.indexOf('function runPendingAuthAction()'),end=source.indexOf('let dynamicCatalogReady',start);
 const calls=[],queued=[];
 const context={pendingAuthAction:{type:'diagnosisCard',cardId:'mercado'},route:name=>calls.push(['route',name]),setTimeout:callback=>queued.push(callback),window:{MivEvolution:{openCard:id=>calls.push(['card',id]),openSolution:id=>calls.push(['solution',id])}}};
 vm.createContext(context);vm.runInContext(source.slice(start,end),context);
 assert.equal(context.runPendingAuthAction(),true);queued.forEach(callback=>callback());
 assert.deepEqual(calls,[['card','mercado']]);
});
