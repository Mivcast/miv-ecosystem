const defaults=require('../home-hub-config.js');
const targets=require('./home-hub-targets.json');
const {db}=require('./diagnosis-service.cjs');
const {requireAdmin}=require('./privacy-service.cjs');
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
function text(value,max){if(typeof value!=='string'||!value.trim()||value.length>max||/[\u0000-\u0008]/.test(value))fail(400,'Preencha os textos dentro dos limites indicados.');return value.trim();}
function refs(value,allowed,max=100){if(!Array.isArray(value)||value.length<1||value.length>max||value.some(id=>typeof id!=='string'||!allowed.has(id))||new Set(value).size!==value.length)fail(400,'Selecione recursos válidos, sem repetições.');return [...value];}
function validate(value,available=targets){
 const allowed=new Set(available.map(t=>t.id));
 if(!value||!Array.isArray(value.categories)||value.categories.length!==8)fail(400,'Mantenha as oito necessidades.');
 const hero={title:text(value.hero?.title,240),text:text(value.hero?.text,700)};
 const plans=Object.fromEntries(['pro','premium'].map(plan=>{
  const p=value.plans?.[plan];if(!Array.isArray(p?.benefits)||p.benefits.length<1||p.benefits.length>8)fail(400,'Informe até oito benefícios por plano.');
  return [plan,{title:text(p.title,100),benefits:p.benefits.map(v=>text(v,200))}];
 }));
 const categories=value.categories.map((c,i)=>{
  const baseline=defaults.categories[i];if(!c||c.id!==baseline.id||!Array.isArray(c.needs)||c.needs.length!==baseline.needs.length)fail(400,'Preserve os identificadores das necessidades.');
  return {id:c.id,icon:baseline.icon,title:text(c.title,120),summary:text(c.summary,240),heading:text(c.heading,240),description:text(c.description,1000),commercialNeeds:baseline.commercialNeeds,needs:c.needs.map((n,j)=>{
   if(!n||n.id!==baseline.needs[j].id)fail(400,'Preserve os identificadores dos filtros.');
   return {id:n.id,title:text(n.title,120),ids:refs(n.ids,allowed)};
  })};
 });
 return {hero,plans,featured:refs(value.featured,allowed,4),categories};
}
async function available(url,key){
 const [products,cards,learning]=await Promise.all([
  db(url,key,'commerce_products?select=item_id,title,fulfillment_kind,target_id,need,active&order=title.asc'),
  db(url,key,'ecosystem_cards?select=item_id,title&order=title.asc'),
  db(url,key,'learning_content?select=slug,title&order=title.asc')
 ]);
 const map=new Map(targets.map(t=>[t.id,t]));
 for(const tool of require('../business-tools-data.js').tools)map.set(tool.id,{id:tool.id,title:tool.title,kind:'tools',department:tool.department});
 for(const row of [...products,...cards])if(typeof row.item_id==='string')map.set(row.item_id,{...map.get(row.item_id),id:row.item_id,title:row.title||row.item_id,...(row.fulfillment_kind?{commerce:{fulfillment_kind:row.fulfillment_kind,target_id:row.target_id},...(row.active===true?{commercialNeed:row.need}:{})}:{})});
 // Learning resources use their persisted IDs in the existing catalog.
 for(const row of learning)if(typeof row.slug==='string')map.set('learn-'+row.slug,{id:'learn-'+row.slug,title:row.title||row.slug});
 const model=require('../department-catalog.js'),resources=require('../department-data.json').resources;
 return [...map.values()].map(row=>({...row,title:row.id.startsWith('assessment:')?row.title.replace(/\s*·\s*Autoavaliação$/i,''):row.title,resourceType:model.typeOf({...row,item:{commerce:row.commerce}},resources)}));
}
async function load(url,key){const row=(await db(url,key,'homepage_settings?id=eq.global&select=revision,document&limit=1'))[0];return row?{revision:row.revision,document:row.document}:{revision:1,document:defaults};}
async function admin(url,key,user,token,input){
 await requireAdmin(url,key,user,token);
 const options=await available(url,key);
 if(input.action==='home-admin-get')return {...await load(url,key),targets:options};
 if(!Number.isSafeInteger(input.revision)||input.revision<1)fail(400,'Revisão inválida. Recarregue a configuração.');
 const document=validate(input.document,options);
 const saved=await db(url,key,`homepage_settings?id=eq.global&revision=eq.${input.revision}`,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({revision:input.revision+1,document,updated_by:user.id,updated_at:new Date().toISOString()})});
 if(!saved.length)fail(409,'Outra edição foi publicada. Recarregue antes de salvar.');
 return {revision:saved[0].revision,document,targets:options};
}
module.exports={defaults,targets,validate,load,admin,available};
