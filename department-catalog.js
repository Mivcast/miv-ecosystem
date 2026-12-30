(function(root){
 'use strict';
 const commercialNeeds={market:['organization'],brand:['brand'],products:['profit','sales'],customers:['whatsapp','sales'],physical:['brand'],digital:['brand','attraction'],marketing:['attraction','sales','whatsapp'],management:['organization','profit']};
 const tools=new Set(['calendario','tool-calendario','monthly-strategy-plan','markia-app','agendamentos','financeiro','orcamentos']);
 const specialists=new Set(['consult-markia','mentoria-area','consult-setor','consult-completa','consult-acomp']);
 function typeOf(entry,resources={}){
  if(entry.kind==='assessment'||entry.id.startsWith('assessment:')||['bundle','point'].includes(entry.item?.commerce?.fulfillment_kind))return 'assessment';
  if(entry.kind==='tools'||entry.item?.special==='business-tool'||entry.id.startsWith('tool:')||tools.has(entry.id))return 'tools';
  if(entry.kind==='specialist'||entry.id.startsWith('svc-')||specialists.has(entry.id))return 'specialist';
  const native=resources[entry.id]?.kind;
  if(entry.kind==='content'||native==='content'||entry.id.startsWith('learn-'))return 'content';
  if(native==='tool')return 'tools';if(native==='service')return 'specialist';return 'strategy';
 }
 function analysisId(entry,cards){
  if(entry.kind==='assessment')return entry.assessment||entry.id.replace(/^assessment:/,'');
  const commerce=entry.item?.commerce,bundle=commerce?.fulfillment_kind==='bundle'?commerce.target_id:entry.id.startsWith('diagnosis:')?entry.id.slice(10):null;
  const point=commerce?.fulfillment_kind==='point'?commerce.target_id:entry.id.startsWith('solution:')?entry.id.slice(9):null;
  return cards.find(card=>card.id===bundle||(point&&(card.qs||[]).some(q=>q.id===point)))?.id||null;
 }
 function unique(entries,cards,resolve){
  const seen=new Set(),rows=entries.filter(Boolean).map(entry=>{const id=analysisId(entry,cards);return resolve&&id?resolve('assessment:'+id)||entry:entry;}).filter(e=>!seen.has(e.id)&&seen.add(e.id));
  const assessments=new Set(rows.filter(e=>e.kind==='assessment').map(e=>e.assessment||e.id.replace(/^assessment:/,'')));
  const owner=new Map(cards.flatMap(card=>(card.qs||[]).map(q=>[q.id,card.id])));
  return rows.filter(entry=>{
   if(entry.kind==='assessment')return true;
   const commerce=entry.item?.commerce;
   const bundle=commerce?.fulfillment_kind==='bundle'?commerce.target_id:entry.id.startsWith('diagnosis:')?entry.id.slice(10):null;
   const point=commerce?.fulfillment_kind==='point'?commerce.target_id:entry.id.startsWith('solution:')?entry.id.slice(9):null;
   return !assessments.has(bundle)&&!assessments.has(owner.get(point));
  });
 }
 const api={unique,analysisId,typeOf,commercialNeeds};if(typeof module==='object'&&module.exports)module.exports=api;else root.MivDepartmentCatalog=api;
})(typeof window==='undefined'?globalThis:window);
