(function(root){
 'use strict';
 const labels={correct:'Está adequado',improve:'Pode melhorar',na:'Precisa fazer',skip:'Fora do meu foco',pending:'Ainda não revisado'};
 function summary(sections,data){
  const counts={correct:0,improve:0,na:0,skip:0,pending:0};
  const points=sections.flatMap((section,i)=>section.items.map(item=>({key:i+':'+item[0],title:item[1],guidance:item[2],status:Object.hasOwn(labels,data[i+':'+item[0]])?data[i+':'+item[0]]:'pending'})));
  points.forEach(point=>counts[point.status]++);
  return {counts,points,total:points.length,reviewed:points.length-counts.pending,percent:points.length?Math.round((points.length-counts.pending)/points.length*100):0};
 }
 if(typeof module==='object'&&module.exports){module.exports={summary};return;}
 const nativeRender=root.renderBusinessChecklist;
 if(typeof nativeRender!=='function')return;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 root.renderBusinessChecklist=function(item){
  if(item.id!=='diferenciacao')return nativeRender(item);
  const body=document.getElementById('detailBody'),previous=body.querySelector('.strategy-pilot');
  const panel=previous?.querySelector('[data-consultation]');
  const guidanceOpen=previous?.querySelector('.sp-guidance')?.open;
  const opened=new Set([...body.querySelectorAll('.sp-point[open]')].map(e=>e.dataset.key));
  const filter=previous?.querySelector('[data-sp-filter].active')?.dataset.spFilter||'all';
  const focus=document.activeElement?.closest('[data-business-key]')?.dataset.businessKey;
  const focusValue=document.activeElement?.dataset.businessValue;
  const scroll=root.scrollY;
  if(panel)panel.remove();
  const result=nativeRender(item),def=businessChecklistDefinitions[item.id],data=getBusinessChecklistState(item.id),model=summary(def.sections,data);
  const sections=[...body.querySelectorAll('.strategySection')],reports=body.querySelector('.channelReportActions');
  const dashboard=document.createElement('section');dashboard.className='strategy-pilot';dashboard.setAttribute('aria-label','Plano de diferenciação');
  dashboard.innerHTML=`<header class="sp-overview"><div><span class="eyebrow">ESTRATÉGIA EM AÇÃO · PILOTO</span><h2>Transforme seus diferenciais em ações.</h2><p>Revise o que sua empresa já aplica, identifique prioridades e organize os próximos passos.</p></div><div class="sp-ring" style="--progress:${model.percent}%"><strong>${model.reviewed}/${model.total}</strong><span>pontos revisados</span></div></header><p class="sp-explanation">Este painel acompanha sua revisão e aplicação da estratégia. Pontos sem resposta não são considerados problemas.</p><div class="sp-stats" aria-label="Resumo da revisão">${['correct','improve','na','pending'].map(status=>`<div class="sp-stat sp-${status}"><strong>${model.counts[status]}</strong><span>${labels[status]}</span></div>`).join('')}</div><section class="sp-next"><h3>Por onde começar?</h3><p>${esc(model.points.find(p=>p.status==='na')?.guidance||model.points.find(p=>p.status==='improve')?.guidance||(model.counts.pending?'Comece revisando os diferenciais reais. Marque a situação de cada ponto para organizar suas prioridades.':'Você revisou todos os pontos. Acompanhe a aplicação e confirme se os clientes percebem os diferenciais.'))}</p>${model.counts.skip?`<small>${model.counts.skip} ponto(s) fora do seu foco, sem classificação negativa.</small>`:''}</section><nav class="sp-nav" aria-label="Etapas da estratégia">${def.sections.map((section,i)=>`<button type="button" data-sp-jump="${i}">${i+1}. ${esc(section.name)}</button>`).join('')}<button type="button" data-sp-guidance>Orientação personalizada</button></nav><div class="sp-filters" role="group" aria-label="Filtrar pontos">${[['all','Todos'],['priority','Prioridades'],['correct','Adequados'],['pending','Não revisados'],['skip','Fora do foco']].map(([value,label])=>`<button type="button" data-sp-filter="${value}" aria-pressed="false">${label}</button>`).join('')}</div><p class="sp-filter-status" role="status"></p><div class="sp-sections"></div><details class="sp-guidance"><summary>Orientação personalizada para o seu negócio</summary><p>Use as informações da sua empresa para gerar ou consultar uma orientação. O acesso e o consumo seguem as regras do seu plano.</p><div data-strategy-guidance></div></details>`;
  const target=dashboard.querySelector('.sp-sections');
  sections.forEach((section,index)=>{
   section.id='sp-section-'+index;
   const title=document.createElement('h3');title.textContent=(index+1)+'. '+def.sections[index].name;
   section.querySelector(':scope > .eyebrow')?.replaceWith(title);
   [...section.querySelectorAll('[data-business-key]')].forEach(row=>{
    const point=model.points.find(p=>p.key===row.dataset.businessKey),details=document.createElement('details');
    details.className='sp-point sp-'+point.status;details.dataset.key=point.key;details.dataset.status=point.status;
    details.open=opened.has(point.key)||(!previous&&point===model.points[0]);
    const head=document.createElement('summary');head.innerHTML=`<span class="sp-point-title">${esc(point.title)}</span><span class="sp-badge">${labels[point.status]}</span>`;
    row.querySelector('.channelCheckText strong')?.remove();
    const guidance=row.querySelector('.channelCheckText p');if(guidance){const caption=document.createElement('strong');caption.textContent='Como colocar em prática';guidance.before(caption);}
    const parent=row.parentNode;parent.replaceChild(details,row);details.append(head,row);
   });target.append(section);
  });
  // Keep profile notices and supplements. Only replace the legacy checklist presentation.
  body.querySelector('.strategyProgress')?.remove();
  [...body.children].filter(e=>e.matches('h2,p,span.eyebrow')).forEach(e=>e.remove());
  body.prepend(dashboard);if(reports)dashboard.append(reports);
  if(panel)dashboard.querySelector('[data-strategy-guidance]').append(panel);
  const applyFilter=value=>{
   dashboard.querySelectorAll('[data-sp-filter]').forEach(button=>{const active=button.dataset.spFilter===value;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
   let visible=0;dashboard.querySelectorAll('.sp-point').forEach(point=>{point.hidden=!(value==='all'||value==='priority'&&['na','improve'].includes(point.dataset.status)||point.dataset.status===value);if(!point.hidden)visible++;});
   dashboard.querySelectorAll('.strategySection').forEach(section=>section.hidden=![...section.querySelectorAll('.sp-point')].some(p=>!p.hidden));
   dashboard.querySelector('.sp-filter-status').textContent=visible?`${visible} ponto(s) nesta visualização.`:'Nenhum ponto nesta categoria.';
  };
  dashboard.querySelectorAll('[data-sp-filter]').forEach(button=>button.onclick=()=>applyFilter(button.dataset.spFilter));applyFilter(filter);
  dashboard.querySelectorAll('[data-sp-jump]').forEach(button=>button.onclick=()=>{applyFilter('all');dashboard.querySelector('#sp-section-'+button.dataset.spJump)?.scrollIntoView({behavior:'smooth',block:'start'});});
  dashboard.querySelector('[data-sp-guidance]').onclick=()=>{const section=dashboard.querySelector('.sp-guidance');section.open=true;section.scrollIntoView({behavior:'smooth',block:'start'});};
  if(previous){dashboard.querySelector('.sp-guidance').open=!!guidanceOpen;const button=[...dashboard.querySelectorAll('[data-business-value]')].find(b=>b.closest('[data-business-key]').dataset.businessKey===focus&&b.dataset.businessValue===focusValue);button?.focus({preventScroll:true});root.scrollTo({top:scroll,behavior:'instant'});}
  const use=document.getElementById('useBtn');if(use)use.textContent='Revisar minha estratégia';
  return result;
 };
})(typeof window==='undefined'?globalThis:window);
