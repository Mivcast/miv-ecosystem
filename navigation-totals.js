/* First-party anonymous event counters. No visitor/session/user IDs, cookies, form values or URLs. */
(() => {
 if(location.hostname!=='miv-ecosystem.vercel.app')return;
 const names=new Set(['home','central','environments','analises','detail','report','sobre','planos']);
 const sections=new Set(['planos','consultoria','aprender']);let queue=[],timer=null;
 function track(event,target){if(navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return;if(typeof target!=='string'||target.length>160)return;queue.push({event,target});if(queue.length>=20)flush();else if(!timer)timer=setTimeout(flush,1500);}
 function flush(){clearTimeout(timer);timer=null;if(!queue.length)return;const events=queue.splice(0,20);fetch('/api/diagnoses',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'navigation-totals',events})}).catch(()=>{});}
 const original=route;route=(name,options)=>{const result=original(name,options);const page=name==='central-local'?'central':name;if(names.has(page)&&state.route===name)track('page_view',page);return result;};
 document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;const dept=b.dataset.area||b.dataset.dockArea;if(dept){track('department_open',dept);return;}const resource=b.dataset.open||b.dataset.labResource||(b.dataset.labAnalysis?'assessment:'+b.dataset.labAnalysis:'');if(resource){track('card_click',resource);return;}if(b.dataset.example){track('example_open',b.dataset.example);return;}if(b.dataset.scroll&&sections.has(b.dataset.scroll))track('section_open',b.dataset.scroll);if(b.hasAttribute('data-report-download')||b.hasAttribute('data-report-print'))track('report_export','central');},true);
 document.addEventListener('change',e=>{if(e.target.matches('[data-env-filter],[data-shelf-filter]'))track('filter_use',e.target.dataset.shelfArea||document.querySelector('#lab-dock [aria-current="true"]')?.dataset.dockArea||'environments');});
 window.MivNavigationTotals={track};
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();});track('page_view',names.has(state.route)?state.route:'home');
})();
