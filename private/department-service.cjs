const {db}=require('./diagnosis-service.cjs');
const {requireAdmin}=require('./privacy-service.cjs');
const {sameOrigin}=require('./analytics-service.cjs');
const baseline=require('../department-data.json');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const keys=new Set(baseline.departments.flatMap(a=>a.steps.map((_,i)=>a.id+':'+i)));
const refs=new Set([...Object.keys(baseline.resources),...require('./home-hub-targets.json').map(r=>r.id),'markia-app']);
function validateConfig(value,allowed=refs){
 if(!value||Array.isArray(value)||typeof value!=='object')fail(400,'Configuração inválida.');
 const result={};
 for(const [id,config] of Object.entries(value)){
  if(!baseline.departments.some(a=>a.id===id)||!config||typeof config!=='object')fail(400,'Departamento inválido.');
  const row={};for(const field of ['title','heading','desc','importance']){if(typeof config[field]!=='string'||!config[field].trim()||config[field].length>700)fail(400,'Texto inválido.');row[field]=config[field].trim();}
  for(const field of ['order','hiddenIds']){if(!Array.isArray(config[field])||config[field].length>400||new Set(config[field]).size!==config[field].length||config[field].some(id=>!allowed.has(id)))fail(400,'Selecione recursos válidos.');row[field]=[...config[field]];}
  result[id]=row;
 }
 return result;
}
async function config(url,key){const rows=await db(url,key,'department_settings?id=eq.global&select=revision,document&limit=1');return rows[0]||{revision:1,document:{}};}
async function handle(req,url,key,user,token,input){
 if(!sameOrigin(req))fail(403,'Origem não permitida.');
 if(['departments-admin-get','departments-admin-save'].includes(input.action)){
  await requireAdmin(url,key,user,token);
  if(input.action==='departments-admin-get'){if(req.method!=='GET')fail(405,'Método não permitido.');return config(url,key);}
  if(req.method!=='POST')fail(405,'Método não permitido.');
  if(!Number.isSafeInteger(input.revision)||input.revision<1)fail(400,'Recarregue a configuração.');
  const available=await require('./home-hub-service.cjs').available(url,key);const document=validateConfig(input.document,new Set([...refs,...available.map(t=>t.id)]));
  const rows=await db(url,key,'department_settings?id=eq.global&revision=eq.'+input.revision,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({document,revision:input.revision+1,updated_by:user.id,updated_at:new Date().toISOString()})});
  if(!rows?.length)fail(409,'Outra edição foi publicada. Recarregue antes de salvar.');return {document:rows[0].document,revision:rows[0].revision};
 }
 const company=input.company_id||null;
 if(company){if(!/^[a-f0-9-]{36}$/i.test(company))fail(400,'Empresa inválida.');const memberships=await db(url,key,`company_users?user_id=eq.${user.id}&company_id=eq.${company}&select=company_id&limit=1`);if(!memberships.length)fail(403,'Esta empresa não pertence à sua conta.');}
 const workspace=company||'personal',prefix=workspace+':';
 if(input.action==='journey-load'){
  if(req.method!=='GET')fail(405,'Método não permitido.');
  const rows=await db(url,key,`user_progress?user_id=eq.${user.id}&progress_type=eq.department-v2&item_id=like.${workspace}:*&select=item_id,data`);
  return {steps:Object.fromEntries(rows.filter(r=>r.item_id.startsWith(prefix)&&keys.has(r.item_id.slice(prefix.length))&&['todo','doing','done'].includes(r.data?.status)).map(r=>[r.item_id.slice(prefix.length),r.data.status]))};
 }
 if(input.action==='journey-step'){
  if(req.method!=='POST')fail(405,'Método não permitido.');
  if(!keys.has(input.step_id)||!['todo','doing','done'].includes(input.status))fail(400,'Passo ou andamento inválido.');
  const row={user_id:user.id,company_id:company,progress_type:'department-v2',item_id:prefix+input.step_id,data:{status:input.status,...(input.niche?{niche:require('./niche-service.cjs').name(input.niche)}:{})},updated_at:new Date().toISOString()};
  await db(url,key,'user_progress?on_conflict=user_id,progress_type,item_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify(row)});return {saved:true};
 }
 fail(400,'Ação inválida.');
}
module.exports={keys,validateConfig,config,handle};
