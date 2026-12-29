const {db}=require('./diagnosis-service.cjs');
const {requireAdmin}=require('./privacy-service.cjs');
const {sameOrigin}=require('./analytics-service.cjs');
const departments=require('../department-data.json');
const allowedTargets=new Set(['home','central','environments','analises','detail','report','planos','consultoria','aprender','fashion','neuro','commerce',...departments.departments.map(a=>a.id),...require('./home-hub-targets.json').map(x=>x.id),...Object.keys(departments.resources)]);
const quick=require('../quick-diagnosis.js').playbooks;
const quickIds=new Set(Object.entries(quick).flatMap(([id,b])=>['assessment:'+id,b.strategy,b.tool]));
for(const target of ['sobre','quick:started','quick:completed',...require('../business-tools-data.json').tools.map(t=>t.id),...[...quickIds].flatMap(id=>['quick:click:'+id,'quick:applied:'+id])])allowedTargets.add(target);
const names=new Set(['page_view','department_open','card_click','section_open','filter_use','report_export','example_open']);
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
function validate(body){if(!Array.isArray(body?.events)||body.events.length<1||body.events.length>20||Buffer.byteLength(JSON.stringify(body))>8192)fail(400,'Lote inválido.');return body.events.map(e=>{if(!names.has(e?.event)||!allowedTargets.has(e?.target))fail(400,'Evento inválido.');return {event:e.event,target:e.target};});}
async function ingest(req,url,key){if(!sameOrigin(req))fail(403,'Origem inválida.');const events=validate(req.body);await db(url,key,'rpc/increment_navigation_totals',{method:'POST',body:JSON.stringify({p_events:events})});return {accepted:events.length};}
async function report(url,key,user,token,input){await requireAdmin(url,key,user,token);const valid=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&Number.isFinite(Date.parse(s));if(!valid(input.from)||!valid(input.to)||input.from>input.to||(Date.parse(input.to)-Date.parse(input.from))>366*86400000)fail(400,'Período inválido.');const rows=await db(url,key,'navigation_totals?day=gte.'+input.from+'&day=lte.'+input.to+'&select=day,event,target,count&order=day.desc&limit=10000');return {rows,notice:'Totais agregados de eventos. Não representam usuários únicos, jornadas individuais ou conversões atribuídas.'};}
module.exports={validate,ingest,report};
