const crypto=require('node:crypto');
const {db}=require('./diagnosis-service.cjs');
const registry=require('../company-information-config.js');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
async function membership(url,key,user,company){if(!company)return;if(!uuid.test(company))fail(400,'Empresa inválida.');if(!(await db(url,key,`company_users?user_id=eq.${user.id}&company_id=eq.${company}&select=company_id&limit=1`)).length)fail(403,'Empresa não autorizada.');}
const version=(company,profile,canonical={})=>crypto.createHash('sha256').update(JSON.stringify([company?.updated_at||null,profile?.updated_at||null,profile?.information_revision||0,canonical.niche||null,canonical.revision||0])).digest('hex');
async function load(url,key,user,company){
 await membership(url,key,user,company);
 const canonical=await require('./niche-service.cjs').profile(url,key,user);
 let c=null,p=null,personal=null;
 if(company){[c,p]=await Promise.all([db(url,key,`companies?id=eq.${company}&select=*&limit=1`).then(x=>x[0]),db(url,key,`company_profiles?company_id=eq.${company}&select=*&limit=1`).then(x=>x[0])]);}
 else{personal=(await db(url,key,`user_progress?user_id=eq.${user.id}&progress_type=eq.company-information-v1&item_id=eq.personal&select=data,updated_at&limit=1`))[0]||null;p={information:personal?.data?.fields||{},information_revision:personal?.data?.revision||0,updated_at:personal?.updated_at||null};}
 const values={},meta=p?.information||{};
 for(const [id,f] of Object.entries(registry.fields)){
  const item=meta[id]||{};let value=company&&f.column?(f.table==='companies'?c?.[f.column]:p?.[f.column]):item.value;
  if(id==='city'&&company)value=[c?.city,c?.state].filter(Boolean).join(' / ');
  const has=value!==null&&value!==undefined&&value!=='';
  // A later edit from the legacy profile wins over stale metadata.
  const currentDigest=crypto.createHash('sha256').update(JSON.stringify(value??null)).digest('hex');
  const externalChange=f.column&&company&&item.digest&&item.digest!==currentDigest;
  values[id]={value:has?value:'',status:externalChange?(has?'known':'unavailable'):(Object.hasOwn(registry.statuses,item.status)?item.status:(has?'known':'unavailable')),approximate:externalChange?false:item.approximate===true,updated_at:externalChange?p?.updated_at:(item.updated_at||p?.updated_at||c?.updated_at||null),source:externalChange?'Perfil da Empresa':item.source||(has?'Perfil da Empresa':null)};
  values[id].stale=values[id].status==='known'&&((values[id].updated_at?Date.now()-Date.parse(values[id].updated_at)>f.days*86400000:false)||(item.activity&&canonical.niche&&item.activity!==canonical.niche));
 }
 return {company_id:company||null,personal:!company,activity:canonical.niche||null,version:version(c,p,canonical),company_updated_at:c?.updated_at||null,profile_updated_at:p?.updated_at||null,revision:p?.information_revision||0,values};
}
function validateEdits(edits){
 if(!Array.isArray(edits)||edits.length>160)fail(400,'Informações inválidas.');const seen=new Set();
 return edits.map(e=>{if(!e||typeof e!=='object'||!Object.hasOwn(registry.fields,e.key))fail(400,'Campo ou situação inválida.');const f=registry.fields[e.key];if(seen.has(e.key)||!Object.hasOwn(registry.statuses,e.status))fail(400,'Campo ou situação inválida.');seen.add(e.key);let value=e.value??'';
  if(e.status==='known'){
   if(f.type==='number'){if(!['number','string'].includes(typeof value)||(typeof value==='string'&&!value.trim()))fail(400,'Informe o valor ou escolha Não sei.');value=Number(value);if(!Number.isFinite(value)||(!f.negative&&value<0)||Math.abs(value)>1e12||(f.integer&&!Number.isSafeInteger(value))||(f.percent&&value>100))fail(400,'Valor numérico inválido.');}
   else{if(typeof value!=='string'||value.trim().length>2500||!value.trim())fail(400,'Preencha o campo ou escolha uma opção como Não sei.');value=value.trim();if(f.options&&!f.options.includes(value))fail(400,'Escolha uma opção válida.');}
  }else value='';
  return {key:e.key,status:e.status,value,approximate:e.status==='known'&&e.approximate===true};
 });
}
function contextFrom(state,id,overrides=[]){const values={...state.values};for(const e of overrides)values[e.key]={...e,source:'Cenário desta análise',updated_at:new Date().toISOString(),stale:false};const keys=registry.keysForAnalysis(id,values).filter(k=>!['business','owner'].includes(k));return Object.fromEntries(keys.map(k=>[k,{label:registry.fields[k].label,...values[k]}]));}
function contextText(fields){return Object.values(fields).map(f=>`${f.label}: ${f.status==='known'?String(f.value)+(f.approximate?' (aproximado)':''):registry.statuses[f.status]}${f.stale?' — precisa de atualização':''}`).join('\n');}
async function save(url,key,user,input){
 const current=await load(url,key,user,input.company_id||null),edits=validateEdits(input.edits);
 if(input.version!==current.version)fail(409,'As informações mudaram em outra sessão. Recarregue e confirme os valores antes de salvar.');
 if(input.scenario===true)return {saved:false,scenario:true,context:contextFrom(current,input.analysis_id,edits)};
 const conflicts=edits.filter(e=>current.values[e.key].status==='known'&&JSON.stringify(current.values[e.key].value)!==JSON.stringify(e.value));
 if(conflicts.length&&input.confirm_changes!==true)fail(409,'Confirme a substituição dos dados reais já preenchidos antes de salvar.');
 const companyPatch={},profilePatch={},information={};
 for(const e of edits){const f=registry.fields[e.key];let value=e.status==='known'?e.value:null;
  information[e.key]={status:e.status,approximate:e.approximate,activity:current.activity,updated_at:new Date().toISOString(),source:input.analysis_id?'Card '+input.analysis_id:'Informações da Empresa'};
  if(current.company_id&&f.column){if(e.key==='business'&&!value)fail(400,'O nome da empresa não pode ficar vazio.');if(f.table==='companies'){
   if(e.key==='city'){const match=String(value||'').match(/^(.*?)\s*\/\s*([A-Za-z]{2})$/);companyPatch.city=match?match[1].trim():value;companyPatch.state=match?match[2].toUpperCase():null;}else companyPatch[f.column]=value;
  }else profilePatch[f.column]=value;
  information[e.key].digest=crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
  }else information[e.key].value=value;
 }
 const result=await db(url,key,'rpc/save_company_information',{method:'POST',body:JSON.stringify({p_user_id:user.id,p_company_id:current.company_id,p_revision:current.revision,p_company_updated_at:current.company_updated_at,p_profile_updated_at:current.profile_updated_at,p_company_patch:companyPatch,p_profile_patch:profilePatch,p_information:information})});
 if(result?.conflict)fail(409,'As informações mudaram durante a gravação. Recarregue e confirme novamente.');if(result?.saved!==true)fail(503,'Não foi possível confirmar a gravação das informações.');return {saved:true,state:await load(url,key,user,current.company_id)};
}
async function handle(req,url,key,user,input){
 if(input.action==='company-information-import'){
  if(req.method!=='POST'||!input.company_id)fail(400,'Abra uma empresa para importar o rascunho.');
  const current=await load(url,key,user,input.company_id),draft=await load(url,key,user,null);
  const edits=Object.entries(draft.values).filter(([key,v])=>v.status==='known'&&current.values[key].status==='unavailable'&&current.values[key].value==='').map(([key,v])=>({key,status:v.status,value:v.value,approximate:v.approximate}));
  if(!edits.length)return {saved:false,imported:0,state:current};
  const result=await save(url,key,user,{company_id:input.company_id,version:input.version,edits,confirm_changes:false});return {...result,imported:edits.length};
 }
 if(input.action==='company-information-save'){if(req.method!=='POST')fail(405,'Método não permitido.');return save(url,key,user,input);}
 if(req.method!=='GET')fail(405,'Método não permitido.');const state=await load(url,key,user,input.company_id||null);
 if(input.action==='company-information-context'){if(!registry.methods[input.analysis_id])fail(400,'Análise inválida.');const context=contextFrom(state,input.analysis_id);return {context,text:contextText(context),version:state.version};}
 let draft_available=false;if(input.company_id){const row=(await db(url,key,`user_progress?user_id=eq.${user.id}&progress_type=eq.company-information-v1&item_id=eq.personal&select=data&limit=1`))[0];draft_available=Object.values(row?.data?.fields||{}).some(v=>v?.status==='known');}
 return {state,draft_available};
}
module.exports={load,save,handle,membership,validateEdits,contextFrom,contextText,version};
