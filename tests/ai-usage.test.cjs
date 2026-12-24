const test=require('node:test'),assert=require('node:assert/strict');
const usage=require('../private/ai-usage-service.cjs'),mark=require('../api/mark-ai.js');
const user={id:'11111111-1111-4111-8111-111111111111'};
async function fixture(fn,{start=0,exists=true,providerError=false}={}){
 const old=global.fetch,env={...process.env};let count=start,present=exists;const calls=[];
 Object.assign(process.env,{SUPABASE_URL:'https://qa.invalid',SUPABASE_PUBLISHABLE_KEY:'fixture',SUPABASE_SECRET_KEY:'fixture',GEMINI_API_KEY:'fixture'});
 global.fetch=async(url,opt={})=>{calls.push({url,opt});let data=[],status=200;
  if(url.includes('/auth/v1/user'))data=user;
  else if(url.includes('/user_subscriptions?'))data=[{plan:'pro',current_period_end:'2099-01-01'}];
  else if(url.includes('/subscription_plans?'))data=[{mark_monthly_limit:80}];
  else if(url.includes('/mark_ai_settings?'))data=[{model_name:'fixture',web_mode:'never'}];
  else if(url.includes('/mark_ai_usage?')){
   if(opt.method==='POST'){if(present)data=[];else{count=JSON.parse(opt.body).interactions;present=true;data=[{interactions:count}];}}
   else if(opt.method==='PATCH'){const match=url.match(/interactions=eq\.(\d+)/);if(!match||Number(match[1])!==count)data=[];else{count=JSON.parse(opt.body).interactions;data=[{interactions:count}];}}
   else data=present?[{interactions:count}]:[];
  }else if(url.includes('generativelanguage.googleapis.com')){status=providerError?502:200;data={candidates:[{content:{parts:[{text:'Resposta demonstrativa do MARK.'}]}}]};}
  return {ok:status<400,status,json:async()=>data,text:async()=>JSON.stringify(data)};
 };
 try{return await fn({count:()=>count,calls});}finally{global.fetch=old;for(const k of ['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','SUPABASE_SECRET_KEY','GEMINI_API_KEY'])if(env[k]===undefined)delete process.env[k];else process.env[k]=env[k];}
}
test('two simultaneous first reservations cannot overwrite each other',async()=>fixture(async state=>{
 const tickets=await Promise.all([usage.reserve('https://qa.invalid','fixture',user),usage.reserve('https://qa.invalid','fixture',user)]);assert.equal(state.count(),2);assert.deepEqual(tickets.map(t=>t.used).sort(),[1,2]);
},{exists:false}));
test('only one simultaneous request can take the last monthly interaction',async()=>fixture(async state=>{
 const outcomes=await Promise.allSettled([usage.reserve('https://qa.invalid','fixture',user),usage.reserve('https://qa.invalid','fixture',user)]);assert.equal(state.count(),80);assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);assert.equal(outcomes.find(x=>x.status==='rejected').reason.status,429);
},{start:79}));
test('refund preserves another successful reservation',async()=>fixture(async state=>{
 const first=await usage.reserve('https://qa.invalid','fixture',user);await usage.reserve('https://qa.invalid','fixture',user);await usage.refund('https://qa.invalid','fixture',user,first);assert.equal(state.count(),1);
}));
async function callMark(){let status=200,body;const res={setHeader(){},status(v){status=v;return this},json(v){body=v;return v}};await mark({method:'POST',headers:{authorization:'Bearer fixture'},body:{question:'Como organizar a próxima ação?',context:{route:'home'}}},res);return {status,body};}
test('normal MARK chat shares the same reservation counter',async()=>fixture(async state=>{
 await usage.reserve('https://qa.invalid','fixture',user);const r=await callMark();assert.equal(r.status,200);assert.equal(state.count(),2);assert.equal(r.body.usage.used,2);assert.equal(r.body.usage.limit,80);
}));
test('a failed normal MARK response also returns its reserved interaction',async()=>fixture(async state=>{
 const r=await callMark();assert.equal(r.status,502);assert.equal(state.count(),0);
},{providerError:true}));
