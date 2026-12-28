const crypto=require('node:crypto');
const {db,access,grantedSolutions}=require('./diagnosis-service.cjs');
const commerce=require('./commerce-service.cjs');
const catalog=require('./catalog-service.cjs');
const document=require('./consultation-playbooks.json');
const companyInformation=require('./company-information-service.cjs');
const history=require('./analysis-history-service.cjs');
const profiles=require('../card-analysis-config.js');
const contracts=require('./consultation-contracts.cjs');
const engine=require('./consultation-engine.cjs');
const jobs=require('./consultation-job.cjs');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
function schema(id){
 const card=document.cards[id];if(!card)fail(404,'Este conteúdo ainda não tem entrevista específica. Use o conteúdo original ou peça ajuda ao MARK.');
 const topic=document.topics[card.topic];
 const value={id,...card,revision:document.revision,goal:topic.goal,questions:topic.questions,branches:topic.branches.map(({id,label})=>({id,label}))};const contract=contracts.get(value);return {...value,context_method:profiles.methodFor(id),research:contract.research,ai_usage:card.mode==='brief'?0:1,prelaunch_questions:contract.prelaunch_questions};
}
function validate(id,value){
 const s=schema(id);if(!value||typeof value!=='object'||Array.isArray(value))fail(400,'Informe o contexto do seu negócio.');
 const result={};for(const q of s.questions){const v=value[q.id]??'';if(typeof v!=='string'||v.length>3000)fail(400,'Use até 3.000 caracteres por resposta.');result[q.id]=v.trim();}
 if(typeof value.branch!=='string'||!s.branches.some(b=>b.id===value.branch))fail(400,'Escolha a dificuldade que mais se aproxima da sua situação.');result.branch=value.branch;
 if(value.business_context!==undefined){if(typeof value.business_context!=='string'||value.business_context.length>4000)fail(400,'Contexto da empresa muito longo.');result.business_context=value.business_context.trim();}
 const meaningful=v=>v.length>=12||/^(não sei|nao sei|não se aplica|nao se aplica|prefiro não informar|prefiro nao informar)$/i.test(v);if(!meaningful(result.situation)||!meaningful(result.evidence))fail(400,'Descreva sua situação e um exemplo concreto. Se ainda não tem dados, conte o que precisa descobrir.');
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
 if(products.length){let delivery;try{delivery=await commerce.deliver(url,key,user,id);}catch(e){if(e.status!==402||!claim)throw e;await require('./weekly-card-service.cjs').claim(url,key,user,id);delivery=await commerce.deliver(url,key,user,id);}return delivery.content?.kind==='document'?[{question:delivery.product.title,standard:String(delivery.content.body||'').slice(0,20000),steps:[]}]:null;}
 if((r?.access_level||s.access)==='Grátis')return null;
 const [purchases,grant]=await Promise.all([db(url,key,`user_purchases?user_id=eq.${user.id}&item_id=eq.${encodeURIComponent(id)}&status=eq.paid&select=item_id&limit=1`),access(url,key,user.id)]);
 const premium=id==='monthly-strategy-plan'||(r?.access_level||s.access)==='Premium';
 if(!purchases.length&&!(premium?grant.plan==='premium':['pro','premium'].includes(grant.plan))&&!await require('./weekly-card-service.cjs').has(url,key,user,id)&&!(claim&&(await require('./weekly-card-service.cjs').claim(url,key,user,id)).allowed))fail(402,'Libere este card por compra avulsa ou por um plano compatível.');
 return null;
}
async function handle(req,url,key,user,input){
 const company=input.company_id||null,niche=require('./niche-service.cjs').name(input.niche);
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
 if(input.action==='consultation-status'){if(req.method!=='GET')fail(405,'Método não permitido.');return jobs.status(url,key,user,{item_id:id,niche,company_id:company});}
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
  const draft=(await db(url,key,`user_progress?user_id=eq.${user.id}&progress_type=eq.consultation-draft-v2&item_id=eq.${encodeURIComponent(item)}&select=data&limit=1`))[0]?.data||null;return {saved,suggestion,draft};
 }
 if(input.action!=='consultation-save'||req.method!=='POST')fail(405,'Método não permitido.');
 const contextOnly=input.context_only===true;if(contextOnly&&schema(id).mode==='brief')fail(400,'Este serviço precisa de um briefing específico.');
 const answers=contextOnly?{situation:'',evidence:'',attempts:'',branch:''}:validate(id,input.answers),requestId=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(input.request_id||'')?input.request_id:crypto.randomUUID();
 const repeated=(await db(url,key,`analysis_runs?id=eq.${requestId}&user_id=eq.${user.id}&select=item_id,company_id,niche,report&limit=1`))[0];
 if(repeated){if(repeated.item_id!==id||(repeated.company_id||null)!==company||repeated.niche!==niche||!!repeated.report?.context_only!==contextOnly||['situation','evidence','attempts','branch'].some(k=>(repeated.report?.answers?.[k]||'')!==(answers[k]||'')))fail(409,'Esta solicitação já gerou outra versão. Reabra o card para preparar uma nova análise.');await authorize(url,key,user,id);return {saved:true,report:repeated.report,replayed:true};}
 const current=await publishedSchema(url,key,id,input.catalog_source),analysisId=profiles.methodFor(id),state=await companyInformation.load(url,key,user,company),personalization=require('../company-information-config.js').presentation(state.values,user.user_metadata||{});
 const relevant=companyInformation.contextFrom(state,analysisId,input.scenario===true?companyInformation.validateEdits(input.overrides||[]):[]);answers.business_context=companyInformation.contextText(relevant).slice(0,4000);
 const draft={user_id:user.id,company_id:company,progress_type:'consultation-draft-v2',item_id:item,data:{answers,request_id:requestId},updated_at:new Date().toISOString()};
 await db(url,key,'user_progress?on_conflict=user_id,progress_type,item_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify(draft)});
 let reference;try{reference=await authorize(url,key,user,id,{claim:true});}catch(e){if(e.status!==402)throw e;return {saved:true,report:null,requires_access:true};}
 const persist=async result=>{const data={item_id:id,title:current.title,topic:current.topic,niche,answers,report:result};const saved=await history.save(url,key,user,{company_id:company,niche,item_id:id,kind:'consultation',report:{...result,context_only:contextOnly,personalization,scenario:input.scenario===true,context_used:relevant},context:relevant,progress_type:'card-consultation-v1',progress_item:item,data,run_id:requestId});try{await db(url,key,`user_progress?user_id=eq.${user.id}&progress_type=eq.consultation-draft-v2&item_id=eq.${encodeURIComponent(item)}&data->>request_id=eq.${requestId}`,{method:'DELETE'});}catch{console.warn('[MIV consultation] draft cleanup unavailable');}return {saved:true,report:saved.report,requires_access:false};};
 if(current.mode==='brief'){const prepared=report(id,answers,reference);return persist({...prepared,basis:'Briefing específico deste serviço, organizado com as informações que você declarou. O escopo e a execução serão confirmados com o profissional.',title:current.title,engine:'structured-brief-v2',generated_at:new Date().toISOString(),disclosure:'Briefing organizado a partir das informações declaradas. A contratação, o escopo final e a execução dependem de confirmação com o profissional.'});}
 if(input.generate_personalized!==true)fail(409,'Atualize a página para confirmar a geração personalizada e o uso de uma interação MARK.IA.');
 const rawRegion=relevant.region?.status==='known'?String(relevant.region.value):relevant.city?.status==='known'?String(relevant.city.value):'Brasil',region=/^[\p{L}\p{N} ,./()'-]{2,120}$/u.test(rawRegion)&&!/[0-9]{6}|https?:|www\./i.test(rawRegion)?rawRegion:'Brasil',playbook=document.topics[current.topic],difficulty=playbook.branches.find(b=>b.id===answers.branch);
 return engine.run(url,key,user,{schema:current,answers,context:relevant,personalization,reference,niche,region,company_id:company,scenario:input.scenario===true,context_only:contextOnly,difficulty:difficulty?.label,playbook:{goal:playbook.goal,steps:playbook.steps,example:playbook.example,measure:playbook.measure,selected:difficulty}},persist);

}
async function publishedSchema(url,key,id,catalogSource){
 const value=schema(id);
 if(id.startsWith('solution:')||id.startsWith('diagnosis:')){
  const doc=await catalog.load(url,key);
  const q=id.startsWith('solution:')?catalog.pointMap(doc.sections).get(id.slice(9)):null;
  const c=id.startsWith('diagnosis:')?doc.sections.flatMap(s=>s.cards).find(c=>c.id===id.slice(10)):null;
  if(!q&&!c)fail(404,'Análise não encontrada.');
  value.title=q?.text||c.title;
  value.questions=value.questions.map((question,index)=>index===0?{...question,label:(q?'Sobre a pergunta “'+q.text+'”: ':'')+question.label}:question);
 }else{
  const [products,resources]=await Promise.all([db(url,key,`commerce_products?item_id=eq.${encodeURIComponent(id)}&select=title,problem&limit=1`),db(url,key,`ecosystem_cards?item_id=eq.${encodeURIComponent(id)}&select=title&limit=1`)]);
  const product=products[0],resource=resources[0];if(product?.title||resource?.title)value.title=product?.title||resource.title;if(product?.problem)value.goal=product.problem;
 }
 if(catalogSource==='commerce'){const product=(await db(url,key,`commerce_products?item_id=eq.${encodeURIComponent(id)}&active=eq.true&select=title,problem&limit=1`))[0];if(product?.title){value.title=product.title;value.goal=product.problem||value.goal;value.questions=value.questions.map((q,i)=>i===0?{...q,label:'Sobre “'+product.title+'”: conte sua situação e o que deseja resolver.'}:q);}}
 return value;
}
module.exports={schema,publishedSchema,validate,report,authorize,handle};
