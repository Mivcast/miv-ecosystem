const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture({accepted=false,blockedStorage=false}={}){
 const selectors=['#welcomeStatus','#welcomeName','#welcomePhone','#welcomeNiche','#welcomeConsent','#welcomeGeneral','.niche-welcome-dismiss','form'],nodes=new Map(selectors.map(key=>[key,{value:'',textContent:'',checked:false,disabled:false,focus(){}}]));
 const buttons=[nodes.get('#welcomeGeneral'),nodes.get('.niche-welcome-dismiss'),{}],events={},calls=[],stored=new Map(accepted?[['mivGeneralExperience','1']]:[]);
 const welcome={open:false,setAttribute(){},querySelector:key=>nodes.get(key),querySelectorAll:()=>buttons,addEventListener:(name,fn)=>events[name]=fn,showModal(){this.open=true},close(){this.open=false;queueMicrotask(()=>events.close?.());}};
 nodes.get('form').reset=()=>{for(const node of nodes.values()){node.value='';node.checked=false;}};
 const context={window:{},mivUser:null,state:{profile:{niche:'Visão geral para negócios'}},niches:{},applyTheme(niche){context.state.profile.niche=niche},getCompanyProfile:()=>({}),sessionStorage:{getItem:key=>stored.get(key),setItem(key,value){if(blockedStorage)throw Error('Storage unavailable');stored.set(key,value)}},localStorage:{getItem:()=>null,setItem:(key,value)=>calls.push({stored:key,value})},document:{createElement:()=>welcome,body:{append(){}}},crypto:{randomUUID:()=> 'fixture-request'},AbortSignal,queueMicrotask,fetch:async(url,options)=>{calls.push({body:JSON.parse(options.body)});return {ok:true,json:async()=>({saved:true})}}};
 const source=fs.readFileSync(require.resolve('../niche-profile.js'),'utf8');vm.createContext(context);vm.runInContext(source.slice(0,source.indexOf(' function offerForEvent('))+`function refresh(){}function apply(niche){originalApply(niche)}window.flow={choose,requireNiche};})();`,context);
 return {flow:context.window.flow,welcome,nodes,calls,stored,context};
}
test('general experience skips empty contact fields, resumes once and stays accepted for subsequent actions',async()=>{
 const f=fixture();let resumed=0;assert.equal(f.flow.requireNiche(()=>resumed++),false);assert(f.welcome.open);await f.flow.choose(true);assert.equal(resumed,1);assert.equal(f.welcome.open,false);assert.equal(f.calls.length,0);assert.equal(f.nodes.get('#welcomeStatus').textContent,'');assert.equal(f.stored.get('mivGeneralExperience'),'1');assert.equal(f.flow.requireNiche(()=>resumed++),true);assert.equal(resumed,1);
});
test('general experience works with unavailable browser storage and ignores an unsubmitted niche or opt-in',async()=>{
 const f=fixture({blockedStorage:true});f.flow.requireNiche(()=>{});f.nodes.get('#welcomeNiche').value='Restaurante';f.nodes.get('#welcomeConsent').checked=true;await f.flow.choose(true);assert.equal(f.welcome.open,false);assert.equal(f.calls.length,0);assert.equal(f.context.state.profile.niche,'Visão geral para negócios');assert.equal(f.flow.requireNiche(()=>{}),true);
});
test('an accepted general experience survives a reload in the same session without a contact profile',()=>{
 const f=fixture({accepted:true});assert.equal(f.flow.requireNiche(()=>{}),true);assert.equal(f.welcome.open,false);assert.equal(f.calls.length,0);
});
test('personalization still validates contacts and stores only the explicit optional consent choice',async()=>{
 const f=fixture();let resumed=0;f.flow.requireNiche(()=>resumed++);f.nodes.get('#welcomeNiche').value='Restaurante';await f.flow.choose(false);assert.match(f.nodes.get('#welcomeStatus').textContent,/nome e um telefone/);assert.equal(f.calls.length,0);assert(f.welcome.open);f.nodes.get('#welcomeName').value='Pessoa de teste';f.nodes.get('#welcomePhone').value='(11) 99999-0000';await f.flow.choose(false);assert.equal(f.calls.find(c=>c.body).body.consent,false);assert.equal(f.calls.find(c=>c.body).body.niche,'Restaurante');assert.equal(resumed,1);assert.equal(f.welcome.open,false);
});
