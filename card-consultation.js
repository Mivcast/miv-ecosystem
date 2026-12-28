/* Interviews use private, reviewed playbooks. No paid guidance is bundled in this file. */
(() => {
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const context=()=>({user:mivUser?.id||'',company_id:mivActiveCompanyId||null,niche:state.profile.niche||'Meu negócio'});
 const scope=()=>JSON.stringify(context());
 async function api(action,id,body){
  const ctx=context(),headers={'Content-Type':'application/json'};
  if(action!=='consultation-schema'){
   const session=await mivSupabase?.auth.getSession();if(!ctx.user||session?.data?.session?.user?.id!==ctx.user||!session?.data?.session?.access_token)throw Error('Entre na sua conta para salvar o contexto e gerar a orientação.');headers.Authorization='Bearer '+session.data.session.access_token;
  }
  const values={action,item_id:id,...ctx,...body};delete values.user;
  const response=await fetch('/api/diagnoses'+(body?'':'?'+new URLSearchParams(Object.fromEntries(Object.entries(values).filter(([,v])=>v!==null)))),{method:body?'POST':'GET',headers,...(body?{body:JSON.stringify(values)}:{})});
  const data=await response.json();if(!response.ok)throw Error(data.error||'Não foi possível carregar sua consulta.');return data;
 }
 function reportHTML(r){
  return `<div class="miv-consult-report"><p class="company-personal-intro">${esc(window.MIV_COMPANY_INFORMATION?.personalIntroduction(r.personalization||{})||'')}</p><span class="eyebrow">${r.mode==='brief'?'SEU BRIEFING PARA O ESPECIALISTA':'ORIENTAÇÃO PARA COLOCAR EM PRÁTICA'}</span><h3>${esc(r.title)}</h3><p>${esc(r.basis)}</p><details><summary>Seu contexto e os exemplos informados</summary>${Object.entries(r.answers||{}).filter(([k])=>k!=='branch').map(([k,v])=>`<p><b>${esc({situation:'Sua situação',evidence:'Evidências ou dúvidas',attempts:'O que já tentou',business_context:'Informações da empresa'}[k]||k)}</b><br>${esc(v||'Não informado')}</p>`).join('')}</details>${(r.reference||[]).map(q=>`<section><h4>${esc(q.question)}</h4><p>${esc(q.standard)}</p>${q.why?`<p>${esc(q.why)}</p>`:''}<ol>${(q.steps||[]).map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p><b>Exemplo:</b> ${esc(q.example)}</p></section>`).join('')}<p><b>Dificuldade selecionada:</b> ${esc(r.difficulty)}</p><h4>O que conferir na sua situação</h4><p>${esc(r.interpretation)}</p><h4>Seu primeiro passo</h4><p>${esc(r.first_action)}</p><h4>Depois, avance assim</h4><ol>${r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><h4>Exemplo para adaptar</h4><p>${esc(r.example)}</p><h4>Como acompanhar se ajudou</h4><p>${esc(r.measure)}</p><p>${esc(r.follow_up)}</p></div>`;
 }
 async function mount(host,id,options={}){
  if(id==='diagnosis:mercado'&&!options.historical&&window.MivMarketReport){return window.MivMarketReport.mount(host);}
  if(!host||host.querySelector('[data-consultation]'))return;
  let ownScope=scope();const panel=document.createElement('section');panel.className='miv-consultation';panel.dataset.consultation=id;panel.innerHTML='<p role="status">Preparando as perguntas deste assunto…</p>';host.prepend(panel);
  const initialOwner=window.MivCardContext?.ownerScope?.();const valid=()=>panel.isConnected&&ownScope===scope()&&(!initialOwner||window.MivCardContext?.ownerScope?.()===initialOwner);let s;
  if(window.MivCardContext&&!id.startsWith('diagnosis:')&&!id.startsWith('solution:')){await window.MivCardContext.confirm(panel);ownScope=scope();if(!valid())return;}
  try{s=await api('consultation-schema',id);if(!valid())return;}catch(e){if(valid())panel.innerHTML=`<p role="status">${esc(e.message)}</p>`;return;}
  const analysisId=id.startsWith('diagnosis:')?id.slice(10):id.startsWith('solution:')?id.split('.')[1]:null;
  let business='',intake={scenario:false,overrides:[]},hasSaved=false;
  panel.innerHTML=`<span class="eyebrow">${s.mode==='brief'?'VAMOS PREPARAR SUA SOLICITAÇÃO':'VAMOS ENTENDER SEU NEGÓCIO'}</span><h3>${esc(s.title)}</h3><p>${esc(s.goal)}</p><p>${s.mode==='brief'?'Responda para esclarecer o escopo antes de conversar com a equipe. Este levantamento não substitui proposta ou contratação.':s.mode==='learning'?'Use as perguntas para transformar o aprendizado deste material em uma aplicação real.':s.mode==='tool'?'Defina seu objetivo antes de usar a ferramenta abaixo. A entrevista não substitui a execução da ferramenta.':'Conte o que acontece hoje. Um exemplo real ajuda a escolher uma orientação mais útil do que uma resposta genérica.'}</p>${business?`<details><summary>Informações da empresa já disponíveis</summary><p>${esc(business)}</p></details>`:''}<form>${s.questions.map(q=>`<label>${esc(q.label)}${q.optional?' (opcional)':''}<textarea name="${esc(q.id)}" rows="3" maxlength="3000" ${q.optional?'':'required minlength="12"'} placeholder="Descreva com suas palavras. Se não sabe, conte sua dúvida e um exemplo."></textarea></label>`).join('')}<label>Qual destas dificuldades mais se aproxima do que você quer resolver?<select name="branch" required><option value="">Selecione uma situação</option>${s.branches.map(b=>`<option value="${esc(b.id)}">${esc(b.label)}</option>`).join('')}</select></label><p class="miv-consult-hint">Se nenhuma opção descreve bem seu caso, explique isso nas respostas e aprofunde com o MARK. Os exemplos não comprovam resultados da sua empresa.</p><button class="primary" type="submit">${s.mode==='brief'?'Salvar e preparar meu briefing':'Salvar e ver orientação para meu caso'}</button><p role="status" data-consult-status></p></form><div data-consult-result></div>`;
  const form=panel.querySelector('form'),status=panel.querySelector('[data-consult-status]'),result=panel.querySelector('[data-consult-result]');
  async function beginRevision(){
   if(window.MivCompanyInformation&&analysisId){form.hidden=true;result.hidden=true;const host=document.createElement('div');form.before(host);try{intake=await window.MivCompanyInformation.collect(host,analysisId);ownScope=scope();if(!valid())return;const context=await window.MivCompanyInformation.analysisContext(analysisId,intake);business=context.text;}catch(e){form.hidden=false;result.hidden=false;throw e;}finally{host.remove();}}
   result.replaceChildren();result.hidden=false;form.hidden=false;panel.closest('dialog')?.scrollTo({top:0});status.textContent='Revise as respostas. Salvar criará uma nova versão, preservando as anteriores.';
  }
  function display(r){
   hasSaved=true;form.hidden=true;
   result.innerHTML=reportHTML(r)+'<div class="miv-consult-actions"><button type="button" class="outline" data-consult-print>Imprimir / salvar PDF</button><button type="button" class="outline" data-consult-mark>Aprofundar com o MARK</button></div>';
   result.querySelector('[data-consult-print]').onclick=()=>{const content=result.querySelector('.miv-consult-report');document.querySelector('#miv-consult-print')?.remove();const printable=document.createElement('div');printable.id='miv-consult-print';printable.innerHTML=content.outerHTML;document.body.append(printable);document.body.classList.add('miv-print-consult');try{window.print();}finally{document.body.classList.remove('miv-print-consult');printable.remove();}};
   result.querySelector('[data-consult-mark]').onclick=()=>{
    const request=`Preciso aprofundar ${r.title}. Pergunta/objetivo: ${r.goal}. Nicho: ${context().niche}. Contexto informado por mim: ${JSON.stringify(r.answers)}. Orientação estruturada recebida: ${r.first_action}. Ajude a conferir hipóteses, explique com exemplos adequados e proponha uma ação viável. Não invente dados sobre a empresa.`;
    const analysis=r.item_id.startsWith('diagnosis:')||r.item_id.startsWith('solution:');
    if(analysis&&!window.MivDiagnosis?.markAllowed()){document.querySelectorAll('dialog[open]').forEach(d=>d.close());openPlanPaywall('MARK.IA nas análises: Premium');return;}
    state.current={id:r.item_id.startsWith('solution:')?'diagnosis:'+r.item_id.split('.')[1]:r.item_id,title:r.title,...(r.item_id.startsWith('solution:')?{diagnosis_point_id:r.item_id.slice(9)}:{})};
    document.querySelectorAll('dialog[open]').forEach(d=>d.close());askMarkAboutPoint(r.title,request);
   };
   const actions=document.createElement('div');actions.className='miv-consult-actions';actions.innerHTML='<button type="button" class="outline" data-view-saved>Ver análise já gerada</button><button type="button" class="primary" data-redo-analysis>Refazer análise e criar nova versão</button>';result.prepend(actions);actions.querySelector('[data-view-saved]').onclick=()=>{form.hidden=true;result.querySelector('.miv-consult-report').scrollIntoView({behavior:'smooth',block:'start'});};actions.querySelector('[data-redo-analysis]').onclick=()=>beginRevision().catch(e=>status.textContent=e.message);
  }
  let dirty=false;form.addEventListener('input',()=>{dirty=true;status.textContent='Respostas alteradas. Salve para atualizar a orientação.';result.replaceChildren();});
  if(context().user){try{const loaded=await api('consultation-load',id);if(!valid()||dirty)return;if(loaded.saved){for(const q of [...s.questions,{id:'branch'}])form.elements[q.id].value=loaded.saved.answers?.[q.id]||'';status.textContent=loaded.saved.requires_access?'Contexto recuperado. Libere as soluções para gerar a orientação.':'Contexto recuperado da sua conta.';if(loaded.saved.report)display(loaded.saved.report);}else if(loaded.suggestion){
    const reuse=document.createElement('button');reuse.type='button';reuse.className='outline';reuse.textContent='Reaproveitar contexto de '+loaded.suggestion.title;status.before(reuse);
    reuse.onclick=()=>{for(const q of s.questions)form.elements[q.id].value=loaded.suggestion.answers?.[q.id]||'';dirty=true;status.textContent='Contexto reaproveitado. Revise as respostas para a pergunta deste card e selecione a dificuldade atual.';reuse.remove();};
   }}catch(e){if(valid())status.textContent=e.message;}}
  if(!hasSaved&&analysisId)try{await beginRevision();}catch(e){status.textContent=e.message;}
  form.addEventListener('submit',async event=>{
   event.preventDefault();if(!valid()){status.textContent='Sua conta ou empresa mudou. Abra o card novamente.';return;}if(!context().user){status.textContent='Entre na conta para salvar suas respostas.';openAuth('login');return;}
   const button=form.querySelector('[type="submit"]');button.disabled=true;status.textContent='Estamos salvando suas respostas e preparando a orientação…';
   try{const answers=Object.fromEntries(new FormData(form));answers.business_context=business.slice(0,4000);const data=await api('consultation-save',id,{answers,scenario:intake.scenario,overrides:intake.overrides});if(!valid())return;status.textContent=data.requires_access?'Contexto salvo na sua conta. Use as opções de acesso do card para liberar as soluções e gerar a orientação.':'Respostas e orientação salvas na Minha Central.';if(data.report)display(data.report);dirty=false;window.dispatchEvent(new Event('miv:consultation-saved'));try{await loadWorkspaceFromSupabase();}catch{}}catch(e){if(valid())status.textContent=e.message;}finally{if(valid())button.disabled=false;}
  });
 }
 for(const name of ['showDetail','showChannelsDetail','showBusinessChecklist','showMarketingChecklist','showCommercialDetail','showToolPreview']){
  const original=window[name];if(typeof original!=='function')continue;window[name]=function(item,...args){const result=original.call(this,item,...args);mount(document.getElementById('detailBody'),item.id);const use=document.getElementById('useBtn'),action=use?.onclick;if(action&&name!=='showDetail')use.onclick=function(...events){const value=action.apply(this,events);mount(document.getElementById('detailBody'),item.id);return value;};return result;};
 }
 // Other entry points (calendar and monthly report) retain their actual tool below the interview.
 const calendar=openCalendar;openCalendar=async function(...args){const value=await calendar.apply(this,args);mount(document.getElementById('calendario-marketing'),'calendario');return value;};
 const monthly=openMonthlyPlanModal;openMonthlyPlanModal=function(...args){const value=monthly.apply(this,args);mount(document.querySelector('#monthlyPlanDialog'),'monthly-strategy-plan');return value;};
 let centralPending=false;
 async function central(){
  const host=document.getElementById('central-account');if(!host||host.querySelector('[data-consultation-list]')||!context().user||centralPending)return;
  const ownScope=scope(),section=document.createElement('section');section.className='miv-consultation';section.dataset.consultationList='';section.innerHTML='<h2>Minhas consultas e orientações</h2><p role="status">Carregando…</p>';host.prepend(section);centralPending=true;
  try{const data=await api('consultation-list','');if(!section.isConnected||ownScope!==scope())return;section.innerHTML='<h2>Minhas consultas e orientações</h2><p>Retome as respostas, revise o próximo passo ou salve uma cópia em PDF.</p>'+ (data.consultations.length?'<div class="miv-consult-saved">'+data.consultations.map(r=>`<button class="outline" type="button" data-consult-open="${esc(r.item_id)}" data-analysis-run="${esc(r.run_id||'')}" data-market-key="${esc(r.market_key||'')}">${esc(r.title)} · ${r.has_report?'Orientação salva':'Contexto salvo'}<small>${new Date(r.updated_at).toLocaleDateString('pt-BR')}</small></button>`).join('')+'</div>':'<p>Ao responder às perguntas de um card, suas consultas aparecerão aqui.</p>');section.querySelectorAll('[data-consult-open]').forEach(b=>b.onclick=()=>{if(b.dataset.analysisRun){window.MivAnalysisHistory.open(b.dataset.analysisRun);return;}if(b.dataset.marketKey){window.MivMarketReport.open({reportKey:b.dataset.marketKey});return;}const dialog=document.createElement('dialog');dialog.className='miv-consult-dialog';dialog.innerHTML='<button type="button" class="outline">Fechar</button><div data-consult-body></div>';dialog.querySelector('button').onclick=()=>{dialog.close();dialog.remove();};dialog.addEventListener('cancel',()=>dialog.remove());document.body.append(dialog);dialog.showModal();mount(dialog.querySelector('[data-consult-body]'),b.dataset.consultOpen,{historical:true});});}catch(e){if(section.isConnected)section.querySelector('[role="status"]').textContent=e.message;}finally{centralPending=false;}
 }
 let timer;new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(central,100);}).observe(document.querySelector('main'),{childList:true,subtree:true});
 window.addEventListener('miv:consultation-saved',()=>{document.querySelector('[data-consultation-list]')?.remove();central();});
 window.MivConsultation={mount,reportHTML};
 central();
})();
