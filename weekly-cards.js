/* The browser displays authenticated weekly rights; only the server grants them. */
(() => {
 let snapshot=null,owner='',pending=new Map();
 const user=()=>mivUser?.id||'';
 const has=id=>owner===user()&&!!user()&&(snapshot?.items||[]).includes(id);
 async function request(action,item){const initial=user(),session=await mivSupabase?.auth.getSession();if(!initial||session?.data?.session?.user?.id!==initial)throw Error('Entre na conta para usar seu card da semana.');const claim=action==='weekly-card-claim',r=await fetch('/api/diagnoses'+(claim?'':'?action='+action),{method:claim?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+session.data.session.access_token,'Content-Type':'application/json'},...(claim?{body:JSON.stringify({action,item_id:item})}:{})});const data=await r.json();if(!r.ok)throw Object.assign(Error(data.error||'Não foi possível conferir sua cortesia.'),{status:r.status});if(initial!==user())throw Error('Sua conta mudou. Reabra o card.');owner=initial;snapshot=data;render();return data;}
 async function refresh(){if(!user()){owner='';snapshot=null;render();return;}await request('weekly-card-status');}
 async function ensure(id){if(!mivUser||hasProAccess()||accessState.purchases.has(id)||has(id))return true;const item=getItem(id),product=window.MivCommerce?.product(id);if(product?.price_cents===0||item?.access==='Grátis'||['consult-sale','service-sale','notify'].includes(item?.special))return true;const key=user()+':'+id;if(pending.has(key))return pending.get(key);const job=request('weekly-card-claim',id).then(r=>{if(r.allowed){window.MivDiagnosis?.hydrate(true).catch(()=>{});toast('Card liberado com sua cortesia semanal. Você poderá reabri-lo na Central.');}return r.allowed;}).catch(e=>{if(e.status!==400)toast(e.message);return false;}).finally(()=>pending.delete(key));pending.set(key,job);return job;}
 function render(){document.querySelectorAll('[data-weekly-card-summary]').forEach(h=>{const ready=owner===user()&&!!user(),text=!ready?'Conferindo seu card gratuito da semana…':snapshot?.remaining?'Você tem 1 card gratuito para escolher nesta semana. Os termômetros continuam gratuitos.':'Seu card desta semana já foi escolhido. Nova escolha na segunda-feira, '+new Date(snapshot.next_reset_at).toLocaleDateString('pt-BR')+'. Cards já liberados continuam disponíveis.';if(h.textContent!==text)h.textContent=text;});}
 const originalAccess=hasItemAccess;hasItemAccess=item=>!!item&&(has(item.id)||originalAccess(item));
 const originalMonthly=hasMonthlyPlanAccess;hasMonthlyPlanAccess=()=>has('monthly-strategy-plan')||originalMonthly();
 const originalOpen=openItem;openItem=async function(id){if(mivUser&&!hasItemAccess(getItem(id)))await ensure(id);return originalOpen(id);};
 if(window.MivEvolution){const original=window.MivEvolution.openCard;window.MivEvolution.openCard=async function(id,...args){if(mivUser)await ensure('diagnosis:'+id);return original.call(this,id,...args);};}
 const originalLoad=loadAccessFromSupabase;loadAccessFromSupabase=async function(...args){await originalLoad(...args);try{await refresh();}catch{}renderAccessUI();};
 window.addEventListener('miv-auth-session',()=>{owner='';snapshot=null;pending.clear();render();});
 window.addEventListener('miv-session-ready',()=>refresh().catch(()=>{}));
 let timer;new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(render,100);}).observe(document.querySelector('main'),{subtree:true,childList:true});
 window.MivWeeklyCards={has,ensure,refresh};if(mivUser)refresh().catch(()=>{});
})();
