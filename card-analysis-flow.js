/* The same context -> generation -> saved result sequence used by the market pilot. */
(() => {
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function mount(panel,id,s,options,{api,context,scope,reportHTML}){
  let ownScope=scope(),busy=false,poll=null,lastStage='',requestId=null;
  const initialOwner=window.MivCardContext?.ownerScope?.(),valid=()=>panel.isConnected&&scope()===ownScope&&(!initialOwner||initialOwner===window.MivCardContext?.ownerScope?.());
  const reset=()=>panel.closest('dialog')?.scrollTo({top:0,behavior:'instant'});
  function shell(){panel.innerHTML=`<div class="market-report-actions"><button type="button" class="primary" data-card-new>Gerar nova análise · 1 interação MARK.IA</button><button type="button" class="outline" data-card-saved>Ver análise já gerada</button></div><p role="status" data-card-status></p><div data-card-progress></div><div data-card-result></div>`;panel.querySelector('[data-card-new]').onclick=startNew;panel.querySelector('[data-card-saved]').onclick=loadSaved;reset();}
  function status(text){const el=panel.querySelector('[data-card-status]');if(el)el.textContent=text;}
  function showError(e){if(!valid())return;status(['TimeoutError','AbortError'].includes(e.name)?'A resposta demorou mais que o esperado. Consulte a análise salva antes de gerar outra versão; a preparação pode continuar no servidor.':e.message+(e.refunded?' A interação reservada foi devolvida.':''));}
  function display(report){
   shell();status('Análise salva na Minha Central. Consultar esta versão não usa outra interação.');
   const result=panel.querySelector('[data-card-result]');result.innerHTML=reportHTML(report)+'<div class="miv-consult-actions"><button type="button" class="outline" data-card-print>Imprimir / salvar PDF</button><button type="button" class="outline" data-card-mark>Aprofundar com o MARK</button></div>';window.MivConsultationReport?.bind(result);
   result.querySelector('[data-card-print]').onclick=()=>{const content=result.querySelector('.miv-consult-report');document.getElementById('miv-consult-print')?.remove();const printable=document.createElement('div');printable.id='miv-consult-print';printable.innerHTML=content.outerHTML;document.body.append(printable);document.body.classList.add('miv-print-consult');try{window.print();}finally{document.body.classList.remove('miv-print-consult');printable.remove();}};
   result.querySelector('[data-card-mark]').onclick=()=>{const analysis=id.startsWith('diagnosis:')||id.startsWith('solution:');if(analysis&&!window.MivDiagnosis?.markAllowed()){document.querySelectorAll('dialog[open]').forEach(d=>d.close());openPlanPaywall('MARK.IA nas análises: Premium');return;}state.current={id,title:report.title,...(id.startsWith('solution:')?{diagnosis_point_id:id.slice(9)}:{})};document.querySelectorAll('dialog[open]').forEach(d=>d.close());askMarkAboutPoint(report.title,`Ajude a aplicar esta orientação ao meu negócio. Objetivo: ${report.goal}. Atividade: ${context().niche}. Contexto pertinente: ${JSON.stringify(report.context_used||{})}. Resposta: ${report.direct_answer?.text||report.interpretation||''}. Próximos passos: ${JSON.stringify(report.actions||report.steps||[])}. Diferencie informações declaradas de hipóteses, sem inventar dados.`.slice(0,4300));};
  }
  async function loadSaved(){if(!valid()||busy)return;shell();status('Consultando sua análise salva…');try{const data=await api('consultation-load',id);if(!valid())return;if(data.saved?.report){display(data.saved.report);return;}status(data.saved?.requires_access?'Seu contexto foi preservado. Libere o acesso para consultar ou gerar a orientação.':'Você ainda não tem uma análise salva deste card. Confirme os dados pertinentes da empresa para gerar a primeira versão.');}catch(e){showError(e);}}
  async function startNew(){
   if(!valid()||busy)return;if(!context().user){openAuth('login');return;}busy=true;
   try{
    panel.innerHTML='<div data-card-intake></div>';reset();
    const intake=await window.MivCompanyInformation.collect(panel.querySelector('[data-card-intake]'),s.context_method,{continueLabel:'Confirmar e gerar análise · 1 interação MARK.IA'});ownScope=scope();if(!valid())return;
    requestId=crypto.randomUUID();shell();panel.querySelectorAll('.market-report-actions button').forEach(b=>b.disabled=true);
    const progress=panel.querySelector('[data-card-progress]');lastStage='preparing';progress.innerHTML=window.MivConsultationReport.progress(lastStage,s.research);let polling=false;
    poll=setInterval(async()=>{if(!valid()){clearInterval(poll);return;}if(polling)return;polling=true;try{const data=await api('consultation-status',id);if(valid()&&busy&&data.stage&&data.stage!==lastStage&&!['failed','complete'].includes(data.stage)){lastStage=data.stage;progress.innerHTML=window.MivConsultationReport.progress(lastStage,s.research);}}catch{}finally{polling=false;}},5000);
    const data=await api('consultation-save',id,{context_only:true,scenario:intake.scenario,overrides:intake.overrides,request_id:requestId,generate_personalized:true},options.catalogSource);if(!valid())return;
    if(data.report){display(data.report);window.dispatchEvent(new Event('miv:consultation-saved'));try{await loadWorkspaceFromSupabase();}catch{}}
    else{shell();status('Os dados foram preservados. Escolha uma forma de acesso para continuar.');const button=document.createElement('button');button.type='button';button.className='primary';button.textContent='Ver opções de acesso';button.onclick=()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());if(id.startsWith('diagnosis:'))openPaywall(window.MivDiagnosis.saleItem(id.slice(10)));else if(window.MivCommerce?.product(id))window.MivCommerce.open(id);else{const item=getItem(id);if(item)openPaywall(item);else openPlanPaywall(s.title);}};panel.querySelector('[data-card-result]').append(button);}
   }catch(e){if(valid()){shell();showError(e);}}
   finally{clearInterval(poll);busy=false;if(valid()){panel.querySelector('[data-card-progress]')?.replaceChildren();panel.querySelectorAll('.market-report-actions button').forEach(b=>b.disabled=false);}}
  }
  await loadSaved();
 }
 window.MivCardAnalysisFlow={mount};
})();
