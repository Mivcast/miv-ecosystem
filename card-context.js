/* Confirm and correct the canonical activity without leaving the current modal. */
(() => {
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const context=()=>({user:mivUser?.id||'',company_id:mivActiveCompanyId||null,niche:state.profile.niche||''});
 const scope=()=>JSON.stringify(context());
 const ownerScope=()=>JSON.stringify([context().user,context().company_id]);
 function editInline(host){
  host.querySelector('.card-niche-editor')?.remove();const initial=ownerScope(),editor=document.createElement('div'),id='card-niche-'+crypto.randomUUID();editor.className='card-niche-editor';
  const choices=(window.MIV_NICHE_CATALOG||[]).flatMap(g=>[g.name,...g.subs]);
  editor.innerHTML=`<label>Qual atividade você quer analisar?<input list="${id}" maxlength="100" value="${esc(window.MivNiche?.current()||'')}" placeholder="Ex.: Médico ou Loja de Roupas"><datalist id="${id}">${choices.map(v=>`<option value="${esc(v)}"></option>`).join('')}</datalist></label><p>Escolha uma atividade ou especialidade. A alteração será usada no seu perfil, na Central e nos próximos cards.</p><button type="button" class="primary" data-inline-save>Salvar atividade</button><button type="button" class="outline" data-inline-cancel>Cancelar</button><p role="status"></p>`;host.append(editor);
  return new Promise(resolve=>{editor.querySelector('[data-inline-cancel]').onclick=()=>{editor.remove();resolve(null);};editor.querySelector('[data-inline-save]').onclick=async()=>{const button=editor.querySelector('[data-inline-save]'),status=editor.querySelector('[role="status"]');if(ownerScope()!==initial){status.textContent='Sua conta ou empresa mudou. Reabra o card.';return;}button.disabled=true;status.textContent='Salvando sua atividade…';try{const result=await window.MivNiche.setInline(editor.querySelector('input').value);if(ownerScope()!==initial)return;editor.remove();resolve(result);}catch(e){status.textContent=e.message;button.disabled=false;}};});
 }
 function correct(host){return host?editInline(host):null;}
 function confirm(host,{buttonLabel='Confirmar nicho e continuar',extraHTML=''}={}){
  const initial=ownerScope(),ctx=context(),generic=!ctx.niche||/vis[aã]o geral|meu neg[oó]cio/i.test(ctx.niche);
  host.innerHTML=`<span class="eyebrow">EXPERIÊNCIA PERSONALIZADA</span><h3>Vamos considerar esta atividade?</h3><p>Confirme sua atividade. Se precisar, corrija aqui mesmo antes de continuar.</p><form data-card-context><label>Sua atividade<input value="${esc(ctx.niche)}" readonly aria-readonly="true"></label><button type="button" class="outline" data-card-correct>${generic?'Escolher meu nicho':'Corrigir meu nicho'}</button>${extraHTML}<button type="submit" class="primary" ${generic?'disabled':''}>${esc(buttonLabel)}</button><p role="status">${generic?'Escolha sua atividade aqui para personalizar este card.':''}</p></form>`;
  host.querySelector('[data-card-correct]').onclick=async()=>{const result=await editInline(host);if(!result||!host.isConnected||ownerScope()!==initial)return;host.querySelector('input[readonly]').value=context().niche;host.querySelector('[type="submit"]').disabled=false;host.querySelector('form>[role="status"]').textContent='Atividade atualizada e salva na sua conta.';};
  return new Promise(resolve=>host.querySelector('form').addEventListener('submit',event=>{event.preventDefault();if(!host.isConnected||ownerScope()!==initial){host.querySelector('[role="status"]').textContent='Sua conta ou empresa mudou. Abra o card novamente.';return;}if(host.querySelector('.card-niche-editor')){host.querySelector('form>[role="status"]').textContent='Salve ou cancele a correção da atividade antes de continuar.';return;}resolve({...Object.fromEntries(new FormData(event.currentTarget)),...context(),confirmed:true});}));
 }
 window.MivCardContext={context,scope,ownerScope,confirm,correct,editInline};
})();
