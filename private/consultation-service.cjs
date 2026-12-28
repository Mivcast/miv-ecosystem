const crypto=require('node:crypto');
const {db,access,grantedSolutions}=require('./diagnosis-service.cjs');
const commerce=require('./commerce-service.cjs');
const catalog=require('./catalog-service.cjs');
const document=require('./consultation-playbooks.json');
const companyInformation=require('./company-information-service.cjs');
const history=require('./analysis-history-service.cjs');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
function schema(id){
 const card=document.cards[id];if(!card)fail(404,'Este conteúdo ainda não tem entrevista específica. Use o conteúdo original ou peça ajuda ao MARK.');
 const topic=document.topics[card.topic];
 return {id,...card,revision:document.revision,goal:topic.goal,questions:topic.questions,branches:topic.branches.map(({id,label})=>({id,label}))};
}
function validate(id,value){
 const s=schema(id);if(!value||typeof value!=='object'||Array.isArray(value))fail(400,'Informe o contexto do seu negócio.');
 const result={};for(const q of s.questions){const v=value[q.id]??'';if(typeof v!=='string'||v.length>3000)fail(400,'Use até 3.000 caracteres por resposta.');result[q.id]=v.trim();}
 if(typeof value.branch!=='string'||!s.branches.some(b=>b.id===value.branch))fail(400,'Escolha a dificuldade que mais se aproxima da sua situação.');result.branch=value.branch;
 if(value.business_context!==undefined){if(typeof value.business_context!=='string'||value.business_context.length>4000)fail(400,'Contexto da empresa muito longo.');result.business_context=value.business_context.trim();}
 if(result.situation.length<12||result.evidence.length<12)fail(400,'Descreva sua situação e um exemplo concreto. Se ainda não tem dados, conte o que precisa descobrir.');
 return result;
}
function report(id,answers,reference=null){
 const s=schema(id),p=document.topics[s.topic],b=p.branches.find(b=>b.id===answers.branch);
 return {revision:document.revision,item_id:id,title:s.title,mode:s.mode,goal:s.goal,answers,
 basis:'Orientação estruturada a partir da dificuldade que você escolheu e dos exemplos informados. As hipóteses precisam ser conferidas na prática.',
 difficulty:b.label,interpretation:b.interpretation,first_action:b.first_action,steps:p.steps,example:p.example,measure:p.measure,reference,
 follow_up:'Depois de aplicar, registre o que mudou e o que ainda não funcionou. Use esses fatos para revisar o próximo passo com o MARK ou um especialista.'};
}
async function authorize(url,key,user,id,{claim=false}={}){
 const s=schema(id);
 if(id.startsWith('diagnosis:')||id.startsWith('solution:')){
  let grant=await access(url,key,user.id),allowed=grantedSolutions(grant);const doc=await catalog.load(url,key),map=catalog.pointMap(doc.sections);
  const points=id.startsWith('solution:')?[id.slice(9)]:[...map].filter(([,q])=>q.card_id===id.slice(10)).map(([pid])=>pid);
  // The live catalog carries the authoritative texts; one free point never unlocks an entire bundle.
  const card=id.startsWith('diagnosis:')?doc.sections.flatMap(s=>s.cards).find(c=>c.id===id.slice(10)):null;
  const ids=card?card.qs.map(q=>q.id):points;
  if(ids.length&&!ids.every(pid=>Object.hasOwn(allowed,pid))&&claim){const gift=await require('./weekly-card-service.cjs').claim(url,key,user,id);if(gift.allowed){grant=await access(url,key,user.id);allowed=grantedSolutions(grant);}}
  if(!ids.length||!ids.every(pid=>Object.hasOwn(allowed,pid)))fail(402,'Suas respostas podem ser salvas. Libere as soluções pelos botões da análise para gerar esta orientação.');
  return ids.map(pid=>map.get(pid)).filter(Boolean).map(q=>({question:q.text,standard:q.standard,why:q.why,steps:q.steps,example:q.example}));
 }
 const resources=await db(url,key,`ecosystem_cards?item_id=eq.${encodeURIComponent(id)}&select=active,access_level&limit=1`),r=resources[0];
 if(r?.active===false)fail(404,'Este card não está disponível.');
 if(s.mode==='brief')return null;
 const products=await db(url,key,`commerce_products?item_id=eq.${encodeURIComponent(id)}&select=item_id&limit=1`);
 if(products.length){try{await commerce.deliver(url,key,user,id);}catch(e){if(e.status!==402||!claim)throw e;await require('./weekly-card-service.cjs').claim(url,key,user,id);await commerce.deliver(url,key,user,id);}return null;}
 if((r?.access_level||s.access)==='Grátis')return null;
 const [purchases,grant]=await Promise.all([db(url,key,`user_purchases?user_id=eq.${user.id}&item_id=eq.${encodeURIComponent(id)}&status=eq.paid&select=item_id&limit=1`),access(url,key,user.id)]);
 const premium=id==='monthly-strategy-plan'||(r?.access_level||s.access)==='Premium';
 if(!purchases.length&&!(premium?grant.plan==='premium':['pro','premium'].includes(grant.plan))&&!await require('./weekly-card-service.cjs').has(url,key,user,id)&&!(claim&&(await require('./weekly-card-service.cjs').claim(url,key,user,id)).allowed))fail(402,'Libere este card por compra avulsa ou por um plano compatível.');
 return null;
}
async function handle(req,url,key,user,input){
 const company=input.company_id||null,niche=String(input.niche||'').trim();
 if(!niche||niche.length>160)fail(400,'Informe o nicho da empresa.');
 if(company){if(!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(company))fail(400,'Empresa inválida.');const rows=await db(url,key,`company_users?company_id=eq.${company}&user_id=eq.${user.id}&select=company_id&limit=1`);if(!rows.length)fail(403,'Empresa não autorizada.');}
 const scope=(company||'personal')+':'+crypto.createHash('sha256').update(niche.toLowerCase()).digest('hex').slice(0,20)+':';
 if(input.action==='consultation-list'){
  if(req.method!=='GET')fail(405,'Método não permitido.');
  const rows=await db(url,key,`user_progress?user_id=eq.${user.id}&progress_type=eq.card-consultation-v1&item_id=like.${scope}*&select=item_id,data,updated_at&order=updated_at.desc&limit=200`);
  const market=await require('./market-report-service.cjs').list(url,key,user,company,niche);
  const runs=await history.list(url,key,user,company);
  return {consultations:[...runs.map(r=>({item_id:r.item_id,title:r.title+' · '+r.niche,updated_at:r.created_at,has_report:true,run_id:r.id})),...market,...rows.filter(r=>r.item_id.startsWith(scope)&&!r.data.report?.run_id).map(r=>({item_id:r.data.item_id,title:r.data.title,updated_at:r.updated_at,has_report:!!r.data.report}))]};
 }
 const id=String(input.item_id||'');schema(id);const item=scope+id;
 const path=`user_progress?user_id=eq.${user.id}&progress_type=eq.card-consultation-v1&item_id=eq.${encodeURIComponent(item)}&select=data&limit=1`;
 if(input.action==='consultation-load'){
  if(req.method!=='GET')fail(405,'Método não permitido.');
  const saved=(await db(url,key,path))[0]?.data||null;
  if(saved?.report){try{await authorize(url,key,user,id);}catch(e){if(e.status!==402)throw e;saved.report=null;saved.requires_access=true;}}
  let suggestion=null;
  if(!saved){
   const related=await db(url,key,`user_progress?user_id=eq.${user.id}&progress_type=eq.card-consultation-v1&item_id=like.${scope}*&data->>topic=eq.${encodeURIComponent(schema(id).topic)}&select=data&order=updated_at.desc&limit=1`);
   if(related[0]?.data?.answers)suggestion={title:related[0].data.title,answers:related[0].data.answers};
  }
  return {saved,suggestion};
 }
 if(input.action!=='consultation-save'||req.method!=='POST')fail(405,'Método não permitido.');
 const answers=validate(id,input.answers);let result=null,requires_access=false;
 const analysisId=id.startsWith('diagnosis:')?id.slice(10):id.startsWith('solution:')?id.split('.')[1]:null;
 let relevant={},personalization=null;if(analysisId&&require('../company-information-config.js').methods[analysisId]){const state=await companyInformation.load(url,key,user,company);personalization=require('../company-information-config.js').presentation(state.values,user.user_metadata||{});relevant=companyInformation.contextFrom(state,analysisId,input.scenario===true?companyInformation.validateEdits(input.overrides||[]):[]);answers.business_context=companyInformation.contextText(relevant).slice(0,4000);}else answers.business_context='';
 try{const reference=await authorize(url,key,user,id,{claim:true});result=report(id,answers,reference);}catch(e){if(e.status!==402)throw e;requires_access=true;}
 const current=await publishedSchema(url,key,id);if(result)result.title=current.title;
 const data={item_id:id,title:current.title,topic:current.topic,niche,answers,report:result};
 if(result){const saved=await history.save(url,key,user,{company_id:company,niche,item_id:id,kind:'consultation',report:{...result,personalization,scenario:input.scenario===true,context_used:relevant},context:relevant,progress_type:'card-consultation-v1',progress_item:item,data});result=saved.report;}
 else await db(url,key,'user_progress?on_conflict=user_id,progress_type,item_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify({user_id:user.id,company_id:company,progress_type:'card-consultation-v1',item_id:item,data,updated_at:new Date().toISOString()})});
 return {saved:true,report:result,requires_access};
}
async function publishedSchema(url,key,id){
 const value=schema(id);
 if(id.startsWith('solution:')||id.startsWith('diagnosis:')){
  const doc=await catalog.load(url,key);
  const q=id.startsWith('solution:')?catalog.pointMap(doc.sections).get(id.slice(9)):null;
  const c=id.startsWith('diagnosis:')?doc.sections.flatMap(s=>s.cards).find(c=>c.id===id.slice(10)):null;
  if(!q&&!c)fail(404,'Análise não encontrada.');
  value.title=q?.text||c.title;
  value.questions=value.questions.map((question,index)=>index===0?{...question,label:(q?'Sobre a pergunta “'+q.text+'”: ':'')+question.label}:question);
 }
 return value;
}
module.exports={schema,publishedSchema,validate,report,authorize,handle};
