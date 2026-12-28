(() => {
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const scope=()=>JSON.stringify([mivUser?.id||'',mivActiveCompanyId||null]);
 async function open(id){
  const initial=scope(),dialog=document.createElement('dialog');dialog.className='miv-consult-dialog';dialog.innerHTML='<header><h2>Análise salva</h2><button type="button" class="outline">Fechar</button></header><p role="status">Carregando relatório salvo…</p><div data-analysis-snapshot></div>';dialog.querySelector('button').onclick=()=>{dialog.close();dialog.remove();};dialog.addEventListener('cancel',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
  try{const {run}=await window.MivCompanyInformation.request('analysis-run-load',null,{run_id:id});if(!dialog.isConnected||scope()!==initial)return;
   if(run.kind==='market'){dialog.close();dialog.remove();window.MivMarketReport.open({runId:run.id});return;}
   dialog.querySelector('[role="status"]').textContent=run.niche+' · '+new Date(run.created_at).toLocaleString('pt-BR')+' · versão salva, sem refazer a análise.';
   const host=dialog.querySelector('[data-analysis-snapshot]');host.innerHTML=window.MivConsultation.reportHTML(run.report)+'<button type="button" class="outline" data-print-snapshot>Imprimir / salvar PDF</button>';
   window.MivConsultationReport?.bind(host);
   host.querySelector('[data-print-snapshot]').onclick=()=>{const printable=document.createElement('div');printable.id='miv-consult-print';printable.innerHTML=host.querySelector('.miv-consult-report')?.outerHTML||window.MivConsultation.reportHTML(run.report);document.body.append(printable);document.body.classList.add('miv-print-consult');try{window.print();}finally{document.body.classList.remove('miv-print-consult');printable.remove();}};
  }catch(e){if(dialog.isConnected&&scope()===initial)dialog.querySelector('[role="status"]').textContent=e.message;}
 }
 let savedScope='',savedRuns=[];
 function decorate(){const valid=savedScope===scope()&&!!mivUser;document.querySelectorAll('[data-analysis-item]').forEach(card=>{const runs=valid?savedRuns.filter(r=>r.item_id===card.dataset.analysisItem&&(!r.niche||r.niche===(window.MivNiche?.current?.()||r.niche))):[];const prior=card.querySelector('[data-analysis-generated]');if(!runs.length){prior?.remove();card.classList.remove('has-generated-analysis');return;}card.classList.add('has-generated-analysis');if(prior)return;const badge=document.createElement('span');badge.dataset.analysisGenerated='true';badge.className='analysis-generated-badge';badge.textContent='✓ Análise gerada · '+runs.length+(runs.length===1?' versão salva':' versões salvas');card.querySelector('.cardBody')?.prepend(badge);});}
 async function mount(){
  decorate();
  for(const host of document.querySelectorAll('[data-analysis-run-list]')){
   const initial=scope();if(host.dataset.historyOwner===initial)continue;host.dataset.historyOwner=initial;
   host.innerHTML='<h3>Suas análises geradas</h3><p role="status">Carregando versões salvas…</p>';
   if(!mivUser){host.querySelector('[role="status"]').textContent='Entre na conta para acessar seus relatórios.';continue;}
   try{const data=await window.MivCompanyInformation.request('analysis-run-list');if(!host.isConnected||scope()!==initial)continue;savedScope=initial;savedRuns=data.runs||[];decorate();host.innerHTML='<h3>Suas análises geradas</h3><p>Abra uma versão já salva ou volte ao card para refazer. Seus checklists de aplicação continuam abaixo.</p>'+(data.runs.length?'<div class="miv-consult-saved">'+data.runs.map(r=>`<button type="button" class="outline" data-snapshot-id="${esc(r.id)}"><strong>${esc(r.title)}</strong><span>${esc(r.niche)} · ${new Date(r.created_at).toLocaleString('pt-BR')}</span><small>Ver relatório salvo</small></button>`).join('')+'</div>':'<p>As novas versões dos seus relatórios aparecerão aqui. Consultas anteriores continuam na seção de consultas da Central.</p>');host.querySelectorAll('[data-snapshot-id]').forEach(b=>b.onclick=()=>open(b.dataset.snapshotId));}
   catch(e){if(host.isConnected&&scope()===initial){host.querySelector('[role="status"]').textContent=e.message;const retry=document.createElement('button');retry.type='button';retry.textContent='Tentar novamente';retry.onclick=()=>{delete host.dataset.historyOwner;mount();};host.append(retry);}}
  }
 }
 let timer;new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(mount,100);}).observe(document.querySelector('main'),{subtree:true,childList:true});
 for(const event of ['miv:consultation-saved','miv-session-ready'])window.addEventListener(event,()=>{savedScope='';savedRuns=[];decorate();document.querySelectorAll('[data-analysis-run-list]').forEach(h=>delete h.dataset.historyOwner);mount();});
 window.MivAnalysisHistory={open,mount};mount();
})();
