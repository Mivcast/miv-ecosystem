/* Confirm the canonical niche without silently changing the account's profile. */
(() => {
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const context=()=>({user:mivUser?.id||'',company_id:mivActiveCompanyId||null,niche:state.profile.niche||''});
 const scope=()=>JSON.stringify(context());
 function correct(){document.querySelectorAll('dialog[open]').forEach(d=>d.close());route('home');const field=document.getElementById('nicheSearch');field?.scrollIntoView({behavior:'smooth',block:'center'});field?.focus();}
 function confirm(host,{buttonLabel='Confirmar nicho e continuar',extraHTML=''}={}){
  const initial=scope(),ctx=context(),generic=!ctx.niche||/vis[aã]o geral|meu neg[oó]cio/i.test(ctx.niche);
  host.innerHTML=`<span class="eyebrow">EXPERIÊNCIA PERSONALIZADA</span><h3>Vamos considerar este mercado?</h3><p>Usaremos o nicho que você já informou. Confirme antes de continuar.</p><form data-card-context><label>Seu nicho<input value="${esc(ctx.niche)}" readonly aria-readonly="true"></label><button type="button" class="outline" data-card-correct>${generic?'Escolher meu nicho':'Corrigir meu nicho'}</button>${extraHTML}<button type="submit" class="primary" ${generic?'disabled':''}>${esc(buttonLabel)}</button><p role="status">${generic?'Escolha sua atividade no início do site para personalizar este card.':''}</p></form>`;
  host.querySelector('[data-card-correct]').onclick=correct;
  return new Promise(resolve=>host.querySelector('form').addEventListener('submit',event=>{event.preventDefault();if(!host.isConnected||scope()!==initial){host.querySelector('[role="status"]').textContent='Seu perfil mudou. Abra o card novamente para confirmar o novo contexto.';return;}resolve({...Object.fromEntries(new FormData(event.currentTarget)),...ctx,confirmed:true});},{once:true}));
 }
 window.MivCardContext={context,scope,confirm,correct};
})();
