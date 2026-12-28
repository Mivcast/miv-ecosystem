const crypto=require('node:crypto'),{db}=require('./diagnosis-service.cjs'),data=require('../department-check-data.js'),baseline=require('../department-data.json'),catalog=require('./catalog-service.cjs');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const needs={market:['organization'],brand:['brand'],products:['profit','sales'],customers:['whatsapp','sales'],physical:['brand'],digital:['brand','attraction'],marketing:['attraction','sales','whatsapp'],management:['organization','profit']};
const alias=id=>({'clientes-marketing':'followup',brindes:'followup',fidelizacao:'followup'}[id]||id);
const prefix=(company,niche)=>(company||'personal')+':'+crypto.createHash('sha256').update(niche.toLowerCase()).digest('hex').slice(0,20)+':';
function build(config={},cards=[],products=[],sections=[]){
 products=[...products].sort((a,b)=>String(a.item_id).localeCompare(String(b.item_id),'en'));
 const metadata=new Map(Object.entries(baseline.resources).map(([id,row])=>[id,{id,title:row.title,active:true}]));
 for(const row of cards)metadata.set(row.item_id,{id:row.item_id,title:row.title||row.item_id,active:row.active!==false});
 for(const s of sections)for(const c of s.cards)metadata.set('assessment:'+c.id,{id:'assessment:'+c.id,title:c.title,active:true});
 for(const p of products)metadata.set(p.item_id,{id:p.item_id,title:p.title||p.item_id,active:p.active!==false});
 const departments=baseline.departments.map(area=>{
  const custom=config[area.id]||{},hidden=new Set(custom.hiddenIds||[]),ids=[...new Set([...area.steps.flatMap(s=>s.ids),'markia-app',...(custom.order||[]),...products.filter(p=>p.active!==false&&needs[area.id].includes(p.need)).map(p=>p.item_id)])];
  const questions=new Map();
  for(const raw of ids){if(hidden.has(raw)||hidden.has(alias(raw)))continue;const id=alias(raw),resource=metadata.get(id)||metadata.get(raw);if(!resource||resource.active===false)continue;
   const topic=data.topicFor(id),key=topic||'custom-'+crypto.createHash('sha256').update(id).digest('hex').slice(0,16),definition=data.topics[key];
   if(!questions.has(key))questions.set(key,{id:key,title:definition?.[0]||resource.title,question:definition?.[1]||`Você entende o objetivo de “${resource.title}”, sabe quando aplicar esse recurso e como verificar se ele ajuda seu negócio?`,resources:[]});
   const refs=questions.get(key).resources,canonical=id.startsWith('diagnosis:')?'assessment:'+id.slice(10):id;
   if(!refs.some(r=>r.id===canonical))refs.push({id:canonical,title:metadata.get(canonical)?.title||resource.title});
  }
  return {id:area.id,title:custom.title||area.title,questions:[...questions.values()]};
 });
 const revision=crypto.createHash('sha256').update(JSON.stringify({version:data.version,departments})).digest('hex').slice(0,24);
 return {revision,departments};
}
async function schema(url,key){
 const [settings,cards,products,doc]=await Promise.all([db(url,key,'department_settings?id=eq.global&select=document&limit=1'),db(url,key,'ecosystem_cards?select=item_id,title,active'),db(url,key,'commerce_products?active=eq.true&select=item_id,title,need,active'),catalog.load(url,key)]);
 const result=build(settings[0]?.document||{},cards,products,doc.sections);Object.defineProperty(result,'assessmentCards',{value:doc.sections.flatMap(s=>s.cards.map(c=>({id:c.id,qs:c.qs.map(q=>({id:q.id,allowNA:q.allowNA}))}))) });return result;
}
function validateAnswer(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||![0,1,2,'na'].includes(value.answer))fail(400,'Escolha uma resposta válida para cada ponto informado.');
 const naReason=typeof value.naReason==='string'?value.naReason.trim():'',note=typeof value.note==='string'?value.note.trim():'';
 if(naReason.length>600||note.length>1200)fail(400,'Reduza o tamanho das observações.');
 if(value.answer==='na'&&naReason.length<8)fail(400,'Explique por que esse ponto não se aplica ao seu negócio.');
 return {answer:value.answer,naReason:value.answer==='na'?naReason:'',note};
}
function summaries(document,answers){return Object.fromEntries(document.departments.map(a=>[a.id,data.compute(a.questions,answers)]));}

const sameNiche=(a,b)=>String(a||'').trim().normalize('NFC').toLowerCase()===String(b||'').trim().normalize('NFC').toLowerCase();
const timestamp=v=>Number.isFinite(Date.parse(v))?Date.parse(v):0;
function automaticEvidence(document,{runs=[],workspaces=[],steps=[]},company,niche){
 const evidence={},allowed=new Set(document.departments.flatMap(a=>a.questions.map(q=>q.id)));
 function add(topic,answer,updated_at,source,exact=false,applied=false){if(!allowed.has(topic)||![0,1,2].includes(answer))return;const e={answer,naReason:'',note:'',updated_at,source,automatic:true,exact,strength:exact||applied?2:1};const old=evidence[topic];if(!old||e.strength>old.strength||e.strength===old.strength&&timestamp(e.updated_at)>timestamp(old.updated_at))evidence[topic]=e;}
 for(const run of runs){if((run.company_id||null)!==company||!sameNiche(run.niche,niche)||run.scenario===true)continue;const topic=data.topicFor(String(run.item_id||''));if(topic)add(topic,1,run.created_at,'Análise concluída: orientação disponível; aplicação ainda a confirmar.');}
 const cards=document.assessmentCards||catalog.seed().flatMap(s=>s.cards);
 for(const workspace of workspaces){if((workspace.company_id||null)!==company||!sameNiche(workspace.niche,niche))continue;
  for(const card of cards){const rows=card.qs.map(q=>({q,row:workspace.data?.[q.id]}));if(!rows.length||!rows.every(({q,row})=>[0,1,2].includes(row?.answer)||q.allowNA&&row?.answer==='na'&&String(row.naReason||'').trim()))continue;
   const applicable=rows.filter(({row})=>row.answer!=='na');if(!applicable.length)continue;
   const points=applicable.reduce((sum,{row})=>sum+row.answer,0),answer=points===applicable.length*2?2:points===0?0:1;
   const latest=rows.map(({row})=>row.updated_at).filter(v=>timestamp(v)).sort((a,b)=>timestamp(b)-timestamp(a))[0]||null;
   add(data.core[card.id],answer,latest,'Atualizado pelas respostas da análise: '+(data.topics[data.core[card.id]]?.[0]||card.id)+'.',true);
  }
 }
 const stepPrefix=(company||'personal')+':';
 for(const step of steps){if(!String(step.item_id||'').startsWith(stepPrefix)||!sameNiche(step.data?.niche,niche)||!['doing','done'].includes(step.data?.status))continue;const id=step.item_id.slice(stepPrefix.length),match=id.match(/^([a-z]+):(\d+)$/),area=baseline.departments.find(a=>a.id===match?.[1]),definition=area?.steps[Number(match?.[2])];if(!definition)continue;
  for(const resource of definition.ids){const topic=data.topicFor(alias(resource));if(topic)add(topic,step.data.status==='done'?2:1,step.updated_at,'Aplicação informada no andamento: '+definition.title+'.',false,true);}
 }
 return evidence;
}
function mergeAnswers(manual,automatic){const answers={};for(const topic of new Set([...Object.keys(manual),...Object.keys(automatic)])){
 const own=manual[topic],system=automatic[topic],newer=system&&(!own||timestamp(system.updated_at)>timestamp(own.updated_at));
 const useSystem=newer&&own?.answer!=='na'&&(system.exact||!own||system.answer>own.answer);
 answers[topic]=useSystem?{...system,manual_answer:own?.answer??null}:own?{...own,source:'Sua autoavaliação',automatic:false}:system;
 }return answers;}
async function automaticState(url,key,user,document,company,niche){
 const companyFilter=company?'eq.'+company:'is.null';
 const [runs,workspaces,steps]=await Promise.all([
 db(url,key,`analysis_runs?user_id=eq.${user.id}&company_id=${companyFilter}&niche=eq.${encodeURIComponent(niche)}&select=item_id,company_id,niche,created_at,scenario:report->scenario&order=created_at.desc&limit=300`),
 db(url,key,`diagnosis_workspaces?user_id=eq.${user.id}&company_id=${companyFilter}&workspace_key=eq.${encodeURIComponent((company||'personal')+':'+niche.toLowerCase())}&select=company_id,niche,data&limit=1`),
 db(url,key,`user_progress?user_id=eq.${user.id}&progress_type=eq.department-v2&item_id=like.${company||'personal'}:*&select=item_id,data,updated_at&limit=100`)
 ]);
 return automaticEvidence(document,{runs,workspaces,steps},company,niche);
}
async function handle(req,url,key,user,input){
 const niche=require('./niche-service.cjs').name(input.niche),company=input.company_id||null;
 if(company){if(!uuid.test(company))fail(400,'Empresa inválida.');const rows=await db(url,key,`company_users?user_id=eq.${user.id}&company_id=eq.${company}&select=company_id&limit=1`);if(!rows.length)fail(403,'Esta empresa não pertence à sua conta.');}
 const document=await schema(url,key),scope=prefix(company,niche),topicIds=new Set(document.departments.flatMap(a=>a.questions.map(q=>q.id)));
 if(input.action==='department-check-save'){
  if(req.method!=='POST')fail(405,'Método não permitido.');
  const department=document.departments.find(a=>a.id===input.department);if(!department)fail(400,'Departamento inválido.');
  if(input.revision!==document.revision)fail(409,'Os assuntos deste departamento foram atualizados. Reabra o termômetro para continuar.');
  if(!input.answers||typeof input.answers!=='object'||Array.isArray(input.answers)||!Object.keys(input.answers).length||Object.keys(input.answers).length>department.questions.length)fail(400,'Responda pelo menos um dos pontos deste departamento.');
  const allowed=new Set(department.questions.map(q=>q.id)),rows=[];
  for(const [id,value] of Object.entries(input.answers)){if(!allowed.has(id))fail(400,'Ponto de autoavaliação inválido para este departamento.');rows.push({user_id:user.id,company_id:company,progress_type:'department-competency-v1',item_id:scope+id,data:{...validateAnswer(value),topic:id,department:department.id,schema_revision:document.revision},updated_at:new Date().toISOString()});}
  await db(url,key,'user_progress?on_conflict=user_id,progress_type,item_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify(rows)});
 }else if(input.action!=='department-check-state'||req.method!=='GET')fail(405,'Método não permitido.');
 const rows=await db(url,key,`user_progress?user_id=eq.${user.id}&progress_type=eq.department-competency-v1&item_id=like.${scope}*&select=item_id,data,updated_at&limit=500`),answers={};
 for(const row of rows){if(typeof row.item_id!=='string'||!row.item_id.startsWith(scope))continue;const id=row.item_id.slice(scope.length);if(!topicIds.has(id))continue;try{answers[id]={...validateAnswer(row.data),updated_at:row.updated_at};}catch{}}
 const automatic=await automaticState(url,key,user,document,company,niche),effective=mergeAnswers(answers,automatic);
 return {...document,answers:effective,manual_answers:answers,automatic,summaries:summaries(document,effective),saved:input.action==='department-check-save'};
}
module.exports={build,schema,validateAnswer,summaries,prefix,handle,automaticEvidence,mergeAnswers};
