(function(root){
 'use strict';
 function unique(entries,cards){
  const seen=new Set(),rows=entries.filter(e=>e&&!seen.has(e.id)&&seen.add(e.id));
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
 const api={unique};if(typeof module==='object'&&module.exports)module.exports=api;else root.MivDepartmentCatalog=api;
})(typeof window==='undefined'?globalThis:window);
