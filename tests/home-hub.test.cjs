const test=require('node:test'),assert=require('node:assert/strict');
const home=require('../private/home-hub-service.cjs');
test('homepage validation preserves eight stable categories and accepts only registered resources',()=>{
 const doc=structuredClone(home.defaults);assert.equal(home.validate(doc).categories.length,8);
 for(const change of [d=>d.featured.push(d.featured[0]),d=>d.categories[0].id='forged',d=>d.categories[0].needs[0].ids=['private:unknown'],d=>d.categories[0]=null,d=>d.plans.pro.benefits=[]]){const invalid=structuredClone(doc);change(invalid);assert.throws(()=>home.validate(invalid),e=>e.status===400);}
 const title='<img src=x onerror=alert(1)>';doc.hero.title=title;assert.equal(home.validate(doc).hero.title,title); // rendered only as text
});
async function run(action,{admin=false,method='GET',body={},anonymous=false,conflict=false,origin='https://miv-ecosystem.vercel.app'}={}){
 const handler=require('../api/diagnoses.js'),original=global.fetch,keys=['SUPABASE_URL','SUPABASE_SECRET_KEY','SUPABASE_PUBLISHABLE_KEY'],before=keys.map(k=>process.env[k]);keys.forEach(k=>process.env[k]='fixture');let status,data;const calls=[];
 global.fetch=async(url,opt={})=>{calls.push({url,opt});let result;
 if(url.includes('/auth/v1/user'))result={id:'11111111-1111-4111-8111-111111111111'};
 else if(url.endsWith('/rpc/admin_access'))result=admin;
 else if(url.includes('/homepage_settings?'))result=opt.method==='PATCH'?(conflict?[]:[{revision:2}]):[{revision:1,document:home.defaults}];
 else if(/commerce_products\?|ecosystem_cards\?|learning_content\?/.test(url))result=[];
 else throw Error('Unexpected test path '+url);
 return {ok:true,json:async()=>result};};
 try{await handler({method,headers:{host:'miv-ecosystem.vercel.app',origin,...(anonymous?{}:{authorization:'Bearer fixture'})},query:{action},body:{action,...body}},{setHeader(){},status(n){status=n;return this;},json(v){data=v;},end(){}});return {status,data,calls};}finally{global.fetch=original;keys.forEach((k,i)=>before[i]===undefined?delete process.env[k]:process.env[k]=before[i]);}
}
test('shared homepage is public, authenticated administrative routes enforce stored admin/MFA',async()=>{
 const pub=await run('home-config',{anonymous:true});assert.equal(pub.status,200);assert.equal(pub.calls.length,1);
 for(const anonymous of [true,false])for(const [action,method] of [['home-admin-get','GET'],['home-admin-save','POST']]){
 const r=await run(action,{method,anonymous,body:{revision:1,document:home.defaults}});assert.equal(r.status,anonymous?401:403);assert(!r.calls.some(c=>c.url.includes('homepage_settings?')));
 }
});
test('homepage publishing rejects cross-origin, invalid revisions, conflicts and does not write prices',async()=>{
 const input={revision:1,document:home.defaults};const forbidden=await run('home-admin-save',{admin:true,method:'POST',origin:'https://attacker.invalid',body:input});assert.equal(forbidden.status,403);
 const conflict=await run('home-admin-save',{admin:true,method:'POST',conflict:true,body:input});assert.equal(conflict.status,409);
 const ok=await run('home-admin-save',{admin:true,method:'POST',body:input});assert.equal(ok.status,200);assert.equal(ok.data.revision,2);const writes=ok.calls.filter(c=>c.opt.method==='PATCH');assert.equal(writes.length,1);assert.match(writes[0].url,/revision=eq.1/);assert(!JSON.stringify(JSON.parse(writes[0].opt.body)).includes('price_cents'));
});
