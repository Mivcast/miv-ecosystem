(() => {
 const key='miv:appearance:v1',body=document.body;
 const button=document.createElement('button');button.type='button';button.className='appearance-toggle';button.setAttribute('aria-label','Usar tema claro');
 const footer=document.createElement('button');footer.type='button';footer.className='appearance-footer';
 function apply(value,persist=false){const light=value==='light';body.dataset.appearance=light?'light':'dark';for(const b of [button,footer]){b.textContent=light?'☾ Tema escuro':'☀ Tema claro';b.setAttribute('aria-label',light?'Usar tema escuro':'Usar tema claro');b.setAttribute('aria-pressed',String(light));}if(persist)try{localStorage.setItem(key,light?'light':'dark');}catch{if(typeof toast==='function')toast('A preferência será mantida somente nesta sessão.');}}
 button.onclick=footer.onclick=()=>apply(body.dataset.appearance==='light'?'dark':'light',true);
 document.querySelector('.pill-menu').insertBefore(button,document.getElementById('mobileMenu'));document.querySelector('.footerCol:last-child')?.append(footer);
 let saved='dark';try{saved=localStorage.getItem(key)||'dark';}catch{}apply(saved);
 window.addEventListener('storage',e=>{if(e.key===key)apply(e.newValue);});window.MivAppearance={apply};
})();
