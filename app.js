const accessState={plan:'free',subscription:null,purchases:new Set(),ready:false};
const state={profile:JSON.parse(localStorage.getItem('mivV3Profile')||'null')||{niche:'Visão geral para negócios',theme:'clean',objective:'crescer'},favorites:JSON.parse(localStorage.getItem('mivV3Fav')||'[]'),analysisFav:JSON.parse(localStorage.getItem('mivV3AnalysisFav')||'[]'),history:JSON.parse(localStorage.getItem('mivV3History')||'[]'),reports:JSON.parse(localStorage.getItem('mivV3Reports')||'[]'),route:'home',current:null,toolFilter:'Todos',learnFilter:'Todos'};
let marketTrendItems=[],competitorInsightItems=[];
let pendingAuthAction=null;
const groups=window.MIV_NICHE_CATALOG||[
 {name:'Profissionais da Saúde',theme:'medical',subs:['Médico','Cardiologista','Dermatologista','Dentista','Fisioterapeuta','Nutricionista','Psicólogo','Fonoaudiólogo']},
 {name:'Bem-estar & Terapias',theme:'health',subs:['Terapeuta','Psicanalista','Massoterapeuta','Reiki','Yoga','Pilates','Clínica de bem-estar']},
 {name:'Fitness & Esporte',theme:'fitness',subs:['Personal Trainer','Academia','Crossfit','Treinador esportivo','Estúdio funcional','Assessoria de corrida']},
 {name:'Marketing & Criativos',theme:'agency',subs:['Agência de Marketing','Social Media','Designer','Gestor de Tráfego','Produtora de Vídeo','Fotógrafo','Web Designer']},
 {name:'Comércio & Varejo',theme:'retail',subs:['Loja de Roupas','Calçados','Boutique','Supermercado','Ótica','Papelaria','Pet Shop','Loja de Móveis']},
 {name:'Alimentação',theme:'food',subs:['Restaurante','Hamburgueria','Pizzaria','Padaria','Cafeteria','Doceria','Marmitaria','Delivery']},
 {name:'Beleza & Estética',theme:'beauty',subs:['Clínica de Estética','Salão de Beleza','Barbearia','Manicure','Maquiadora','Esteticista','Micropigmentação']},
 {name:'Serviços Profissionais',theme:'clean',subs:['Consultor','Contador','Corretor de Seguros','Engenheiro','Arquiteto','Prestador de Serviço','Empresa B2B']},
 {name:'Jurídico',theme:'legal',subs:['Advogado','Escritório de Advocacia','Advogado Trabalhista','Advogado Previdenciário','Advogado Empresarial']},
 {name:'Construção & Casa',theme:'construction',subs:['Construtora','Reformas','Gesso','Marcenaria','Serralheria','Elétrica','Energia Solar','Paisagismo']},
 {name:'Automotivo',theme:'auto',subs:['Oficina Mecânica','Auto Elétrica','Funilaria','Estética Automotiva','Loja de Veículos','Moto Peças','Rastreamento Veicular']},
 {name:'Educação',theme:'medical',subs:['Escola','Professor Particular','Curso Livre','Escola de Idiomas','Reforço Escolar','Mentor','Treinamento Corporativo']},
 {name:'Imobiliário',theme:'legal',subs:['Imobiliária','Corretor de Imóveis','Construtora Imobiliária','Administração de Condomínios']},
 {name:'Tecnologia',theme:'agency',subs:['Software House','SaaS','Suporte de TI','Automação','Desenvolvedor','Consultoria de Tecnologia']}
];
const niches={};groups.forEach(g=>{niches[g.name]={theme:g.theme,group:g.name};g.subs.forEach(s=>niches[s]={theme:g.theme,group:g.name})});
const companyFieldSuggestions={
 cpGoals:['Aumentar vendas','Atrair mais clientes qualificados','Melhorar presença digital','Profissionalizar atendimento','Aumentar recompra','Organizar processos','Melhorar posicionamento','Vender mais pelo WhatsApp','Fortalecer marca','Criar rotina de marketing'],
 cpProblems:['Poucos clientes novos','Baixa conversão','Falta de tempo para marketing','Atendimento sem padrão','Poucas indicações','Preço muito questionado','Instagram parado','Google desatualizado','Equipe sem processo','Dificuldade para diferenciar a oferta'],
 cpChannels:['Instagram','WhatsApp','Google Meu Negócio','Site','Loja física','Indicação','Tráfego pago','TikTok','Facebook','E-mail','Marketplace','Delivery']
};
const OTHER_NICHE_VALUE='__other__';
function fillSelectOptions(select,values,placeholder,value='',allowOther=false){
 if(!select)return;
 const current=value||select.value||'';
 select.innerHTML=`<option value="">${placeholder}</option>`+values.map(v=>`<option value="${v}">${v}</option>`).join('')+(allowOther?`<option value="${OTHER_NICHE_VALUE}">Outra opção</option>`:'');
 if(values.includes(current))select.value=current;
 else if(allowOther&&current)select.value=OTHER_NICHE_VALUE;
}
function otherInputFor(selectId){return document.getElementById(selectId.replace('Niche','OtherNiche').replace('Subniche','OtherSubniche'))}
function syncOtherInput(selectId,value=''){
 const select=document.getElementById(selectId),input=otherInputFor(selectId);if(!select||!input)return;
 const isOther=select.value===OTHER_NICHE_VALUE;
 input.hidden=!isOther;
 if(isOther&&value&&!input.value)input.value=value;
 if(!isOther)input.value='';
}
function selectedWithOther(selectId){
 if(window.MivNiche&&['calNiche','regNiche','cpNiche','cpSubniche'].includes(selectId))return window.MivNiche.value(selectId);
 const select=document.getElementById(selectId),input=otherInputFor(selectId);if(!select)return'';
 return select.value===OTHER_NICHE_VALUE?String(input?.value||'').trim():String(select.value||'').trim();
}
function renderCompanyNicheSelects(profile={}){
 if(window.MivNiche){window.MivNiche.renderField('cpNiche');window.MivNiche.renderField('cpSubniche');return;}
 const nicheSel=document.getElementById('cpNiche'),subSel=document.getElementById('cpSubniche');
 if(!nicheSel||!subSel)return;
 const currentNiche=profile.niche||nicheSel.value||'',currentSub=profile.subniche||subSel.value||'';
 const groupNames=groups.map(g=>g.name),mappedGroup=niches[currentNiche]?.group||currentNiche;
 fillSelectOptions(nicheSel,groupNames,'Selecione o nicho',mappedGroup,true);
 syncOtherInput('cpNiche',groupNames.includes(mappedGroup)?'':currentNiche);
 const group=groups.find(g=>g.name===nicheSel.value)||groups.find(g=>g.name===niches[currentNiche]?.group);
 const subValues=group?.subs||[];
 fillSelectOptions(subSel,subValues,'Selecione o subnicho',currentSub,true);
 syncOtherInput('cpSubniche',subValues.includes(currentSub)?'':currentSub);
 subSel.disabled=!group&&nicheSel.value!==OTHER_NICHE_VALUE;
}
function renderGenericNicheSelect(selectId,value=''){
 if(window.MivNiche&&['calNiche','regNiche'].includes(selectId)){window.MivNiche.renderField(selectId);return;}
 const values=Object.keys(niches).sort((a,b)=>a.localeCompare(b,'pt-BR'));
 fillSelectOptions(document.getElementById(selectId),values,'Selecione seu nicho ou subnicho',value,true);
 syncOtherInput(selectId,values.includes(value)?'':value);
}
function renderRegisterNicheSelect(){renderGenericNicheSelect('regNiche',selectedWithOther('regNiche'))}
function renderCalendarNicheSelect(value=''){renderGenericNicheSelect('calNiche',value)}
function bindNicheSelectWithOther(selectId,onChange){
 document.getElementById(selectId)?.addEventListener('change',e=>{syncOtherInput(selectId);if(onChange)onChange(e)});
 otherInputFor(selectId)?.addEventListener('input',()=>{if(onChange)onChange({target:document.getElementById(selectId)})});
}
function renderCompanySuggestions(){
 Object.entries(companyFieldSuggestions).forEach(([id,items])=>{
  const box=document.querySelector(`[data-suggest-for="${id}"]`);if(!box)return;
  box.innerHTML=items.map(x=>`<button type="button" data-suggestion-target="${id}" data-suggestion="${x}">${x}</button>`).join('');
 });
}
function appendSuggestionToField(id,value){
 const el=document.getElementById(id);if(!el)return;
 const parts=el.value.split(/[,;\n]/).map(x=>x.trim()).filter(Boolean);
 if(!parts.some(x=>x.toLowerCase()===value.toLowerCase()))parts.push(value);
 el.value=parts.join(', ');
 el.dispatchEvent(new Event('change',{bubbles:true}));
}
const themeCopy={clean:['Tudo para profissionalizar, divulgar, vender e fazer seu negócio crescer.','Estratégias, ferramentas, análises, conteúdos e inteligência reunidos em um só lugar.'],agency:['Estratégia, criatividade e dados para fazer marcas e clientes crescerem.','Uma vitrine de diagnóstico, marketing, vendas, ferramentas e conhecimento com atmosfera de agência.'],fitness:['Performance para o seu negócio — da autoridade ao próximo aluno.','Estratégias e ferramentas para posicionamento, conteúdo, captação, retenção e crescimento no universo fitness.'],medical:['Mais autoridade, confiança e uma jornada melhor para o paciente.','Marketing, reputação, experiência, análises e ferramentas organizados para profissionais e negócios da saúde.'],health:['Uma presença mais humana, profissional e fácil de encontrar.','Conteúdo, posicionamento, confiança, agenda e relacionamento para bem-estar e terapias.'],beauty:['Transforme técnica em desejo, confiança e recorrência.','Marca, experiência, conteúdo, agenda e vendas para negócios de beleza e estética.'],food:['Faça sua marca abrir o apetite antes mesmo do primeiro pedido.','Cardápio, campanhas, Google, delivery, ticket e fidelização organizados em uma única vitrine.'],retail:['Mais desejo, movimento, ticket e clientes voltando para comprar.','Vitrine, marca, campanhas, WhatsApp e fidelização para comércio e varejo.'],legal:['Autoridade, clareza e confiança para uma marca profissional.','Posicionamento, conteúdo, captação e relacionamento com uma estética mais sóbria.'],construction:['Mais confiança, prova e oportunidades para quem entrega no mundo real.','Portfólio, presença local, proposta, atendimento e marketing para construção e serviços técnicos.'],auto:['Potência para sua marca, sua oficina e suas vendas.','Reputação, Google, conteúdo, atendimento e campanhas com uma identidade mais automotiva.']};
let nicheHeroRows=[];
function assetSlug(value){return String(value||'visao-geral').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'visao-geral'}
function cssUrl(value){return String(value||'').replace(/\\/g,'/').replace(/'/g,'%27').replace(/\)/g,'%29')}
function localNicheHeroPaths(niche){const index=window.MIV_ASSET_INDEX?.niches||{},file=index[assetSlug(niche)]||index[assetSlug(niches[niche]?.group)]||'assets/nichos/servicos-profissionais.jpg';return [file]}
function findNicheHero(niche){
 const group=niches[niche]?.group||'',theme=niches[niche]?.theme||state.profile.theme||'clean';
 return nicheHeroRows.find(x=>x.active!==false&&x.niche_name===niche)
  ||nicheHeroRows.find(x=>x.active!==false&&group&&x.niche_name===group)
  ||nicheHeroRows.find(x=>x.active!==false&&theme&&x.theme===theme)
  ||null;
}
function setHeroBackground(url){
 document.body.style.setProperty('--hero-image',url?`url('${cssUrl(url)}'), var(--theme-hero-image)`:'var(--theme-hero-image)');
}
function setCentralHeroBackground(url){
 const centralHero=document.querySelector('.centralHero');if(!centralHero)return;
 centralHero.style.backgroundImage=url?`linear-gradient(90deg,rgba(8,20,17,.78),rgba(8,20,17,.30)),url('${cssUrl(url)}')`:'';
 centralHero.classList.toggle('hasNicheImage',!!url);
}
function applyLocalHeroIfExists(niche){
 if(!niche||niche==='Visão geral para negócios')return;
 const url=localNicheHeroPaths(niche)[0];setHeroBackground(url);if(state.route==='central')setCentralHeroBackground(url);
}
function activeHeroContent(niche){
 const c=themeCopy[state.profile.theme]||themeCopy.clean,custom=findNicheHero(niche);
 return {title:'Ajude sua empresa a atingir seu maior potencial.',text:'Bem-vindo a um ecossistema brasileiro de evolução de empresas e profissionais. Diagnostique seu negócio, acompanhe oportunidades, aprenda a melhorar seus resultados e conte com ajuda especializada quando precisar.',centralTitle:custom?.central_title||`Sua Central · ${niche}`,centralText:custom?.central_text||'Tudo que você favoritou, usou, comprou ou analisou fica organizado aqui.',image:custom?.image_url||''};
}
const imgs={marketing:'https://picsum.photos/seed/digitalmarketing/700/430',brand:'https://picsum.photos/seed/branddesign/700/430',sales:'https://picsum.photos/seed/businessmeeting/700/430',content:'https://picsum.photos/seed/contentcreator/700/430',google:'https://picsum.photos/seed/localbusiness/700/430',store:'https://picsum.photos/seed/retailstore/700/430',clinic:'https://picsum.photos/seed/doctorclinic/700/430',food:'https://picsum.photos/seed/foodbusiness/700/430',planning:'https://picsum.photos/seed/businessplanning/700/430',analytics:'https://picsum.photos/seed/analyticsdashboard/700/430',learning:'https://picsum.photos/seed/onlinelearning/700/430',team:'https://picsum.photos/seed/teamworkoffice/700/430'};
const cardImageMap={
 calendario:'assets/cards/calendario.jpg',canais:'assets/cards/canais.jpg',local:'assets/cards/local.jpg','equipe-marketing':'assets/cards/equipe-marketing.jpg','clientes-marketing':'assets/cards/clientes-marketing.jpg',parcerias:'assets/cards/clientes-marketing.jpg','identidade-marketing':'assets/cards/identidade.jpg',brindes:'assets/cards/brindes.jpg',
 'branding-fisico':'assets/cards/branding-fisico.jpg','branding-digital':'assets/cards/branding-digital.jpg',identidade:'assets/cards/identidade.jpg',diferenciacao:'assets/cards/diferenciacao.jpg',ticket:'assets/cards/ticket.jpg','vendas-tecnicas':'assets/cards/funil-vendas.jpg',followup:'assets/cards/followup.jpg',fidelizacao:'assets/cards/fidelizacao.jpg',whatsapp:'assets/cards/whatsapp.jpg',oferta:'assets/cards/oferta.jpg',
 'tool-calendario':'assets/cards/tool-calendario.jpg','markia-app':'assets/cards/markia-app.jpg',agendamentos:'assets/cards/agendamentos.jpg',financeiro:'assets/cards/financeiro.jpg',orcamentos:'assets/cards/orcamentos.jpg',
 'livro-admin-sabedoria':'assets/cards/livros.jpg','livro-branding-marketing':'assets/cards/livros.jpg','livro-digital-influencer':'assets/cards/livros.jpg','livro-youtuber':'assets/cards/livros.jpg','video-marketing-base':'assets/cards/videos.jpg','video-branding-base':'assets/cards/videos.jpg','video-vendas-base':'assets/cards/videos.jpg','video-conteudo-base':'assets/cards/video-conteudo-base.jpg',
 'consult-markia':'assets/cards/consult-markia.jpg','mentoria-area':'assets/cards/mentoria-area.jpg','consult-setor':'assets/cards/consult-setor.jpg','consult-completa':'assets/cards/consult-completa.jpg','consult-acomp':'assets/cards/consult-acomp.jpg',
 'svc-logo':'assets/cards/svc-logo.jpg','svc-vetor':'assets/cards/svc-vetor.jpg','svc-manual':'assets/cards/svc-manual.jpg','svc-site':'assets/cards/svc-site.jpg','svc-loja':'assets/cards/svc-loja.jpg','svc-lp':'assets/cards/svc-lp.jpg','svc-market':'assets/cards/svc-market.jpg','svc-market40':'assets/cards/svc-market40.jpg','svc-google':'assets/cards/svc-google.jpg','svc-instagram':'assets/cards/svc-instagram.jpg','svc-15artes':'assets/cards/svc-instagram.jpg','svc-facebook':'assets/cards/svc-facebook.jpg','svc-whatsapp':'assets/cards/whatsapp.jpg','svc-link':'assets/cards/svc-lp.jpg','svc-linkedin':'assets/cards/svc-instagram.jpg','svc-midiakit':'assets/cards/svc-midiakit.jpg','svc-impressos':'assets/cards/svc-impressos.jpg','svc-arte':'assets/cards/svc-arte.jpg','svc-video':'assets/cards/videos.jpg','svc-institucional':'assets/cards/videos.jpg'
};
const analysisImageMap={empresa:'assets/cards/analise-empresa.jpg',marca:'assets/cards/analise-marca.jpg',mercado:'assets/cards/analise-mercado.jpg',oferta:'assets/cards/analise-oferta.jpg',presenca:'assets/cards/analise-presenca.jpg',marketing:'assets/cards/analise-marketing.jpg',vendas:'assets/cards/analise-vendas.jpg',clientes:'assets/cards/analise-clientes.jpg',gestao:'assets/cards/analise-gestao.jpg'};
const items=[
 {id:'calendario',cat:'Marketing',format:'Estratégia + Ferramenta',access:'Grátis',icon:'◫',tag:'PLANEJAMENTO + CAMPANHAS',title:'Calendário inteligente de marketing',desc:'Calendário completo para você planejar suas postagens e campanhas. Veja as datas do mês atual, datas brasileiras, do seu nicho, cidade e empresa. As datas são grátis; ideias de criativos e campanhas são liberadas nos planos pagos.',img:imgs.planning,special:'calendar'},
 {id:'canais',cat:'Marketing',format:'Estratégia + Checklist',access:'Grátis',icon:'✦',tag:'CANAIS',title:'Estratégias para profissionalizar cada canal',desc:'Veja como sua empresa deve se posicionar e se apresentar em cada canal de comunicação, o que já está adequado e o que precisa melhorar: Instagram, WhatsApp Business, Perfil da Empresa no Google, site, landing page, Facebook, TikTok, comunicação física, parcerias, indicações e relacionamento.',img:imgs.marketing,special:'channels'},
 {id:'local',cat:'Marketing',format:'Guia',access:'Grátis',icon:'⌖',tag:'LOCAL',title:'Estratégias para atrair clientes para seu negócio local',desc:'Descubra estratégias para aumentar sua presença local e atrair mais clientes usando fachada, entorno, Perfil da Empresa no Google, avaliações, mapas, eventos, vizinhança, parcerias locais e ações para gerar mais procura e movimento.',img:imgs.google,special:'marketing-checklist'},
 {id:'equipe-marketing',cat:'Marketing',format:'Estratégia',access:'Pago',price:'R$ 29,90',icon:'◎',tag:'EQUIPE',title:'Como sua equipe pode ajudar a empresa a crescer',desc:'Veja como sua equipe pode contribuir para fortalecer a marca e atrair clientes por meio de atendimento, indicações, bastidores, participação em conteúdos, campanhas internas, metas e colaboradores como representantes da marca.',img:imgs.team,special:'marketing-checklist'},
 {id:'clientes-marketing',cat:'Marketing',format:'Estratégia',access:'Grátis',icon:'↺',tag:'CLIENTES',title:'Estratégias para atrair e fidelizar clientes',desc:'Fortaleça o relacionamento com seus clientes e crie novas oportunidades por meio de pós-venda, remarketing, reativação, recompra, indicações, comunidade e campanhas para cada estágio do cliente.',img:imgs.analytics,special:'marketing-checklist'},
 {id:'parcerias',cat:'Marketing',format:'Guia',access:'Grátis',icon:'∞',tag:'PARCERIAS',title:'Estratégias com influenciadores e parcerias',desc:'Descubra oportunidades com influenciadores, parceiros do seu nicho, permutas, indicações, co-marketing, eventos e parcerias locais ou estratégicas. Veja como encontrar parceiros, criar propostas, definir ações e acompanhar os resultados.',img:imgs.team,special:'marketing-checklist'},
 {id:'identidade-marketing',cat:'Marketing',format:'Estratégia',access:'Pago',price:'R$ 29,90',icon:'◇',tag:'IDENTIDADE VISUAL',title:'Identidade visual aplicada ao marketing',desc:'Descubra quais peças seu nicho precisa — placas, sinalização, uniforme, crachá, embalagem, adesivos, materiais e o papel estratégico de cada uma.',img:imgs.brand,special:'marketing-checklist'},
 {id:'brindes',cat:'Marketing',format:'Guia',access:'Grátis',icon:'✧',tag:'RELACIONAMENTO',title:'Estratégias com brindes, bônus e recompensas',desc:'Descubra como usar brindes, bônus, mimos, recompensas e surpresas para encantar clientes, fortalecer o relacionamento, gerar indicações e incentivar novas compras. Saiba o que oferecer, quando e como usar cada estratégia.',img:imgs.store,special:'marketing-checklist'},

 {id:'branding-fisico',cat:'Marca',format:'Estratégia',access:'Grátis',icon:'▰',tag:'BRANDING FÍSICO',title:'Estratégias para fortalecer sua marca no ambiente físico',desc:'Veja como fachada, ambiente, materiais, uniformes, embalagens e experiência do cliente podem transmitir mais profissionalismo, fortalecer sua marca e melhorar a percepção do público por meio dos cinco sentidos.',img:imgs.store,special:'business-checklist'},
 {id:'branding-digital',cat:'Marca',format:'Estratégia',access:'Grátis',icon:'◈',tag:'BRANDING DIGITAL',title:'Como fortalecer sua marca no ambiente digital',desc:'Veja como sua empresa deve se apresentar de forma consistente no site, redes sociais, WhatsApp, Google, anúncios e outros canais digitais, fortalecendo sua identidade, comunicação, profissionalismo e percepção de marca.',img:imgs.brand,special:'business-checklist'},
 {id:'identidade',cat:'Marca',format:'Guia',access:'Pago',price:'R$ 24,90',icon:'◇',tag:'IDENTIDADE',title:'Como construir uma identidade visual profissional',desc:'Descubra o que sua empresa precisa ter para criar uma identidade visual profissional, reconhecível e consistente, com elementos que facilitem a aplicação da marca em diferentes materiais, canais e situações do dia a dia.',img:imgs.brand,special:'business-checklist'},
 {id:'diferenciacao',cat:'Marca',format:'Estratégia',access:'Grátis',icon:'↗',tag:'DIFERENCIAÇÃO',title:'Estratégias para se diferenciar dos concorrentes',desc:'Descubra formas de destacar sua empresa, seus produtos ou serviços e criar diferenciais que o cliente realmente perceba e valorize, sem precisar competir apenas por preço.',img:imgs.analytics,special:'business-checklist'},

 {id:'ticket',cat:'Vendas',format:'Estratégia',access:'Grátis',icon:'＋',tag:'TICKET',title:'Estratégias para aumentar o ticket médio',desc:'Descubra como fazer cada cliente comprar mais ou escolher opções de maior valor usando combos, complementos, upgrades, pacotes e outras estratégias aplicadas ao seu negócio.',img:imgs.sales,special:'business-checklist'},
 {id:'vendas-tecnicas',cat:'Vendas',format:'Estratégia + Checklist',access:'Grátis',icon:'✦',tag:'TÉCNICAS DE VENDA',title:'Estratégias e técnicas para aumentar as vendas',desc:'Descubra técnicas práticas para você e sua equipe venderem mais, usando gatilhos mentais, persuasão, neuromarketing, comunicação verbal e corporal, contato visual, tom de voz, escuta ativa, perguntas estratégicas, os cinco sentidos, percepção de valor, prova social, abordagem, negociação, tratamento de objeções e técnicas de fechamento.',img:imgs.sales,special:'business-checklist'},
 {id:'followup',cat:'Vendas',format:'Guia',access:'Grátis',icon:'↺',tag:'PÓS-VENDA',title:'Estratégias de pós-venda, fidelização, recompra e indicação',desc:'Descubra estratégias para manter o relacionamento após a venda, aumentar a satisfação, incentivar novas compras, gerar indicações e transformar clientes em clientes fiéis.',img:imgs.sales,special:'business-checklist'},
 {id:'fidelizacao',cat:'Vendas',format:'Estratégia',access:'Grátis',icon:'♡',tag:'FIDELIZAÇÃO',title:'Fidelização, recompra e indicação',desc:'Estruture motivos e momentos para o cliente continuar perto.',img:imgs.store,special:'business-checklist'},
 {id:'whatsapp',cat:'Vendas',format:'Ferramenta',access:'Pago',price:'R$ 19,90',icon:'◉',tag:'WHATSAPP',title:'Mensagens de atendimento e vendas para WhatsApp',desc:'Crie mensagens e roteiros personalizados para primeiro contato, atendimento, identificação da necessidade, apresentação de produtos ou serviços, envio de proposta, resposta a objeções, recuperação de contatos, fechamento e pós-venda.',img:imgs.sales,special:'business-checklist'},
 {id:'oferta',cat:'Vendas',format:'Ferramenta',access:'Pago',price:'R$ 24,90',icon:'◆',tag:'OFERTA',title:'Como criar ofertas que aumentam as chances de venda',desc:'Transforme seus produtos ou serviços em ofertas mais atrativas, combinando benefícios, percepção de valor, diferenciais, bônus, prova social, garantias, condições, urgência, escassez e uma chamada clara para a compra.',img:imgs.planning,special:'business-checklist'},

 {id:'monthly-strategy-plan',cat:'Planejamento',format:'Relatório estratégico',access:'Premium',price:'R$ 99,00',icon:'◫',tag:'DOSSIÊ PREMIUM',title:'Plano Estratégico do Mês',desc:'Campanhas, datas, estratégias, tendências e vendas em um plano de ação para o mês escolhido. Incluso no Premium ou por compra avulsa.',img:'assets/sections/como-miv-ajuda.png',special:'monthly-plan'},
 {id:'tool-calendario',cat:'Ferramentas',format:'Ferramenta',access:'Grátis',icon:'◫',tag:'CALENDÁRIO',title:'Calendário inteligente de marketing',desc:'O mesmo calendário estratégico: datas grátis e ideias personalizadas de criativos nos planos pagos.',img:imgs.planning,special:'calendar'},
 {id:'markia-app',cat:'Ferramentas',format:'Sistema',access:'Pro',icon:'◈',tag:'EM BREVE',title:'MARK.IA',desc:'Consultor inteligente independente para usar como aplicativo, com contexto do seu negócio. Em fase final de desenvolvimento.',img:imgs.analytics,special:'notify'},
 {id:'agendamentos',cat:'Ferramentas',format:'Sistema',access:'Pro',icon:'◷',tag:'EM BREVE',title:'Sistema de Agendamentos',desc:'Agenda, horários, clientes e organização de atendimentos. Em fase final de desenvolvimento.',img:imgs.clinic,special:'notify'},
 {id:'financeiro',cat:'Ferramentas',format:'Sistema',access:'Pro',icon:'$',tag:'EM BREVE',title:'Sistema de Contas e Financeiro',desc:'Entradas, saídas, contas e visão financeira do negócio. Em fase final de desenvolvimento.',img:imgs.analytics,special:'notify'},
 {id:'orcamentos',cat:'Ferramentas',format:'Sistema',access:'Pro',icon:'▤',tag:'EM BREVE',title:'Sistema de Orçamentos',desc:'Crie, envie, acompanhe e organize propostas e orçamentos. Em fase final de desenvolvimento.',img:imgs.planning,special:'notify'},

 {id:'livro-admin-sabedoria',cat:'Aprender',format:'Livro',access:'Pago',price:'R$ 39,90',icon:'▣',tag:'GESTÃO',title:'Como Administrar sua Empresa com Sabedoria',desc:'Lições de sabedoria empresarial para tomar decisões mais assertivas no seu negócio.',img:'https://s3.amazonaws.com/media.clubedeautores.com.br/cover_images/940222/big_cover_front.png',learningArea:'Gestão',learningLevel:'Intermediário',learningExternal:'https://clubedeautores.com.br/livro/como-administrar-sua-empresa-com-sabedoria',learningBody:'Um livro para organizar decisões, prioridades, rotina e visão empresarial com mais clareza, conectando gestão prática com crescimento sustentável.'},
 {id:'livro-branding-marketing',cat:'Aprender',format:'Livro',access:'Pago',price:'R$ 39,90',icon:'▣',tag:'MARKETING',title:'Consultoria Completa em Marketing Digital e Físico',desc:'Consultor Matheus Nascimento - MivCast.',img:'https://s3.amazonaws.com/media.clubedeautores.com.br/cover_images/680181/big_cover_front.png',learningArea:'Marketing',learningLevel:'Intermediário',learningExternal:'https://clubedeautores.com.br/livro/consultoria-completa-em-marketing-digital-e-fisico',learningBody:'Um material para conectar marketing digital, presença física, posicionamento, canais, oferta e vendas em uma visão mais completa da empresa.'},
 {id:'livro-digital-influencer',cat:'Aprender',format:'Livro',access:'Pago',price:'R$ 39,90',icon:'▣',tag:'INFLUÊNCIA',title:'Como se tornar um Influenciador Digital',desc:'Aprenda a se posicionar e viver do digital, com estratégia.',img:'https://s3.amazonaws.com/media.clubedeautores.com.br/cover_images/935515/big_cover_front.png',learningArea:'Marketing',learningLevel:'Intermediário',learningExternal:'https://clubedeautores.com.br/livro/como-se-tornar-um-influenciador-digital-mentor-matheus-nascimento',learningBody:'Use este material para estruturar presença humana, posicionamento, conteúdo, autoridade, comunidade, parcerias e caminhos de monetização.'},
 {id:'livro-youtuber',cat:'Aprender',format:'Livro',access:'Pago',price:'R$ 39,90',icon:'▣',tag:'YOUTUBE',title:'Torne-se um(a) Grande YouTuber',desc:'Guia prático para crescer, ganhar inscritos e monetizar seu canal com estratégia.',img:'https://s3.amazonaws.com/media.clubedeautores.com.br/cover_images/937649/big_cover_front.png',learningArea:'Conteúdo',learningLevel:'Intermediário',learningExternal:'https://clubedeautores.com.br/livro/torne-se-um-a-grande-youtuber',learningBody:'Use este material para transformar ideias em quadros, roteiros, vídeos, frequência, narrativa, indicadores e evolução do canal.'},
 {id:'video-marketing-base',cat:'Aprender',format:'Vídeo',access:'Grátis',icon:'▶',tag:'MARKETING',title:'Videoaulas MivCast sobre marketing aplicado',desc:'Acesse aulas selecionadas e use o MARK para transformar o aprendizado em ações do seu nicho.',img:imgs.learning,learningArea:'Marketing',learningLevel:'Todos',learningExternal:'https://www.youtube.com/watch?v=YWDkCOBjRkg&list=PLn4u1X2xJfP2L3HFIH89K9cfux0ibqyyp&index=21&pp=iAQBsAgC',learningBody:'Assista e depois peça ao MARK para adaptar os pontos principais ao seu nicho, cidade, oferta e estágio atual.'},
 {id:'video-branding-base',cat:'Aprender',format:'Vídeo',access:'Grátis',icon:'▶',tag:'BRANDING',title:'Videoaulas MivCast sobre branding e identidade',desc:'Conteúdos para entender percepção, posicionamento, identidade e profissionalização da marca.',img:imgs.learning,learningArea:'Marca',learningLevel:'Todos',learningExternal:'https://www.youtube.com/watch?v=m9b7W6nucoQ&list=PLn4u1X2xJfP2L3HFIH89K9cfux0ibqyyp&index=22&pp=iAQBsAgC',learningBody:'Use junto dos cards de Branding, Identidade Visual, Diferenciação, Canais e Oferta.'},
 {id:'video-vendas-base',cat:'Aprender',format:'Vídeo',access:'Grátis',icon:'▶',tag:'VENDAS',title:'Videoaulas MivCast sobre vendas e oferta',desc:'Aulas para melhorar proposta, atendimento, follow-up, oferta, ticket médio e recompra.',img:imgs.learning,learningArea:'Vendas',learningLevel:'Todos',learningExternal:'https://www.youtube.com/watch?v=nT7OGrZiBC8&list=PLn4u1X2xJfP1RGFYeW8W4mgD2168kXqc_&index=36&pp=iAQBsAgC',learningBody:'Use junto dos cards de Ticket, Técnicas de Venda, Pós-venda, Oferta e WhatsApp para transformar conteúdo em execução.'},
 {id:'video-conteudo-base',cat:'Aprender',format:'Vídeo',access:'Grátis',icon:'▶',tag:'CONTEÚDO',title:'Videoaulas MivCast sobre conteúdo e canais',desc:'Conteúdo para organizar Instagram, vídeos, calendário, campanhas e canais de comunicação.',img:imgs.learning,learningArea:'Conteúdo',learningLevel:'Todos',learningExternal:'https://www.youtube.com/@mivcast',learningBody:'O MARK pode adaptar qualquer aprendizado para o seu nicho, cidade, oferta e estágio atual.'},

 {id:'consult-markia',cat:'Consultoria',format:'Consultoria automática',access:'Pago',price:'R$ 49/mês',icon:'◈',tag:'MARK.IA',title:'MARK.IA Consultor Automático',desc:'Orientação contínua com IA contextual para ajudar a pensar, decidir e organizar os próximos passos do negócio.',img:imgs.analytics,special:'consult-sale'},
 {id:'mentoria-area',cat:'Consultoria',format:'Mentoria',access:'Pago',price:'R$ 299',icon:'◎',tag:'MENTORIA',title:'Mentoria de uma área específica',desc:'Uma orientação focada em um tema ou dificuldade específica do seu negócio.',img:imgs.team,special:'consult-sale'},
 {id:'consult-setor',cat:'Consultoria',format:'Consultoria',access:'Pago',price:'R$ 499',icon:'◇',tag:'CONSULTORIA',title:'Consultoria empresarial individual por setor',desc:'Análise e direcionamento aprofundado para uma área específica da empresa.',img:imgs.sales,special:'consult-sale'},
 {id:'consult-completa',cat:'Consultoria',format:'Consultoria completa',access:'Pago',price:'R$ 2.950',icon:'◆',tag:'COMPLETA',title:'Consultoria empresarial completa',desc:'Visão ampla da empresa, diagnóstico, prioridades e plano estratégico integrado.',img:imgs.planning,special:'consult-sale'},
 {id:'consult-acomp',cat:'Consultoria',format:'Acompanhamento',access:'Pago',price:'R$ 2.950 + R$ 1.000/mês',icon:'↗',tag:'ACOMPANHAMENTO',title:'Consultoria completa + acompanhamento mensal',desc:'Consultoria completa inicial e acompanhamento contínuo para revisar execução, decisões e evolução.',img:imgs.team,special:'consult-sale'},

 {id:'svc-logo',cat:'MivCast',format:'Criação',access:'Pago',price:'R$ 200 a R$ 300',icon:'◇',tag:'MARCA',title:'Criação de Logo',desc:'Criação profissional de logo para sua marca, com arquivos preparados para uso digital, gráfico e físico: PDF, JPG, PNG com fundo transparente, CDR e Photoshop quando aplicável.',img:imgs.brand,special:'service-sale'},
 {id:'svc-vetor',cat:'MivCast',format:'Criação',access:'Pago',price:'R$ 100',icon:'◇',tag:'MARCA',title:'Vetorização de Logo',desc:'Reconstrução vetorial da sua logo para uso profissional em impressão, fachada, uniforme, materiais digitais e aplicações maiores, com entrega organizada em formatos úteis para gráfica e comunicação.',img:imgs.brand,special:'service-sale'},
 {id:'svc-manual',cat:'MivCast',format:'Branding',access:'Pago',price:'R$ 500',icon:'▣',tag:'MARCA',title:'Manual da Marca',desc:'Organização das principais regras para uso consistente da identidade.',img:imgs.brand,special:'service-sale'},
 {id:'svc-site',cat:'MivCast',format:'Web',access:'Pago',price:'R$ 4.000',icon:'◫',tag:'WEB',title:'Site profissional',desc:'Desenvolvimento de site profissional para apresentar sua empresa com autoridade: história, áreas de atuação, serviços, projetos, depoimentos, contatos, canais e estrutura pensada para gerar confiança e oportunidades.',img:imgs.marketing,special:'service-sale'},
 {id:'svc-loja',cat:'MivCast',format:'Web',access:'Pago',price:'R$ 3.000',icon:'▰',tag:'WEB',title:'Loja Virtual',desc:'Estrutura de e-commerce para apresentar e vender produtos online.',img:imgs.store,special:'service-sale'},
 {id:'svc-lp',cat:'MivCast',format:'Web',access:'Pago',price:'R$ 1.000 a R$ 2.000',icon:'▤',tag:'WEB',title:'Landing Page',desc:'Página focada em campanha, captação ou conversão.',img:imgs.marketing,special:'service-sale'},
 {id:'svc-market',cat:'MivCast',format:'Configuração',access:'Pago',price:'R$ 500',icon:'▦',tag:'MARKETPLACE',title:'Configuração de Marketplace',desc:'Configuração inicial do seu canal de marketplace.',img:imgs.store,special:'service-sale'},
 {id:'svc-market40',cat:'MivCast',format:'Configuração',access:'Pago',price:'R$ 1.000',icon:'▦',tag:'MARKETPLACE',title:'Marketplace + inclusão de 40 produtos',desc:'Configuração do marketplace e inclusão de até 40 produtos.',img:imgs.store,special:'service-sale'},
 {id:'svc-google',cat:'MivCast',format:'Presença digital',access:'Pago',price:'R$ 200',icon:'⌖',tag:'GOOGLE',title:'Incluir sua empresa no Google',desc:'Criação e organização da presença da empresa no Google.',img:imgs.google,special:'service-sale'},
 {id:'svc-instagram',cat:'MivCast',format:'Redes',access:'Pago',price:'R$ 200',icon:'◎',tag:'INSTAGRAM',title:'Criar ou aperfeiçoar seu Instagram',desc:'Organização e melhoria profissional do perfil.',img:imgs.content,special:'service-sale'},
 {id:'svc-15artes',cat:'MivCast',format:'Redes',access:'Pago',price:'R$ 375',icon:'▦',tag:'REDES',title:'15 artes profissionais para redes sociais',desc:'Pacote com 15 peças profissionais para alimentar suas redes.',img:imgs.content,special:'service-sale'},
 {id:'svc-facebook',cat:'MivCast',format:'Redes',access:'Pago',price:'R$ 200',icon:'◎',tag:'FACEBOOK',title:'Criar ou aperfeiçoar seu Facebook',desc:'Configuração e aperfeiçoamento profissional da presença no Facebook.',img:imgs.content,special:'service-sale'},
 {id:'svc-whatsapp',cat:'MivCast',format:'Configuração',access:'Pago',price:'R$ 200',icon:'◉',tag:'WHATSAPP',title:'Configurações do WhatsApp Comercial',desc:'Auxílio para estruturar e configurar melhor o WhatsApp da empresa.',img:imgs.sales,special:'service-sale'},
 {id:'svc-link',cat:'MivCast',format:'Web',access:'Pago',price:'R$ 150',icon:'↗',tag:'LINK',title:'Página de Link Único',desc:'Página simples para concentrar seus principais links e contatos.',img:imgs.marketing,special:'service-sale'},
 {id:'svc-linkedin',cat:'MivCast',format:'Redes',access:'Pago',price:'R$ 200',icon:'◎',tag:'LINKEDIN',title:'LinkedIn',desc:'Criação ou aperfeiçoamento profissional da presença no LinkedIn.',img:imgs.content,special:'service-sale'},
 {id:'svc-midiakit',cat:'MivCast',format:'Apresentação',access:'Pago',price:'R$ 200 a R$ 500',icon:'▤',tag:'APRESENTAÇÃO',title:'Mídia Kit / Portfólio',desc:'Material profissional para apresentar empresa, profissional, serviços ou oportunidades.',img:imgs.brand,special:'service-sale'},
 {id:'svc-impressos',cat:'MivCast',format:'Design',access:'Pago',price:'Sob orçamento',icon:'▣',tag:'MATERIAIS',title:'Materiais gráficos e documentos',desc:'Folhetos, flyers, papel timbrado, cartões, catálogos, recibos, atestados, cartão virtual, formulários, planilhas e outros — valor conforme tempo e dificuldade.',img:imgs.content,special:'service-sale'},
 {id:'svc-arte',cat:'MivCast',format:'Redes',access:'Pago',price:'R$ 25 a R$ 50',icon:'▦',tag:'REDES',title:'Arte para redes sociais',desc:'Criação avulsa de arte profissional para redes sociais.',img:imgs.content,special:'service-sale'},
 {id:'svc-video',cat:'MivCast',format:'Vídeo',access:'Pago',price:'R$ 50 a R$ 100',icon:'▶',tag:'REDES',title:'Vídeo simples',desc:'Edição ou criação de vídeo simples para comunicação digital.',img:imgs.content,special:'service-sale'},
 {id:'svc-institucional',cat:'MivCast',format:'Vídeo',access:'Pago',price:'R$ 100 a R$ 300',icon:'▶',tag:'REDES',title:'Vídeo institucional',desc:'Vídeo mais elaborado para apresentar empresa, serviço, produto ou campanha.',img:imgs.content,special:'service-sale'}
];
const analyses=[
 ['empresa','⌂','Como estruturar melhor o seu negócio','Veja o que seu negócio já tem, o que ainda falta e o que pode ser melhorado para construir uma estrutura mais completa, profissional e preparada para crescer.',['Estrutura Ideal do Negócio','Equipe & Organização Ideal','Processos & Produtividade','Tecnologia, IA & Automação','Modelo de Gestão','Capacidade & Gargalos']],
 ['marca','◇','Como deixar sua marca mais forte e confiável','Avalie se sua marca transmite profissionalismo, confiança, clareza e diferenciação nos pontos que o cliente vê antes de escolher você.',['Identidade & Apresentação da Marca','Posicionamento & Diferenciação','Autoridade, Confiança & Reputação']],
 ['mercado','⌖','Como entender melhor seu mercado e seus concorrentes','Veja se existe oportunidade real, quem você deve priorizar como cliente e como sua empresa pode se posicionar melhor diante das alternativas do mercado.',['Mercado, Oportunidades & Validação','Público & Comportamento','Concorrência & Benchmarking']],
 ['oferta','◌','Como melhorar seus produtos, serviços e ofertas','Organize o que você vende, como apresenta valor, quais opções fazem sentido e como transformar sua oferta em uma escolha mais clara e atraente.',['O que Posso Vender?','Portfólio Estratégico & Performance','Validação Individual de Produto/Serviço','Preço, Valor & Oferta']],
 ['presenca','▰','Como melhorar sua presença física e digital','Avalie onde sua empresa precisa aparecer, como cada canal deve funcionar e se o cliente encontra caminhos fáceis para confiar, falar e comprar.',['Presença Física Ideal','Presença Digital Ideal','Integração Físico + Digital / Omnichannel']],
 ['marketing','✦','Como atrair mais clientes com mais estratégia','Veja como divulgar melhor, criar conteúdo, organizar campanhas e transformar marketing em um sistema de procura, relacionamento e vendas.',['Estratégia de Divulgação','Conteúdo & Comunicação','Orgânico & Descoberta','Tráfego Pago','Campanhas & Criativos','Mensuração & Otimização']],
 ['vendas','$','Como vender mais com processo e atendimento melhor','Avalie se sua empresa conduz oportunidades com clareza, responde objeções, organiza contatos e transforma interesse em venda sem depender de improviso.',['Funil & Processo Comercial','Atendimento, Argumentação & Conversão','CRM & Gestão Comercial','Equipe & Performance Comercial']],
 ['clientes','♥','Como melhorar a experiência e fazer clientes voltarem','Veja como acolher, atender, acompanhar, fidelizar e transformar clientes satisfeitos em recompra, indicação e prova de confiança.',['Jornada do Cliente','Experiência & Branding na Prática','Satisfação & Pós-venda','Fidelização, Retenção & Recompra','Indicação & Advocacia da Marca']],
 ['gestao','↗','Como acompanhar resultados e evoluir com controle','Avalie finanças, metas, equipe, processos, tecnologia e rotina para melhorar continuamente sem perder organização ou direção.',['Gestão Financeira & Rentabilidade','Indicadores, Metas & Planejamento','Gestão de Marketing','Gestão de Redes & Conteúdo','Gestão Comercial','Gestão de Pessoas','Processos & Produtividade','Tecnologia & Automação','Riscos & Capacidade','Plano de Evolução Contínua']]
];
function save(){localStorage.setItem('mivV3Profile',JSON.stringify(state.profile));localStorage.setItem('mivV3Fav',JSON.stringify(state.favorites));localStorage.setItem('mivV3AnalysisFav',JSON.stringify(state.analysisFav));localStorage.setItem('mivV3History',JSON.stringify(state.history));localStorage.setItem('mivV3Reports',JSON.stringify(state.reports))}
function getItem(id){return items.find(x=>x.id===id)||marketTrendItems.find(x=>x.id===id)||competitorInsightItems.find(x=>x.id===id)||window.MivDiagnosis?.item(id)}
const subPalettes={
 'Profissionais da Saúde':['#1976d2','#0d8bd7','#3273c8','#118ab2','#2f80c9','#1769aa','#4b72c2','#0089a8'],
 'Bem-estar & Terapias':['#2e8e75','#3a9b82','#27866e','#45a58d','#4a927d','#338a72','#56a48e'],
 'Fitness & Esporte':['#83e124','#69cc28','#52b92f','#91d83c','#3fae36','#75c91f'],
 'Marketing & Criativos':['#62e7a7','#42d99a','#70d8b0','#33c98c','#58cfa0','#2fb47f','#76e2b4'],
 'Comércio & Varejo':['#6953b8','#765fc2','#5c55b5','#8063c7','#6546a9','#8b6bc8','#57449e','#755bb4'],
 'Alimentação':['#d56824','#e07825','#c95b20','#e28a2d','#c96b2c','#db7621','#bd5520','#e09036'],
 'Beleza & Estética':['#bd527b','#c76088','#b94c78','#d06f96','#ad4771','#c95683','#d4779b'],
 'Serviços Profissionais':['#167a5a','#237f68','#356f78','#2d7a62','#496f78','#2f806d','#3a7566'],
 'Jurídico':['#735b31','#80663a','#665439','#8a6c3d','#755b35'],
 'Construção & Casa':['#e1761f','#cf6b1c','#e4862c','#c86d28','#e07a22','#bd651e','#dc8a39','#c8762c'],
 'Automotivo':['#e73d37','#d83232','#f04b43','#c93434','#df453f','#ed5a51','#cf3937'],
 'Educação':['#1976d2','#3284d5','#176cbf','#4792d8','#2878c8','#5a9cdd','#246fb8'],
 'Imobiliário':['#735b31','#81683d','#66563b','#8c7245'],
 'Tecnologia':['#62e7a7','#43dca0','#70d9b2','#37c98e','#54cfa0','#2db981']};
function applySubTone(niche){
  const meta=niches[niche],g=groups.find(x=>x.name===meta?.group);
  ['--accent','--accent2','--accent-soft','--bg','--surface','--surface2','--line','--menu'].forEach(v=>document.body.style.removeProperty(v));
  if(!g||niche===g.name)return;
  const idx=Math.max(0,g.subs.indexOf(niche)),pal=subPalettes[g.name]||[];
  if(!pal.length)return;
  const c=pal[idx%pal.length],c2=pal[(idx+1)%pal.length]||c;
  const darkThemes=['agency','fitness','auto'];
  const isDark=darkThemes.includes(state.profile.theme||meta?.theme);
  document.body.style.setProperty('--accent',c);
  document.body.style.setProperty('--accent2',c2);
  if(isDark){
    document.body.style.setProperty('--bg',`color-mix(in srgb, ${c} 8%, #070c0a)`);
    document.body.style.setProperty('--surface',`color-mix(in srgb, ${c} 7%, #101714)`);
    document.body.style.setProperty('--surface2',`color-mix(in srgb, ${c} 13%, #14201b)`);
    document.body.style.setProperty('--line',`color-mix(in srgb, ${c} 23%, #27342f)`);
    document.body.style.setProperty('--menu',`color-mix(in srgb, ${c} 6%, #080d0bf2)`);
    document.body.style.setProperty('--accent-soft',`color-mix(in srgb, ${c} 17%, #101714)`);
  }else{
    document.body.style.setProperty('--bg',`color-mix(in srgb, ${c} 5%, #ffffff)`);
    document.body.style.setProperty('--surface',`color-mix(in srgb, ${c} 1.5%, #ffffff)`);
    document.body.style.setProperty('--surface2',`color-mix(in srgb, ${c} 10%, #ffffff)`);
    document.body.style.setProperty('--line',`color-mix(in srgb, ${c} 20%, #e8edf0)`);
    document.body.style.setProperty('--menu',`color-mix(in srgb, ${c} 2.5%, #fffffff2)`);
    document.body.style.setProperty('--accent-soft',`color-mix(in srgb, ${c} 11%, #ffffff)`);
  }
}
function applyTheme(niche,theme,scrollToCards=false){if(state.profile.niche!==niche){competitorInsightItems=[];localStorage.removeItem(MARKET_COMPETITORS_CACHE);window.MivEvolution?.resetMovements()}state.profile.niche=niche;state.profile.theme=theme||niches[niche]?.theme||'clean';document.body.dataset.theme=state.profile.theme;applySubTone(niche);const hero=activeHeroContent(niche);document.getElementById('heroTitle').textContent=hero.title;document.getElementById('heroText').textContent=hero.text;setHeroBackground(hero.image);if(!hero.image)applyLocalHeroIfExists(niche);document.getElementById('currentNiche').innerHTML=`<span>Experiência atual</span><strong>${niche}</strong><small>${(niches[niche]?.group||'Negócios')} · tema ${state.profile.theme}</small>`;save();renderTracks();window.MivEvolution?.render();maybeRenderCentral();updateMark();if(scrollToCards)setTimeout(()=>document.getElementById('analises')?.scrollIntoView({behavior:'smooth',block:'start'}),80);toast('Vitrine adaptada para '+niche)}
function nicheThumb(name){return localNicheHeroPaths(name)[0]}
function renderNiches(){window.MivEvolution?.renderNichePicker()}
function imgFor(item){const img=item.img||'';return img&&!img.includes('picsum.photos')?img:(cardImageMap[item.id]||img)}
function card(item){const saved=state.favorites.includes(item.id);const unlocked=hasItemAccess(item);const lock=item.access==='Grátis'?`<span class="lock-badge free-badge">GRÁTIS</span>`:unlocked?`<span class="lock-badge free-badge">✓ LIBERADO</span>`:`<span class="lock-badge">🔒 ${item.id==='monthly-strategy-plan'?'PREMIUM · ou '+markEsc(item.price):'PRO'} ${item.access==='Pago'&&!window.MivCommerce?.isUnavailable(item.id)?'· ou '+(item.price||'avulso'):''}</span>`;return `<article class="card"><div class="cardImg cardImgFallback"><div class="cardFallbackLabel"><span>${item.icon||'◆'}</span><small>${item.cat||'MIV ECOSYSTEM'}</small></div><img src="${imgFor(item)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">${lock}<button class="heart ${saved?'saved':''}" data-fav="${item.id}">${saved?'♥':'♡'}</button></div><div class="cardBody"><div class="meta"><span>${item.tag}</span><small>${item.format}</small></div><h3>${item.title}</h3><p>${item.desc}</p><button class="open" data-open="${item.id}">Abrir →</button></div></article>`}
const serviceCutouts = {
 'svc-logo':'logo-v2','svc-vetor':'vector-v2','svc-manual':'manual-v2',
 'svc-site':'website','svc-lp':'landing-v2','svc-link':'link-v2',
 'svc-loja':'commerce','svc-market':'market-v2','svc-market40':'market40-v2',
 'svc-google':'local','svc-whatsapp':'messaging','svc-instagram':'social',
 'svc-facebook':'facebook-v2','svc-linkedin':'linkedin-v2','svc-15artes':'artes15-v2',
 'svc-arte':'arte-v2','svc-midiakit':'midiakit-v2','svc-impressos':'impressos-v2',
 'svc-video':'video','svc-institucional':'institucional-v2'
};
function mivcastCard(item){
 const cutout=serviceCutouts[item.id];
 const image=cutout?`assets/services/${cutout}.${cutout.endsWith('-v2')?'webp':'png'}`:imgFor(item);
 return `<article class="card service-compact service-cutout"><div class="cardImg"><button class="heart ${state.favorites.includes(item.id)?'saved':''}" data-fav="${markEsc(item.id)}" aria-label="Salvar ${markEsc(item.title)}">${state.favorites.includes(item.id)?'♥':'♡'}</button><img src="${markEsc(image)}" alt="" loading="lazy"></div><div class="cardBody"><small>${markEsc(item.tag||'MIVCAST')}</small><h3>${markEsc(item.title)}</h3><p>${markEsc(item.desc)}</p><button class="open" data-open="${markEsc(item.id)}">Saiba mais →</button></div></article>`;}
const bases={marketing:['calendario','canais','local','equipe-marketing','clientes-marketing','parcerias','brindes'],brand:['identidade','branding-fisico','branding-digital','diferenciacao'],sales:['ticket','vendas-tecnicas','followup','whatsapp','oferta'],tools:['tool-calendario','markia-app','agendamentos','financeiro','orcamentos'],learn:['livro-admin-sabedoria','livro-branding-marketing','livro-digital-influencer','livro-youtuber','video-marketing-base','video-branding-base','video-vendas-base','video-conteudo-base'],consult:['consult-markia','mentoria-area','consult-setor','consult-completa','consult-acomp'],mivcast:['svc-logo','svc-vetor','svc-manual','svc-site','svc-loja','svc-lp','svc-market','svc-market40','svc-google','svc-instagram','svc-15artes','svc-facebook','svc-whatsapp','svc-link','svc-linkedin','svc-midiakit','svc-impressos','svc-arte','svc-video','svc-institucional']};
function recommended(){
 const t=state.profile.theme;
 const map={
  medical:['local','branding-digital','clientes-marketing','whatsapp','video-marketing-base','video-vendas-base'],
  health:['clientes-marketing','branding-digital','parcerias','whatsapp','video-conteudo-base','calendario'],
  fitness:['clientes-marketing','calendario','whatsapp','followup','video-vendas-base','brindes'],
  agency:['canais','calendario','identidade','video-marketing-base','markia-app','diferenciacao'],
  food:['local','calendario','ticket','clientes-marketing','brindes','followup'],
  retail:['calendario','identidade','ticket','whatsapp','branding-fisico','followup'],
  beauty:['clientes-marketing','branding-digital','calendario','whatsapp','followup','local'],
  legal:['branding-digital','clientes-marketing','local','diferenciacao','video-marketing-base','calendario'],
  construction:['local','identidade','whatsapp','branding-fisico','parcerias','calendario'],
  auto:['local','clientes-marketing','whatsapp','followup','brindes','calendario']
 };
 return (map[t]||['calendario','canais','local','ticket','branding-digital','guia-google']).filter(id=>getItem(id));
}
function renderShelf(id,ids){const el=document.getElementById(id);if(!el)return;const arr=[...new Set(ids.map(librarySuccessor))].map(i=>getItem(i)).filter(Boolean);el.innerHTML=arr.map(id==='mivcastTrack'?mivcastCard:card).join('');bindCards()}
function sourceHost(url,label='Fonte'){try{return new URL(url).hostname.replace(/^www\./,'')}catch(e){return label||'Fonte'}}
function sourceSearchUrl(item){return `https://www.google.com/search?q=${encodeURIComponent([item.title,item.source,state.profile.niche].filter(Boolean).join(' '))}`}
function currentPlanKey(){return String(accessState.plan||accessState.subscription?.plan||'free').trim().toLowerCase()}
function hasPremiumAccess(){return currentPlanKey().includes('premium')}
function trendLimit(){return hasPremiumAccess()?30:hasProAccess()?15:5}
function competitorLimit(){return hasPremiumAccess()?10:hasProAccess()?3:1}
function competitorCardLimit(){return 7}
const MARKET_TRENDS_CACHE='mivMarketTrendItems_v2_sourced';
const MARKET_COMPETITORS_CACHE='mivCompetitorInsightItems_v9_layered_checklist';
const MARKET_COMPETITOR_NAMES_CACHE='mivCompetitorNames_v1';
const MARKET_COMPETITOR_LINKS_CACHE='mivCompetitorChannelLinks_v1';
let marketTrendAutoFillLimit=0;
function saveMarketCache(){localStorage.setItem(MARKET_TRENDS_CACHE,JSON.stringify(marketTrendItems));localStorage.setItem(MARKET_COMPETITORS_CACHE,JSON.stringify(competitorInsightItems))}
function competitorLinkStore(){try{return JSON.parse(localStorage.getItem(MARKET_COMPETITOR_LINKS_CACHE)||'{}')||{}}catch(e){return{}}}
function saveCompetitorLinkStore(store){localStorage.setItem(MARKET_COMPETITOR_LINKS_CACHE,JSON.stringify(store||{}))}
function competitorChannelLinks(channel){const key=assetSlug(channel||'canal'),store=competitorLinkStore(),links=Array.isArray(store[key])?store[key]:[''];return links.length?links:['']}
function saveCompetitorChannelLinks(channel,links){const key=assetSlug(channel||'canal'),store=competitorLinkStore();store[key]=(links||['']).slice(0,competitorLimit());saveCompetitorLinkStore(store)}
function competitorLinksForChannel(channel){return competitorChannelLinks(channel).map(x=>String(x||'').trim()).filter(Boolean).slice(0,competitorLimit())}
function isLiveMarketItem(x){return x&&x.source&&x.source!=='MARK Radar'&&x.source!=='Análise orientativa'&&x.source!=='Buscando fontes reais'&&x.special!=='market-loading-placeholder'&&!String(x.title||'').includes('Completando tendências')}
function hydrateMarketCache(){localStorage.removeItem('mivMarketTrendItems');localStorage.removeItem('mivCompetitorInsightItems');try{marketTrendItems=(JSON.parse(localStorage.getItem(MARKET_TRENDS_CACHE)||'[]')||[]).filter(isLiveMarketItem)}catch(e){marketTrendItems=[]}try{competitorInsightItems=(JSON.parse(localStorage.getItem(MARKET_COMPETITORS_CACHE)||'[]')||[]).filter(isLiveMarketItem)}catch(e){competitorInsightItems=[]}if(!marketTrendItems.length)localStorage.removeItem(MARKET_TRENDS_CACHE);if(!competitorInsightItems.length)localStorage.removeItem(MARKET_COMPETITORS_CACHE)}
function marketStars(n){const qty=Math.max(0,Math.min(5,Math.round(Number(n)||0)));return `${'★'.repeat(qty)}${'☆'.repeat(5-qty)}`}
function marketEmptyCard(type,message,detail,buttonLabel,buttonId){
 return `<article class="market-card market-empty"><div class="market-card-top"><span class="market-stars">${type==='trends'?'★★★★★':'★★★☆☆'}</span><span class="meta-pill">${type==='trends'?'FONTES REAIS':'RADAR'}</span></div><div class="market-card-body"><h3>${markEsc(message)}</h3><p>${markEsc(detail)}</p><strong>Como funciona</strong><p>O MARK pesquisa na web, cruza com seu nicho e monta cards com título, resumo, estratégia de uso e link da fonte original.</p></div>${buttonId?`<button class="primary market-empty-action" data-click="${buttonId}">${markEsc(buttonLabel)}</button>`:''}</article>`;
}
function marketLoginCard(type){return `<article class="market-card market-empty market-auth-needed"><div class="market-card-top"><span class="market-stars">★★★★★</span><span class="meta-pill">LOGIN NECESSÁRIO</span></div><div class="market-card-body"><h3>Entre na sua conta para ${type==='trends'?'buscar tendências reais':'acompanhar concorrentes'}.</h3><p>Essa busca usa o perfil da sua empresa, seu nicho e o limite do seu plano. Por isso precisamos identificar sua conta antes de pesquisar.</p><strong>Próximo passo</strong><p>Faça login ou crie uma conta. Assim que entrar, o MARK volta para esta seção e continua a busca.</p></div><button class="primary market-empty-action" data-auth-market="${type}">Entrar na conta</button></article>`}
function marketLoadingCards(count,label){return Array.from({length:Math.min(Math.max(count,3),6)},(_,i)=>`<article class="market-card market-loading"><div class="market-card-top"><span class="market-stars">★★★★★</span><span class="meta-pill">PESQUISANDO</span></div><div class="market-card-body blurred"><h3>${i===0?'Buscando fontes reais...':'Cruzando notícia com seu nicho...'}</h3><p>O MARK está procurando ${label} recentes, verificando fonte e preparando uma estratégia prática para usar no seu conteúdo.</p><strong>Aguarde um instante</strong><p>Quando a resposta chegar, os cards antigos serão substituídos pelos resultados encontrados.</p></div></article>`).join('')}
function normalizeTrend(raw,i,niche=state.profile.niche){const item={id:raw.id||`trend-${assetSlug(niche)}-${i+1}`,cat:'Tendências',format:'Radar de mercado',access:'Grátis',icon:'★',tag:'MERCADO',title:raw.title||`Tendência ${i+1}`,desc:raw.description||raw.desc||'Movimento relevante para acompanhar no seu mercado.',mark_strategy:raw.mark_strategy||raw.strategy||'Use este assunto para gerar conteúdo, melhorar atendimento ou revisar sua oferta.',importance:raw.importance||raw.relevance_score||3,source:raw.source||sourceHost(raw.source_url,'Fonte'),source_url:raw.source_url||raw.url||'',special:'market-trend',img:'assets/cards/analise-mercado.jpg'};if(!item.source_url&&item.source)item.source_url=sourceSearchUrl(item);return item}
function normalizeCompetitor(raw,i){const item={id:raw.id||`competitor-${assetSlug(raw.channel||raw.title||raw.competitor||'mercado')}-${i+1}`,cat:'Concorrentes',format:'Monitoramento',access:'Grátis',icon:'⌕',tag:String(raw.competitor||raw.channel||'CONCORRENTE').toUpperCase().slice(0,22),title:raw.title||raw.channel||`Movimento de ${raw.competitor||'concorrente'}`,desc:raw.description||raw.desc||'Sinal observado para comparar com o seu posicionamento.',mark_strategy:raw.mark_strategy||raw.strategy||'Adapte a ideia ao seu negócio e transforme em uma melhoria própria.',importance:raw.importance||3,source:raw.source||sourceHost(raw.source_url,'Fonte'),source_url:raw.source_url||raw.url||'',special:'competitor-insight',channel:raw.channel||raw.title||'',img:'assets/cards/analise-mercado.jpg'};if(!item.source_url&&item.source)item.source_url=sourceSearchUrl(item);return item}
const COMPETITOR_CHANNELS=['Instagram','Facebook','TikTok','Google Empresas','YouTube','Site ou landing page','Loja virtual ou marketplaces'];
function competitorChannelGeneralDescription(channel,niche=state.profile.niche){
 const n=niche||'seu nicho',map={
  instagram:`Melhores estratégias para ${n} performar bem no Instagram\n• Posicionamento claro na bio — deixar evidente especialidade, promessa, localização e caminho de contato.\n• Perfil com rosto e voz — usar a pessoa, equipe ou marca como protagonista, não apenas artes prontas.\n• Reels educativos — transformar dúvidas reais em vídeos curtos com uma ideia central.\n• Ganchos de identificação — começar por sintomas, desejos, erros, medos ou situações que o público reconhece.\n• Carrosséis salváveis — organizar sinais, passos, mitos e checklists em posts que a pessoa queira guardar.\n• Stories de relacionamento — usar bastidores, enquetes, perguntas e pequenos comentários do dia.\n• Prova social e autoridade — mostrar rotina, credenciais, avaliações, eventos, bastidores e resultados permitidos.\n• CTA simples — pedir para salvar, compartilhar, comentar dúvida ou chamar no WhatsApp sem transformar tudo em propaganda.`,
  facebook:`Melhores estratégias para ${n} performar bem no Facebook\n• Presença local consistente — manter página ativa com avisos, bastidores, utilidade e relacionamento.\n• Conteúdo de comunidade — publicar temas que gerem comentários, marcações, perguntas e compartilhamentos.\n• Reaproveitamento inteligente — adaptar os melhores Reels, posts e provas do Instagram para público local.\n• Autoridade acessível — explicar assuntos complexos com linguagem simples e exemplos do cotidiano.\n• Provas e depoimentos — reforçar confiança com avaliações, histórias e bastidores permitidos.\n• Datas e oportunidades sazonais — usar campanhas, semanas temáticas e acontecimentos locais com contexto.\n• Atendimento pelo inbox — conduzir conversas para mensagem, WhatsApp, agendamento ou orçamento.\n• Frequência simples — aparecer toda semana mesmo quando o Facebook não é o canal principal.`,
  tiktok:`Melhores estratégias para ${n} performar bem no TikTok\n• Ganchos rápidos — abrir com dúvida, mito, erro comum, situação cotidiana ou frase de impacto.\n• Bastidores espontâneos — mostrar processo, rotina, opinião e contexto sem excesso de formalidade.\n• Quadros repetíveis — criar séries curtas que o público reconheça e queira acompanhar.\n• Mitos e verdades — corrigir crenças populares com linguagem simples e exemplos práticos.\n• Respostas a comentários — transformar perguntas reais em novos vídeos de descoberta.\n• Conteúdo de identificação — fazer a pessoa pensar “isso acontece comigo” antes de explicar.\n• Ritmo de teste — repetir o mesmo tema com ganchos diferentes para descobrir o que prende atenção.\n• Reaproveitamento — levar os melhores vídeos para Reels, Shorts, Stories e carrosséis.`,
  'google-empresas':`Melhores estratégias para ${n} performar bem no Google Empresas\n• Perfil completo — manter serviços, descrição, horários, fotos, área de atendimento e links atualizados.\n• Prova social visível — estimular e responder avaliações com cuidado, contexto e linguagem humana.\n• Fotos recentes — mostrar ambiente, equipe, produto, processo ou evidências permitidas para reduzir dúvida.\n• Serviços pesquisáveis — nomear ofertas com termos que o cliente realmente usa no Google.\n• Posts de decisão — publicar novidades, orientações e diferenciais para quem está comparando opções.\n• Respostas humanizadas — responder elogios e críticas sem parecer automático.\n• Caminho de contato — facilitar rota, telefone, WhatsApp, agendamento ou pedido de orçamento.\n• Sinais locais — reforçar bairro, cidade, região atendida e diferenciais próximos do cliente.`,
  youtube:`Melhores estratégias para ${n} performar bem no YouTube\n• Autoridade aprofundada — explicar temas que precisam de mais contexto do que um post curto permite.\n• Títulos pesquisáveis — usar perguntas que o público digitaria no Google ou YouTube.\n• Séries por dor do cliente — organizar vídeos e playlists por dúvidas, sintomas, objetivos ou problemas.\n• Cortes reaproveitáveis — transformar vídeos longos em Shorts, Reels, carrosséis e trechos para Stories.\n• Explicação com exemplos — trocar teoria abstrata por situações reais do cotidiano do público.\n• Conteúdo evergreen — criar vídeos que continuem úteis por meses.\n• Collabs e entrevistas — trazer profissionais complementares para ampliar autoridade e alcance.\n• CTA de relacionamento — convidar para comentário, inscrição, WhatsApp, página de serviço ou material gratuito.`,
  'site-ou-landing-page':`Melhores estratégias para ${n} performar bem no site ou landing page\n• Página por intenção — explicar serviços, diferenciais, provas e próximos passos sem depender só da rede social.\n• Promessa específica — deixar claro para quem é, qual dor resolve e por que escolher sua empresa.\n• Conteúdo pesquisável — criar artigos, FAQs ou páginas que respondam dúvidas do Google.\n• Conversão clara — facilitar WhatsApp, agendamento, compra ou orçamento com botões visíveis.\n• Provas e credenciais — mostrar diferenciais, avaliações, cases, portfólio ou autoridade permitida.\n• Perguntas frequentes — responder objeções antes do contato.\n• Jornada simples — reduzir distrações entre entender a oferta e tomar a próxima ação.\n• Páginas por serviço — evitar uma única página genérica para tudo que a empresa vende.`,
  'loja-virtual-ou-marketplaces':`Melhores estratégias para ${n} performar bem na loja virtual ou marketplaces\n• Oferta fácil de comparar — destacar benefício, prova, prazo, preço e diferencial logo no início.\n• Fotos e descrição fortes — reduzir dúvidas antes da compra com detalhes objetivos e úteis.\n• Título pesquisável — usar termos que o comprador realmente procura.\n• Benefício antes de característica — explicar o ganho prático, não só a especificação.\n• Avaliações como argumento — usar reputação, perguntas respondidas e comentários para gerar confiança.\n• Combos e variações — facilitar escolha e aumentar ticket quando fizer sentido.\n• Respostas rápidas — transformar dúvidas frequentes em melhoria da descrição.\n• Pós-venda visível — reforçar prazo, troca, garantia, suporte e segurança da compra.`
 };
 return map[assetSlug(channel)]||`Melhores estratégias para ${n} performar bem no ${channel}\n• Clareza de posicionamento — mostrar para quem é, qual problema resolve e por que confiar.\n• Conteúdo útil — responder dúvidas reais do público com linguagem simples.\n• Prova e autoridade — reforçar confiança com sinais legítimos de experiência.\n• CTA objetivo — facilitar o próximo passo sem depender de esforço do cliente.`;
}
function competitorChannelGeneralStrategy(channel,niche=state.profile.niche){
 const n=niche||'seu nicho';
 const map={
  instagram:`Como eu aplicaria isso: eu dividiria o Instagram de ${n} em identificação, educação, autoridade e conversa. Usaria Reels com ganchos como “3 sinais de que você precisa rever isso”, carrosséis salváveis com checklists, Stories com bastidores e caixas de perguntas, e CTAs simples para salvar, compartilhar ou chamar no WhatsApp.`,
  facebook:`Como eu aplicaria isso: eu usaria o Facebook de ${n} como canal de presença local e relacionamento. Publicaria avisos úteis, provas, bastidores e conteúdos reaproveitados do Instagram, sempre puxando comentários, mensagens e encaminhamento para atendimento.`,
  tiktok:`Como eu aplicaria isso: eu testaria vídeos de 20 a 40 segundos com ganchos simples, quadros fixos e linguagem direta. Para fazer melhor, transformaria dúvidas reais em séries como “parece normal, mas...”, “mito ou verdade?” e “o erro que muita gente comete”.`,
  'google-empresas':`Como eu aplicaria isso: eu trataria o Google Empresas de ${n} como vitrine de decisão. Atualizaria fotos, serviços e descrição, responderia avaliações com contexto e publicaria novidades curtas que ajudem quem está comparando opções agora.`,
  youtube:`Como eu aplicaria isso: eu escolheria temas que exigem explicação mais completa, gravaria vídeos principais e depois cortaria trechos para Shorts, Reels e carrosséis. O canal ficaria organizado por dúvidas reais, problemas e decisões importantes do cliente.`,
  'site-ou-landing-page':`Como eu aplicaria isso: eu criaria páginas claras para os serviços mais importantes de ${n}, com promessa específica, provas, perguntas frequentes e CTA visível. A função da página seria transformar interesse vindo das redes em confiança e contato.`,
  'loja-virtual-ou-marketplaces':`Como eu aplicaria isso: eu melhoraria apresentação antes de pensar só em preço. Fotos, título, benefícios, descrição, avaliações, perguntas respondidas e informações de entrega precisam reduzir dúvida e aumentar confiança na compra.`
 };
 return map[assetSlug(channel)]||`Como eu aplicaria isso: eu escolheria os temas mais úteis para ${n}, transformaria em conteúdo claro e frequente, e conectaria cada publicação a uma chamada de ação simples.`;
}
function competitorChannelPlaceholder(name,i){return {id:`competitor-channel-${assetSlug(name)}`,cat:'Concorrentes',format:'Canal',access:'Grátis',icon:'⌕',tag:'RADAR',title:name,desc:competitorChannelGeneralDescription(name),mark_strategy:competitorChannelGeneralStrategy(name),importance:i<4?5:4,source:'Estratégias consolidadas do nicho',source_url:'',special:'competitor-placeholder',channel:name,img:'assets/cards/analise-mercado.jpg'}}
function stripRecentCompetitorSection(text=''){return String(text||'').split(/\n\nMovimentos intensificados nos últimos 30 dias:|\n\nMovimentação do mercado .* nos últimos dias:/)[0].trim()}
function cleanRecentCompetitorSection(text=''){
 let raw=String(text||'').trim();
 raw=raw.replace(/^Checklist\s+—[^\n]*\n?/i,'').trim();
 raw=raw.replace(/^Movimentos intensificados nos últimos 30 dias:\s*/i,'').trim();
 raw=raw.replace(/^Movimentação do mercado .* nos últimos dias:\s*/i,'').trim();
 return raw||'• Movimento recente aparente — monitore temas atuais do nicho e transforme os melhores sinais em conteúdo útil.';
}
function mergeCompetitorRecent(base,recent){
 const baseDesc=stripRecentCompetitorSection(base.desc||base.description);
 const recentDesc=cleanRecentCompetitorSection(recent.desc||recent.description);
 const baseStrategy=String(base.mark_strategy||base.strategy||'').trim();
 const recentStrategy=String(recent.mark_strategy||recent.strategy||'').trim();
 return {...base,...recent,id:base.id||recent.id,title:base.title||recent.title,channel:base.channel||recent.channel||recent.title,desc:`${baseDesc}\n\nMovimentação do mercado de ${state.profile.niche||'seu nicho'} nos últimos dias:\n${recentDesc}`,mark_strategy:[baseStrategy,recentStrategy].filter(Boolean).join('\n\n'),source:recent.source||base.source,source_url:recent.source_url||base.source_url,special:'competitor-insight'};
}
function competitorDescriptionHtml(text,item={}){
 const niche=state.profile.niche||'seu nicho',channel=item.channel||item.title||'canal';
 const normalized=String(text||'')
  .replace(/^Checklist\s+—\s+Posicionamento e Marketing de .+$/gmi,`Melhores estratégias para ${niche} performar bem no ${channel}`)
  .replace(/^Checklist\s+—\s+Movimentos recentes de .+$/gmi,`Movimentação do mercado de ${niche} nos últimos dias`)
  .replace(/^Movimentos intensificados nos últimos 30 dias:/gmi,`Movimentação do mercado de ${niche} nos últimos dias:`)
  .replace(/☐\s*/g,'• ');
 return markEsc(normalized).replace(/(^|<br>|\n)([^:\n<]{2,100}:)/g,(m,p,n)=>`${p}<b>${n}</b>`).replace(/\n/g,'<br>')
}
function marketCard(item,index,limit,lockedLabel){
 if(window.MivEvolution&&(item.special==='competitor-placeholder'||item.special==='competitor-insight'))return window.MivEvolution.marketCard(item);
 const saved=state.favorites.includes(item.id),locked=index>=limit,needed=index>=15?'Premium':'PRO',isCompetitor=item.special==='competitor-insight'||item.special==='competitor-placeholder',channelClass=isCompetitor?`competitor-channel-card channel-${assetSlug(item.channel||item.title)}`:'',bodyClass=locked&&isCompetitor?'':locked?'blurred':'',descHtml=isCompetitor?competitorDescriptionHtml(item.desc,item):markEsc(item.desc);
 const channelName=item.channel||item.title;
 const premiumMark=hasPremiumAccess()?`<button class="outline market-card-action compact" data-market-mark="${markEsc(item.title)}">Conversar com MARK</button>`:'';
 const actions=!locked&&isCompetitor?`<div class="market-card-actions"><button class="primary market-card-action compact" data-competitor-channel="${markEsc(channelName)}">${item.special==='competitor-placeholder'?'Buscar movimentos 30 dias':'Atualizar movimentos 30 dias'}</button>${premiumMark}</div>`:'';
 const expand=!locked&&isCompetitor?`<button type="button" class="competitor-read-more" data-competitor-expand>Ver todo o card</button>`:'';
 return `<article class="market-card ${channelClass} ${isCompetitor&&!locked?'competitor-collapsed':''} ${locked?'locked':''} ${locked&&isCompetitor?'locked-channel':''}"><div class="market-card-top"><span class="market-stars" aria-label="${Number(item.importance)||0} de 5">${marketStars(item.importance)}</span><button class="heart ${saved?'saved':''}" ${locked?'data-scroll="planos"':`data-fav="${item.id}"`}>${locked?'🔒':saved?'♥':'♡'}</button></div><div class="market-card-body ${bodyClass}"><span class="meta-pill">${isCompetitor?'MOVIMENTO':item.cat}</span><h3>${markEsc(item.title)}</h3><p>${descHtml}</p><strong>${isCompetitor?'Nossa sugestão para você':'Como fazer igual ou melhor'}</strong><p>${markEsc(item.mark_strategy)}</p></div>${expand}${actions}${item.source_url&&!locked?`<a class="source-link" href="${markEsc(item.source_url)}" target="_blank" rel="noopener">Fonte: ${markEsc(item.source||sourceHost(item.source_url))}</a>`:`<small class="source-link">${markEsc(item.source||'Fonte do radar')}</small>`}${locked?`<div class="market-lock"><b>${lockedLabel||`Libere no ${needed}`}</b><span>Assine para acessar mais cards do seu mercado.</span><button class="primary" data-scroll="planos">Ver planos</button></div>`:''}</article>`;
}
function lockedMarketPlaceholder(i,type='trend'){return {id:`locked-${type}-${i}`,cat:type==='trend'?'Tendências':'Concorrentes',format:'Plano pago',access:'Pago',icon:'🔒',tag:'PLANOS',title:type==='trend'?(i>=15?'Tendência Premium':'Tendência PRO'):'Canal extra',desc:'Existe mais inteligência disponível para acompanhar seu mercado com mais profundidade.',mark_strategy:'Assine um plano pago para liberar mais cards, fontes e ideias de ação para seu negócio.',importance:i>=15?5:4,source:'Planos MIV',source_url:'',special:'market-locked',img:'assets/cards/analise-mercado.jpg'}}
function ensureMarketTrendCapacity(limit){if(!mivUser||!accessState.ready||marketTrendItems.length>=limit||marketTrendAutoFillLimit===limit)return;marketTrendAutoFillLimit=limit;setTimeout(()=>refreshMarketTrends({silent:true,keepExisting:true}),180)}
function renderMarketTrends(){const el=document.getElementById('trendsTrack');if(!el)return;if(!marketTrendItems.length){el.innerHTML=marketEmptyCard('trends','Clique em “Atualizar tendências” para buscar notícias recentes do seu nicho com fontes reais.',`Seu plano atual libera ${trendLimit()} notícia(s) por atualização.`, 'Atualizar tendências','refreshTrends');bindMarketEmptyActions();return}const limit=trendLimit(),real=marketTrendItems.slice(0,limit),locked=hasPremiumAccess()?[]:Array.from({length:Math.max(0,30-real.length)},(_,i)=>lockedMarketPlaceholder(real.length+i,'trend'));el.innerHTML=[...real,...locked].map((x,i)=>marketCard(x,i,limit,i>=15?'Tendências Premium':'Tendências PRO')).join('');bindCards();bindPlanScrolls();ensureMarketTrendCapacity(limit)}
function renderCompetitorInsights(){const el=document.getElementById('competitorTrack');if(!el)return;const items=competitorInsightItems.length?competitorInsightItems.slice(0,7):COMPETITOR_CHANNELS.map(competitorChannelPlaceholder);el.innerHTML=items.map((x,i)=>marketCard(x,i,competitorCardLimit(),'Radar de concorrentes')).join('');bindCards();bindPlanScrolls()}
function bindMarketEmptyActions(){document.querySelectorAll('[data-click]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.click)?.click());document.querySelectorAll('[data-auth-market]').forEach(b=>b.onclick=()=>{if(!pendingAuthAction)pendingAuthAction={type:b.dataset.authMarket==='competitors'?'refreshCompetitors':'refreshTrends',suggest:false};openAuth('login')})}
function bindPlanScrolls(){document.querySelectorAll('[data-scroll="planos"]').forEach(b=>b.onclick=()=>{route('home');setTimeout(()=>document.getElementById('planos')?.scrollIntoView({behavior:'smooth'}),80)})}
function isReasonableCompetitorName(value){const v=String(value||'').trim();return v.length>=3&&v.length<=80&&!/https?:|www\.|\.com|\.com\.br|instagram\.com|facebook\.com|tiktok\.com|youtube\.com|[?!;]/i.test(v)&&!/\b(por que|saiba|entenda|confira|redes sociais|desinformação|ampliam|notícia|noticia|quando|onde|como|ipos?|esbanjam|brazil journal|medicina integrativa)\b/i.test(v)}
function cleanCompetitorList(names){return [...new Set((names||[]).map(x=>String(x).trim()).filter(isReasonableCompetitorName))]}
function competitorNames(){return cleanCompetitorList((document.getElementById('competitorNames')?.value||'').split(/\n|,/))}
function savedCompetitorNames(){try{return cleanCompetitorList(JSON.parse(localStorage.getItem(MARKET_COMPETITOR_NAMES_CACHE)||'[]')||[])}catch(e){return[]}}
function saveCompetitorNames(names=competitorNames()){localStorage.setItem(MARKET_COMPETITOR_NAMES_CACHE,JSON.stringify(cleanCompetitorList(names)));renderCompetitorNameChips()}
function hydrateCompetitorNames(){const el=document.getElementById('competitorNames');if(!el)return;const names=savedCompetitorNames();if(!el.value.trim()&&names.length)el.value=names.join('\n');renderCompetitorNameChips()}
function renderCompetitorNameChips(){const box=document.getElementById('competitorSavedList'),el=document.getElementById('competitorNames');if(!box)return;const names=competitorNames();box.innerHTML=names.length?`<span>Concorrentes no radar:</span>${names.map(n=>`<button type="button" data-remove-competitor="${markEsc(n)}">${markEsc(n)} ×</button>`).join('')}`:'<span>Digite ou peça sugestões para salvar concorrentes no radar.</span>';box.querySelectorAll('[data-remove-competitor]').forEach(b=>b.onclick=()=>{const next=competitorNames().filter(n=>n!==b.dataset.removeCompetitor);if(el)el.value=next.join('\n');saveCompetitorNames(next)})}
function setCompetitorStatus(message=''){const el=document.getElementById('competitorSearchStatus');if(el)el.textContent=message}
async function getAuthToken(){if(!mivSupabase||!mivUser)return'';const {data}=await mivSupabase.auth.getSession();return data?.session?.access_token||''}
async function refreshMarketTrends(options={}){const {silent=false,keepExisting=false}=options||{},btn=document.getElementById('refreshTrends'),track=document.getElementById('trendsTrack');if(!mivUser){pendingAuthAction={type:'refreshTrends'};marketTrendItems=[];localStorage.removeItem(MARKET_TRENDS_CACHE);if(track){track.innerHTML=marketLoginCard('trends');bindMarketEmptyActions()}openAuth('login');toast('Entre na sua conta para buscar tendências reais.');return}if(!accessState.ready)await loadAccessFromSupabase();const limit=trendLimit();if(!silent)marketTrendAutoFillLimit=0;if(btn&&!silent){btn.disabled=true;btn.textContent='Buscando notícias reais...'}if(track&&!silent)track.innerHTML=marketLoadingCards(limit,'notícias e tendências');try{const token=await getAuthToken();const r=await fetch('/api/mark-ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({action:'trends',niche:state.profile.niche,limit})});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||'Não foi possível buscar tendências agora.');const nextItems=(data.trends||[]).map((x,i)=>normalizeTrend(x,i)).filter(isLiveMarketItem).slice(0,limit);if(!nextItems.length)throw new Error('A busca veio sem cards publicáveis. Tente novamente; o MARK vai ampliar a pesquisa por notícias, estudos e movimentos recentes do nicho.');marketTrendItems=nextItems;saveMarketCache();if(track)track.scrollLeft=0;renderMarketTrends();if(!silent)toast(`${marketTrendItems.length} tendência(s) para seu nicho.`)}catch(e){console.warn('[Market trends]',e);if(!keepExisting){marketTrendItems=[];localStorage.removeItem(MARKET_TRENDS_CACHE);if(track){track.innerHTML=marketEmptyCard('trends','Não consegui montar tendências com fonte nesta tentativa.',e.message||'Tente atualizar novamente. A busca usa notícias, estudos e movimentos recentes do seu nicho, ampliando a janela quando necessário.','Tentar novamente','refreshTrends');bindMarketEmptyActions()}else renderMarketTrends()}if(!silent)toast('A busca de tendências não concluiu. Veja o card da seção.')}finally{if(btn&&!silent){btn.disabled=false;btn.textContent='Atualizar tendências'}}}
async function refreshCompetitors(suggest=false,channel='',link=''){
 const researchNiche=state.profile.niche;
 const track=document.getElementById('competitorTrack'),suggestBtn=document.getElementById('suggestCompetitors'),refreshBtn=document.getElementById('refreshCompetitors'),btn=suggest?suggestBtn:refreshBtn;
 if(!mivUser){
  pendingAuthAction={type:'refreshCompetitors',suggest,channel,link};
  competitorInsightItems=[];
  localStorage.removeItem(MARKET_COMPETITORS_CACHE);
  if(track){track.innerHTML=marketLoginCard('competitors');bindMarketEmptyActions()}
  openAuth('login');toast('Entre na sua conta para buscar concorrentes reais.');return
 }
 if(!accessState.ready)await loadAccessFromSupabase();
 if(!hasProAccess()){
  openPlanPaywall('Movimentos recentes da concorrência');
  toast('A pesquisa dos últimos 30 dias está disponível nos planos PRO e Premium.');
  return
 }
 try{
  let names=[],limit=competitorLimit(),links=[];
  if(btn){btn.disabled=true;btn.textContent=suggest?'Abrindo MARK...':channel?`Buscando movimentos em ${channel}...`:'Buscando movimentos...'}
  setCompetitorStatus(suggest?'Clique no MARK e informe o concorrente específico que você quer investigar.':channel?`Aguarde alguns segundos: o MARK está percorrendo fontes públicas da internet, buscando novidades e movimentos recentes em ${channel}.`:'Aguarde alguns segundos: o MARK está percorrendo fontes públicas da internet entre os meios de comunicação mais relevantes e buscando novidades recentes.')
  if(!suggest&&!channel&&track)track.innerHTML=marketLoadingCards(7,'meios de comunicação dos concorrentes');
  if(!suggest&&channel)toast(`Buscando novidades em ${channel}.`);
  const token=await getAuthToken();
  const r=await fetch('/api/mark-ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({action:suggest?'suggest_competitors':'competitors',niche:state.profile.niche,competitors:names,competitor_links:links,limit,channel})});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(data.error||'Não foi possível buscar concorrentes agora.');
  if(state.profile.niche!==researchNiche){setCompetitorStatus('O nicho mudou durante a pesquisa. Atualize o canal para pesquisar o novo nicho.');return}
  if(suggest){
   const suggested=(Array.isArray(data.competitors)?data.competitors:[]).slice(0,limit);
   if(suggested.length){
    const input=document.getElementById('competitorNames');
    if(input)input.value=suggested.join('\n');
    saveCompetitorNames(suggested);
   }
   competitorInsightItems=[];
   localStorage.removeItem(MARKET_COMPETITORS_CACHE);
   renderCompetitorInsights();
   setCompetitorStatus(suggested.length?'Concorrentes sugeridos e salvos. Você pode remover, adicionar ou atualizar todos os canais.':'Não encontrei concorrentes reais e ativos com segurança. Digite nomes conhecidos para analisar.');
   toast(suggested.length?'Concorrentes sugeridos e salvos. Você pode remover, adicionar ou atualizar os canais.':'Não encontrei sugestões seguras; digite nomes para analisar.');
   return
  }
  const nextCards=(data.cards||[]).map((x,i)=>normalizeCompetitor(x,i)).filter(isLiveMarketItem).slice(0,7);
  if(!nextCards.length)throw new Error('A busca veio sem movimentos publicáveis. Tente novamente em alguns instantes.');
  if(channel){
   const target=assetSlug(channel);
   const replacement=nextCards.find(x=>assetSlug(x.channel||x.title)===target);
   const base=competitorInsightItems.length?competitorInsightItems:COMPETITOR_CHANNELS.map(competitorChannelPlaceholder);
   if(replacement)competitorInsightItems=base.map(x=>assetSlug(x.channel||x.title)===target?mergeCompetitorRecent(x,replacement):x);
   else competitorInsightItems=base;
  }else{
   const base=competitorInsightItems.length?competitorInsightItems:COMPETITOR_CHANNELS.map(competitorChannelPlaceholder);
   competitorInsightItems=base.map(x=>{
    const match=nextCards.find(card=>assetSlug(card.channel||card.title)===assetSlug(x.channel||x.title));
    return match?mergeCompetitorRecent(x,match):x;
   });
  }
  if(channel){
   if(!nextCards.some(x=>assetSlug(x.channel||x.title)===assetSlug(channel)))throw new Error('A pesquisa não retornou informações para este canal. Tente novamente.');
   window.MivEvolution?.reveal(channel);
  }else nextCards.forEach(x=>window.MivEvolution?.reveal(x.channel||x.title));
  saveMarketCache();
  renderCompetitorInsights();
  setCompetitorStatus(channel?`${channel} atualizado com novidades e movimentos recentes.`:'Todos os meios foram atualizados com novidades e movimentos recentes.');
  toast(channel?`${channel} atualizado.`:'Novidades e movimentos atualizados.');
 }catch(e){
  console.warn('[Competitors]',e);
  setCompetitorStatus(e.message||'A busca de concorrentes não concluiu.');
  toast(e.message||'A busca de concorrentes não concluiu.');
  if(!competitorInsightItems.length)renderCompetitorInsights()
 }finally{
  if(suggestBtn){suggestBtn.disabled=false;suggestBtn.textContent='Sugerir concorrentes'}
  if(refreshBtn){refreshBtn.disabled=false;refreshBtn.textContent='Pesquisar movimentos dos últimos 30 dias'}
 }
}
function renderTracks(){applyLibraryLabels();renderShelf('marketingTrack',[...libraryVisibleIds('marketing'),...libraryVisibleIds('sales'),...libraryVisibleIds('brand')].filter(id=>id!=='calendario'));renderMarketTrends();renderCompetitorInsights();window.MivHomepage?.render();renderShelf('mivcastTrack',bases.mivcast);renderTools();renderLearn();try{renderMonthlyPlanControls()}catch(e){}}
function renderTools(){let arr=[...new Set(['monthly-strategy-plan',...bases.tools])].map(getItem).filter(Boolean);if(state.toolFilter!=='Todos'){arr=arr.filter(i=>state.toolFilter==='Grátis'?i.access==='Grátis':state.toolFilter==='Pago'?i.access!=='Grátis':i.cat===state.toolFilter)}document.getElementById('toolsTrack').innerHTML=arr.map(card).join('');bindCards()}
function renderLearn(){let arr=bases.learn.map(getItem).filter(Boolean);if(state.learnFilter!=='Todos'){arr=arr.filter(i=>state.learnFilter==='Grátis'?i.access==='Grátis':state.learnFilter==='Pago'?i.access!=='Grátis':i.format===state.learnFilter)}const q=(document.getElementById('learnSearch')?.value||'').trim().toLowerCase(),area=document.getElementById('learnArea')?.value||'Todos',level=document.getElementById('learnLevel')?.value||'Todos';if(q)arr=arr.filter(i=>[i.title,i.desc,i.cat,i.tag,i.format].join(' ').toLowerCase().includes(q));if(area!=='Todos')arr=arr.filter(i=>(i.learningArea||i.cat)===area);if(level!=='Todos')arr=arr.filter(i=>(i.learningLevel||'Todos')===level||!i._learning);document.getElementById('learnTrack').innerHTML=arr.map(card).join('');bindCards()}
function bindCards(){document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openItem(b.dataset.open));document.querySelectorAll('[data-fav]').forEach(b=>b.onclick=e=>{e.stopPropagation();toggleFav(b.dataset.fav)});document.querySelectorAll('[data-competitor-channel]').forEach(b=>b.onclick=e=>{e.stopPropagation();refreshCompetitors(false,b.dataset.competitorChannel)});document.querySelectorAll('[data-market-mark]').forEach(b=>b.onclick=e=>{e.stopPropagation();openMarketMarkSuggestion(b.dataset.marketMark)});document.querySelectorAll('[data-competitor-expand]').forEach(b=>b.onclick=e=>{e.stopPropagation();const card=b.closest('.competitor-channel-card');if(!card)return;card.classList.toggle('expanded');b.textContent=card.classList.contains('expanded')?'Recolher card':'Ver todo o card'})}
async function toggleFav(id){const adding=!state.favorites.includes(id);state.favorites=adding?[...state.favorites,id]:state.favorites.filter(x=>x!==id);save();renderTracks();maybeRenderCentral();if(state.current?.id===id)document.getElementById('favBtn').textContent=adding?'♥ Salvo':'♡ Salvar';toast(adding?'Salvo na Minha Central':'Removido dos favoritos');if(mivUser&&mivSupabase){try{await persistFavorite('item',id,adding)}catch(err){console.error('[MIV favorite]',err);toast('Favorito alterado aqui, mas não sincronizou.')}}}



const businessChecklistDefinitions={
 'branding-fisico':{
  category:'POSICIONAMENTO & MARCA',
  title:'Estratégias para fortalecer sua marca no ambiente físico',
  intro:'A marca também é percebida na fachada, no ambiente, na sinalização, nos uniformes, nas embalagens, nos impressos e na experiência presencial. Este checklist ajuda a transformar pontos físicos em sinais de confiança, coerência e posicionamento.',
  sections:[
   {name:'Ambiente e percepção',items:[
    ['facade','A fachada transmite o nível de profissionalismo desejado','Nome, leitura, conservação, iluminação, materiais e coerência visual influenciam a primeira impressão.'],
    ['environment','O ambiente reforça o posicionamento da marca','Organização, limpeza, conforto, estética e detalhes devem combinar com a proposta da empresa.'],
    ['signage','A sinalização facilita a experiência','Placas, setores, preços, cardápios, etiquetas, crachás e orientações devem ser claros e coerentes com a identidade.'],
    ['sensory','Os sentidos foram considerados na experiência','Som, aroma, iluminação, textura e apresentação podem reforçar a percepção da marca quando aplicáveis.']
   ]},
   {name:'Equipe e materiais',items:[
    ['uniform','Equipe está visualmente alinhada','Uniforme, crachá e apresentação pessoal podem reforçar confiança e reconhecimento.'],
    ['packaging','Embalagens reforçam a marca','Sacolas, caixas, etiquetas e adesivos podem prolongar a experiência.'],
    ['printed','Materiais físicos seguem padrão visual','Cartões, folhetos, cardápios, propostas e impressos devem parecer da mesma empresa.'],
    ['consistency','Físico e digital parecem a mesma marca','O cliente deve reconhecer a empresa em qualquer ponto de contato.']
   ]}
  ]
 },
 'branding-digital':{
  category:'POSICIONAMENTO & MARCA',
  title:'Como fortalecer sua marca no ambiente digital',
  intro:'No digital, cada contato reforça ou enfraquece a percepção da marca. Revise como identidade, linguagem, confiança e experiência aparecem nos canais online.',
  sections:[
   {name:'Consistência digital',items:[
    ['identity','Identidade visual é coerente entre canais','Instagram, site, WhatsApp, Google e materiais digitais devem parecer parte da mesma marca.'],
    ['tone','Tom de voz é consistente','A forma de escrever e responder precisa combinar com o posicionamento.'],
    ['promise','A promessa da marca está clara','O público precisa entender o que a empresa representa e por que escolheria você.'],
    ['proof','Há sinais de confiança visíveis','Avaliações, casos, resultados, equipe e credenciais quando aplicáveis.']
   ]},
   {name:'Experiência',items:[
    ['contact','É fácil falar com a empresa','Links, botões e caminhos de contato devem funcionar.'],
    ['response','O atendimento digital reforça o posicionamento','Tempo, linguagem e condução da conversa fazem parte do branding.'],
    ['visual_quality','Fotos e materiais têm qualidade compatível','A apresentação deve condizer com o ticket e a proposta.'],
    ['updates','Canais parecem atuais','Informações antigas ou perfis abandonados reduzem confiança.']
   ]}
  ]
 },
 'identidade':{
  category:'POSICIONAMENTO & MARCA',
  title:'Como construir uma identidade visual profissional',
  intro:'Uma identidade visual profissional precisa ser reconhecível, coerente e aplicável no dia a dia. Este checklist mostra o que precisa existir para a marca funcionar de verdade.',
  sections:[
   {name:'Base da identidade',items:[
    ['logo','Logo funciona nos principais formatos','Precisa ser legível em tamanhos grandes, pequenos, fundos claros e escuros.'],
    ['palette','Paleta de cores está definida','Defina cores principais, secundárias e usos.'],
    ['typography','Tipografia está definida','Escolha fontes e regras para títulos, textos e materiais.'],
    ['variants','Existem versões necessárias da marca','Horizontal, vertical, reduzida e monocromática quando aplicável.']
   ]},
   {name:'Aplicação',items:[
    ['templates','Existem padrões para peças recorrentes','Redes, propostas, apresentações e materiais precisam de consistência.'],
    ['photos','Estilo de imagens está definido','Fotos, ilustrações e tratamento visual devem reforçar a mesma percepção.'],
    ['usage','A equipe sabe como usar a marca','Evite distorções, cores incorretas e aplicações improvisadas.'],
    ['manual','Existe um guia mínimo de uso','Mesmo um manual simples evita inconsistências.']
   ]}
  ]
 },
 'diferenciacao':{
  category:'POSICIONAMENTO & MARCA',
  title:'Estratégias para se diferenciar dos concorrentes',
  intro:'Diferenciação não é apenas preço. Este checklist ajuda a identificar e comunicar motivos reais para o cliente escolher sua empresa.',
  sections:[
   {name:'Diferenciais reais',items:[
    ['strengths','A empresa sabe quais são seus pontos fortes','Liste capacidades, experiência, processo, especialização, conveniência ou qualidade percebida.'],
    ['audience_fit','Os diferenciais importam para o público certo','Um diferencial só funciona se tiver valor para quem compra.'],
    ['proof','Os diferenciais podem ser provados','Use evidências, processos, avaliações, resultados ou demonstrações.'],
    ['competition','A empresa conhece alternativas do cliente','Compare percepção, experiência, oferta e posicionamento, não só preço.']
   ]},
   {name:'Comunicação',items:[
    ['message','O diferencial é fácil de explicar','Evite frases vagas como “qualidade e bom atendimento”.'],
    ['visibility','O diferencial aparece nos canais certos','Site, bio, proposta, atendimento e anúncios devem reforçá-lo.'],
    ['consistency','A experiência confirma a promessa','Não adianta comunicar algo que o cliente não percebe na prática.'],
    ['evolution','Diferenciais são revistos com o mercado','O que diferencia hoje pode virar padrão amanhã.']
   ]}
  ]
 },
 'ticket':{
  category:'VENDAS & CRESCIMENTO',
  title:'Estratégias para aumentar o ticket médio',
  intro:'Aumentar ticket não significa empurrar mais produtos. O objetivo é aumentar valor percebido e montar combinações que façam sentido para o cliente e para a margem.',
  sections:[
   {name:'Oferta e combinação',items:[
    ['complements','Produtos/serviços complementares foram mapeados','Identifique o que naturalmente melhora o resultado principal.'],
    ['bundles','Existem combos ou pacotes','Agrupe itens com lógica, não apenas com desconto.'],
    ['upgrade','Há opção de upgrade','Crie níveis de entrega ou versões superiores quando fizer sentido.'],
    ['order_bump','Existe oferta complementar no momento certo','Ofereça algo simples e relevante perto da decisão.']
   ]},
   {name:'Execução comercial',items:[
    ['script','Equipe sabe apresentar opções sem pressão','A conversa deve partir da necessidade do cliente.'],
    ['margin','Margem das combinações foi analisada','Ticket maior sem rentabilidade não resolve.'],
    ['display','Opções de maior valor estão visíveis','Organize cardápio, proposta ou página para facilitar comparação.'],
    ['measurement','Ticket médio é acompanhado','Meça evolução e impacto por canal/produto.']
   ]}
  ]
 },
 'vendas-tecnicas':{
  category:'VENDAS & CRESCIMENTO',
  title:'Estratégias e técnicas para aumentar as vendas',
  intro:'Vender melhor exige abordagem, escuta, clareza, prova e condução. Este checklist ajuda você e sua equipe a revisar pontos práticos de comunicação, persuasão, percepção de valor e fechamento.',
  sections:[
   {name:'Abordagem e comunicação',items:[
    ['opening','A abordagem inicial acolhe a pessoa e abre conversa?','A primeira frase precisa deixar a pessoa confortável e mostrar que você entendeu o contexto dela.'],
    ['questions','Vocês fazem perguntas antes de apresentar preço ou solução?','Boas perguntas revelam necessidade, urgência, objeções e o que realmente importa para o cliente.'],
    ['listening','A equipe pratica escuta ativa?','Escutar, confirmar entendimento e responder com contexto aumenta confiança e reduz ruído.'],
    ['voice_body','Tom de voz, postura e contato visual ajudam a venda?','Comunicação verbal e corporal influenciam segurança, atenção e percepção de profissionalismo.']
   ]},
   {name:'Persuasão e fechamento',items:[
    ['value','A equipe sabe explicar valor antes de falar de preço?','Mostre resultado, economia de tempo, segurança, conveniência, transformação ou benefício percebido.'],
    ['proof','Existe prova social ou evidência de confiança?','Depoimentos, avaliações, casos, antes e depois ou demonstrações ajudam o cliente a se sentir mais seguro.'],
    ['objections','Objeções comuns têm respostas preparadas?','Preço, prazo, confiança, comparação e urgência precisam de respostas claras e honestas.'],
    ['closing','Existe uma chamada para ação clara no fechamento?','Diga exatamente qual é o próximo passo: agendar, pagar, escolher opção, enviar dados ou confirmar pedido.']
   ]}
  ]
 },
 'followup':{
  category:'VENDAS & CRESCIMENTO',
  title:'Estratégias de pós-venda, fidelização, recompra e indicação',
  intro:'O relacionamento depois da venda pode aumentar satisfação, recompra, indicação e confiança. Este checklist une follow-up, pós-venda, fidelização e reativação para manter clientes próximos sem parecer insistente.',
  sections:[
   {name:'Processo',items:[
    ['stages','Existe definição de etapas do lead','Saiba quem pediu informação, orçamento, proposta e quem ficou sem resposta.'],
    ['timing','Há cadência de retorno','Defina quando e quantas vezes acompanhar.'],
    ['context','O retorno cita o contexto real','Evite mensagens genéricas como “e aí, decidiu?”.'],
    ['value','Cada contato acrescenta valor','Responda dúvida, envie prova, comparação, informação útil ou um próximo passo claro.']
   ]},
   {name:'Controle, recompra e indicação',items:[
    ['crm','Leads ficam registrados','Use CRM, planilha ou sistema para não depender da memória.'],
    ['status','Existe status de follow-up','Em aberto, aguardando, perdido, convertido etc.'],
    ['reason','Motivos de perda são anotados','Preço, prazo, concorrência, silêncio ou falta de fit.'],
    ['after_sales','Existe pós-venda depois da compra','Acompanhe satisfação, uso, suporte e próximos passos.'],
    ['reactivation','Existe reativação de clientes antigos','Retome relacionamento com contexto e motivo real.'],
    ['referral','Clientes satisfeitos são convidados a indicar','Facilite a indicação quando a experiência foi positiva.']
   ]}
  ]
 },
 'fidelizacao':{
  category:'VENDAS & CRESCIMENTO',
  title:'Fidelização, recompra e indicação',
  intro:'O crescimento mais saudável não depende apenas de novos clientes. Revise como sua empresa mantém relacionamento, estimula recompra e facilita indicação.',
  sections:[
   {name:'Fidelização',items:[
    ['after_sales','Existe pós-venda','Acompanhe satisfação e suporte depois da compra.'],
    ['relationship','Há relacionamento contínuo','Mantenha presença sem excesso de mensagens promocionais.'],
    ['benefits','Clientes recorrentes recebem algum reconhecimento','Pode ser prioridade, benefício, conteúdo ou experiência.'],
    ['feedback','Feedback é coletado','Use elogios e críticas para melhorar.']
   ]},
   {name:'Recompra e indicação',items:[
    ['cycle','Ciclo natural de recompra foi mapeado','Saiba quando faz sentido entrar em contato novamente.'],
    ['reactivation','Existe reativação de clientes','Retome relacionamento com contexto.'],
    ['referral','Existe pedido de indicação','Facilite para clientes satisfeitos recomendarem.'],
    ['tracking','Indicações e recompras são medidas','Saiba quanto crescimento vem da base atual.']
   ]}
  ]
 },
 'whatsapp':{
  category:'VENDAS & CRESCIMENTO',
  title:'Mensagens de atendimento e vendas para WhatsApp',
  intro:'O WhatsApp precisa conduzir a conversa sem parecer robótico. Revise como sua equipe recebe, entende, orienta e fecha oportunidades.',
  sections:[
   {name:'Condução',items:[
    ['opening','A abertura é clara e humana','Identifique a empresa e acolha a pessoa sem texto excessivo.'],
    ['questions','Existem perguntas para entender necessidade','Não pule direto para preço sem contexto.'],
    ['presentation','A oferta é apresentada de forma organizada','Explique valor, opções e próximos passos.'],
    ['objections','Objeções comuns têm respostas preparadas','Preço, prazo, comparação e confiança devem ser tratados com clareza.']
   ]},
   {name:'Fechamento',items:[
    ['cta','Vocês dizem claramente qual ação a pessoa deve fazer agora (CTA)?','Ex.: agendar, pagar, escolher uma opção, enviar dados ou chamar no WhatsApp.'],
    ['followup','Existe continuidade quando a pessoa some','Use follow-up contextual.'],
    ['handoff','Equipe sabe quando escalar o atendimento','Algumas conversas precisam de humano ou especialista.'],
    ['record','Informações importantes são registradas','Evite pedir a mesma coisa várias vezes.']
   ]}
  ]
 },
 'oferta':{
  category:'VENDAS & CRESCIMENTO',
  title:'Como criar ofertas que aumentam as chances de venda',
  intro:'Uma oferta forte organiza valor, condições e decisão. Revise os elementos que fazem uma proposta ser clara e atraente sem depender apenas de desconto.',
  sections:[
   {name:'Estrutura da oferta',items:[
    ['problem','A oferta resolve um problema claro','O cliente precisa entender o benefício principal.'],
    ['deliverables','O que está incluído é específico','Liste entregas, quantidade, prazo e condições.'],
    ['value','Valor percebido está bem apresentado','Mostre transformação, conveniência, segurança ou economia de tempo.'],
    ['price','Preço e condições estão claros','Evite surpresas no final.']
   ]},
   {name:'Decisão',items:[
    ['proof','Existe prova/confiança','Depoimentos, casos ou demonstrações quando legítimos.'],
    ['risk','Riscos e dúvidas foram reduzidos','Explique garantia, suporte, processo ou critérios.'],
    ['urgency','Urgência só é usada quando real','Não invente escassez falsa.'],
    ['cta','Próximo passo é evidente','Comprar, agendar, pedir proposta ou falar com consultor.']
   ]}
  ]
 }
};


const marketingStrategyDefinitions={
 'local':{
  title:'Estratégias para atrair clientes para seu negócio local',
  intro:'Revise os pontos que fazem uma empresa local ser encontrada, percebida como profissional e escolhida por quem está perto, usando fachada, Google, mapas, avaliações, vizinhança, eventos e parcerias.',
  sections:[
   {name:'Presença física e descoberta',items:[
    ['facade','Fachada identifica claramente a empresa','Nome, leitura, conservação, iluminação e coerência visual ajudam o público a reconhecer e confiar no negócio.'],
    ['street_visibility','A empresa é fácil de encontrar na rua','Avalie placa, número, acesso, referências e visibilidade para quem passa pelo local.'],
    ['google_profile','Google Perfil da Empresa está completo','Categoria, descrição, fotos, horários, telefone, localização e avaliações precisam estar atualizados.'],
    ['maps','Localização em mapas está correta','Teste rotas, pin, endereço e como a empresa aparece para quem busca nas proximidades.'],
    ['reviews','Existe estratégia legítima de avaliações','Clientes satisfeitos devem encontrar um jeito simples de avaliar a empresa.']
   ]},
   {name:'Ações locais',items:[
    ['local_partners','Parceiros locais complementares foram mapeados','Negócios próximos podem gerar indicação, ações conjuntas e visibilidade compartilhada.'],
    ['events','Eventos da cidade são acompanhados','Datas, feiras e acontecimentos locais podem virar oportunidade de presença e conteúdo.'],
    ['neighborhood','A empresa se comunica com a vizinhança','Avalie ações para moradores, empresas próximas, condomínios e fluxo do entorno.'],
    ['local_offer','Existem ações para gerar visita ou contato','Crie motivos claros para a pessoa próxima conhecer, visitar, pedir orçamento ou experimentar.']
   ]}
  ]
 },
 'equipe-marketing':{
  title:'Como sua equipe pode ajudar a empresa a crescer',
  intro:'Sua equipe também comunica a marca. Este checklist ajuda a transformar atendimento, bastidores, indicações, campanhas internas, metas e participação dos colaboradores em força de marketing.',
  sections:[
   {name:'Equipe como parte da marca',items:[
    ['service_standard','Existe padrão de atendimento coerente com a marca','A forma de receber, responder e orientar clientes deve reforçar o posicionamento.'],
    ['team_presentation','A equipe está bem apresentada','Uniforme, crachá, postura e identificação podem aumentar confiança quando aplicáveis.'],
    ['brand_understanding','A equipe entende o que a empresa promete','Todos precisam saber explicar produtos, diferenciais e proposta de valor de forma coerente.'],
    ['content_participation','A equipe participa de conteúdo quando faz sentido','Bastidores, especialistas e rotina podem humanizar a empresa.']
   ]},
   {name:'Engajamento e indicação',items:[
    ['internal_campaigns','Existem campanhas internas de engajamento','Metas, desafios e reconhecimento podem aproximar equipe e objetivos da empresa.'],
    ['employee_referrals','Existe estímulo saudável à indicação','Funcionários podem recomendar a empresa sem pressão ou práticas inadequadas.'],
    ['ambassadors','Há pessoas da equipe que podem atuar como embaixadores','Identifique quem comunica bem e tem afinidade com público e marca.'],
    ['feedback_loop','A equipe compartilha dúvidas e percepções dos clientes','Quem está na linha de frente pode revelar objeções, elogios e oportunidades.']
   ]}
  ]
 },
 'clientes-marketing':{
  title:'Estratégias para atrair e fidelizar clientes',
  intro:'Marketing não termina na venda. Estruture relacionamento, pós-venda, reativação, recompra, indicação, comunidade e comunicação adequada ao estágio de cada cliente.',
  sections:[
   {name:'Depois da compra',items:[
    ['welcome','Existe uma boa experiência logo após a compra?','Confirmação, orientações e expectativas claras reduzem insegurança.'],
    ['post_sale','Existe acompanhamento pós-venda','Pergunte como foi a experiência e abra espaço para suporte.'],
    ['satisfaction','A satisfação é medida de alguma forma','Avaliações, pesquisa curta ou conversa ajudam a identificar melhorias.'],
    ['reviews','Clientes satisfeitos são convidados a avaliar','Peça avaliação no momento certo e de forma simples.']
   ]},
   {name:'Retenção e crescimento',items:[
    ['repurchase','Existem motivos e momentos para recompra','Mapeie ciclos naturais de reposição, renovação ou novo serviço.'],
    ['reactivation','Existe estratégia de reativação','Clientes antigos podem receber comunicação contextual, não apenas promoção genérica.'],
    ['remarketing','Remarketing é usado quando aplicável','Anúncios e mensagens podem retomar interesse de quem já interagiu.'],
    ['referral','Existe estratégia de indicação','Facilite e reconheça indicações legítimas.'],
    ['community','Existe relacionamento contínuo','Conteúdo, grupos, benefícios ou comunicação podem manter a marca presente sem excesso.']
   ]}
  ]
 },
 'parcerias':{
  title:'Estratégias com influenciadores e parcerias',
  intro:'Parcerias podem ampliar confiança, alcance e oferta. O importante é encontrar parceiros e influenciadores coerentes, definir proposta, combinar entregas e medir se a ação realmente trouxe resultado.',
  sections:[
   {name:'Mapeamento',items:[
    ['complementary','Negócios complementares foram identificados','Procure empresas que atendam o mesmo público sem competir diretamente.'],
    ['professionals','Profissionais estratégicos foram mapeados','Especialistas e prestadores podem gerar indicação e conteúdo conjunto.'],
    ['influencers','Influenciadores coerentes foram avaliados','Analise público, credibilidade, região, conteúdo e afinidade com a marca.'],
    ['local_entities','Entidades, eventos e comunidades relevantes foram considerados','Associações, eventos e grupos locais podem abrir novas frentes.']
   ]},
   {name:'Execução',items:[
    ['objective','Cada parceria tem objetivo claro','Defina se busca alcance, leads, venda, autoridade, conteúdo ou indicação.'],
    ['deliverables','O que cada parte fará está combinado','Conteúdo, quantidade, prazo, divulgação e contrapartidas devem ficar claros.'],
    ['message','O parceiro sabe como apresentar a empresa','Dê contexto e pontos importantes sem transformar a fala em propaganda artificial.'],
    ['tracking','Existe forma de medir resultado','Links, cupons, origem do lead ou perguntas no atendimento ajudam a medir.'],
    ['relationship','Parcerias boas são cultivadas','Não trate toda parceria como ação única.']
   ]}
  ]
 },
 'identidade-marketing':{
  title:'Identidade visual aplicada ao marketing',
  intro:'A identidade visual não termina no logo. Revise onde a marca precisa aparecer no dia a dia para organizar comunicação, aumentar reconhecimento e transmitir profissionalismo.',
  sections:[
   {name:'Aplicações essenciais',items:[
    ['social_templates','Existem padrões para redes sociais','Modelos coerentes aceleram produção sem deixar tudo com a mesma aparência.'],
    ['signage','Placas e sinalização seguem a identidade','Preço, setores, avisos e orientações também fazem parte da marca.'],
    ['uniform','Uniforme ou identificação da equipe foi pensado quando aplicável','Cores, logo e legibilidade devem reforçar confiança.'],
    ['packaging','Embalagens foram consideradas','Sacolas, caixas, etiquetas e adesivos podem prolongar a experiência da marca.'],
    ['documents','Documentos comerciais têm apresentação profissional','Propostas, orçamentos, recibos e materiais precisam parecer da mesma empresa.']
   ]},
   {name:'Consistência',items:[
    ['colors','Cores têm padrão definido','Evite variações aleatórias que enfraquecem reconhecimento.'],
    ['typography','Tipografia tem padrão','Defina fontes e usos para títulos, textos e materiais.'],
    ['photos','Estilo de fotos e imagens é coerente','Iluminação, enquadramento e tratamento também comunicam posicionamento.'],
    ['physical_digital','Físico e digital parecem a mesma marca','Fachada, Instagram, site e materiais devem conversar entre si.']
   ]}
  ]
 },
 'brindes':{
  title:'Estratégias com brindes, bônus e recompensas',
  intro:'Brindes, bônus, mimos e recompensas funcionam melhor quando têm propósito. Revise o que oferecer, quando oferecer e como usar cada ação para encantar, gerar indicação, recompra e lembrança sem desvalorizar sua oferta.',
  sections:[
   {name:'Estratégia',items:[
    ['objective','Cada brinde tem um objetivo definido','Pode ser lembrança, agradecimento, ativação, indicação, fidelização ou experiência.'],
    ['relevance','O brinde faz sentido para o público','Evite itens genéricos que não têm utilidade ou conexão com a marca.'],
    ['brand','A aplicação da marca é adequada','Nem todo brinde precisa ter logo gigante; pense em uso e percepção.'],
    ['cost','Custo e impacto foram avaliados','O benefício precisa caber na margem e no objetivo da ação.']
   ]},
   {name:'Momentos de uso',items:[
    ['welcome','Existe algum benefício de boas-vindas quando apropriado','Pode aumentar percepção de cuidado no início da relação.'],
    ['purchase','Há possibilidade de surpresa na compra','Pequenos extras podem gerar encantamento quando não são obrigação.'],
    ['loyalty','Clientes recorrentes são reconhecidos','Benefícios podem recompensar relacionamento de longo prazo.'],
    ['referral','Indicações podem receber reconhecimento','Estruture de maneira simples e sustentável.'],
    ['dates','Datas especiais são aproveitadas com critério','Aniversário do cliente, empresa ou datas do nicho podem gerar ações.']
   ]}
  ]
 }
};

function appendChecklistSection(map,id,name,points){
 const def=map?.[id];if(!def)return;
 def.sections.push({name,items:points.map((p,i)=>[`v2_${name.toLowerCase().replace(/\W+/g,'_')}_${i}`,p[0],p[1]])});
}
appendChecklistSection(marketingStrategyDefinitions,'calendario','Planejamento avançado',[
 ['Classificar cada data pela função da campanha','Venda, relacionamento, autoridade, conscientização, lançamento, fidelização ou institucional.'],
 ['Definir objetivo antes da campanha','Informe se quer movimento, lead, venda, recompra, reconhecimento ou outra meta.'],
 ['Indicar público específico da campanha','Evite campanha genérica quando o público muda por data, canal ou oferta.'],
 ['Escolher o canal mais apropriado','Instagram, WhatsApp, Google, loja, equipe, parceiros ou outro ponto de contato.'],
 ['Planejar preparação antecipada','Defina quantos dias antes a campanha precisa começar para não sair em cima da hora.'],
 ['Registrar resultado pós-campanha','Guarde o que funcionou para comparar datas e campanhas futuras.'],
 ['Manter banco de campanhas anteriores','Reaproveite criativos, mensagens e ofertas que provaram resultado.'],
 ['Separar calendário de lançamentos','Lançamentos precisam de cronograma próprio, não só datas comemorativas.'],
 ['Mapear datas de conscientização legítimas','Use causas e temas apenas quando houver conexão real com marca e nicho.'],
 ['Definir resultado esperado e métrica','Ex.: contatos, vendas, visitas, cliques, avaliações, recompra ou agendamentos.']
]);
appendChecklistSection(marketingStrategyDefinitions,'local','Pontos avançados',[
 ['Usar a vitrine como ferramenta comercial','A frente da empresa deve chamar atenção, explicar e provocar entrada ou contato.'],
 ['Medir fluxo de pessoas','Entenda dias, horários e pontos de maior circulação ao redor do negócio.'],
 ['Revisar estacionamento e acesso','Facilidade de chegada pode ser decisiva para negócios locais.'],
 ['Expor best-sellers estrategicamente','Produtos ou serviços mais fortes precisam aparecer melhor no ponto físico.'],
 ['Criar lançamentos e novidades no PDV','Dê motivo para voltar, perguntar e perceber movimento.'],
 ['Fazer eventos dentro da empresa','Experiências presenciais podem gerar conteúdo, relacionamento e vendas.'],
 ['Integrar loja, WhatsApp e Instagram','O cliente deve conseguir continuar a jornada no canal mais conveniente.'],
 ['Oferecer compra online e retirada','Quando aplicável, reduza atrito entre digital e físico.'],
 ['Permitir compra na loja e entrega','Facilite decisão para quem viu presencialmente, mas não quer carregar ou esperar.'],
 ['Usar QR Codes com propósito','Leve para catálogo, WhatsApp, avaliação, campanha ou conteúdo útil.'],
 ['Explorar marketing sensorial','Iluminação, música, aroma, textura e experimentação também vendem percepção.'],
 ['Capturar contatos no ponto físico','Crie motivo legítimo para continuar a conversa depois da visita.'],
 ['Mensurar origem dos clientes locais','Pergunte e registre como as pessoas chegaram até a empresa.']
]);
appendChecklistSection(marketingStrategyDefinitions,'equipe-marketing','Pontos avançados',[
 ['Avaliar clima e relacionamento interno','Ambiente interno ruim aparece no atendimento e na comunicação.'],
 ['Estimular cooperação entre setores','Marketing, vendas, atendimento e operação precisam trocar informações.'],
 ['Dar clareza de funções','Cada pessoa deve saber seu papel na experiência do cliente.'],
 ['Definir metas individuais e coletivas','Metas precisam orientar comportamento sem criar conflito artificial.'],
 ['Fazer treinamento recorrente','A equipe precisa revisar atendimento, objeções, produtos e promessas.'],
 ['Programar reciclagens','O padrão melhora quando volta para revisão, não só quando há problema.'],
 ['Criar política de comunicação','Deixe claro como falar com clientes em cada canal.'],
 ['Criar política de atendimento','Padronize acolhimento, prazos, retorno e passagem de responsabilidade.'],
 ['Definir tom de voz interno','A linguagem da equipe deve combinar com a marca.'],
 ['Tratar conflitos com processo','Problemas internos precisam de caminho claro de resolução.'],
 ['Coletar objeções relatadas pela equipe','Use dúvidas reais dos clientes para melhorar conteúdo, oferta e treinamento.'],
 ['Acompanhar indicadores por equipe','Meça atendimento, conversão, retorno, satisfação e gargalos.']
]);
appendChecklistSection(marketingStrategyDefinitions,'clientes-marketing','Pontos avançados',[
 ['Identificar ciclo de vida do cliente','Entenda quando ele compra, usa, renova, indica ou abandona.'],
 ['Definir frequência ideal de contato','Contato demais cansa; contato de menos deixa a marca desaparecer.'],
 ['Separar clientes por estágio','Novo, ativo, recorrente, VIP e inativo precisam de comunicação diferente.'],
 ['Identificar nível de consciência','Adapte mensagem para quem ainda não sabe do problema, compara opções ou já quer comprar.'],
 ['Criar comunicação por estágio','Boas-vindas, uso, recompra, reativação e indicação não devem receber a mesma mensagem.'],
 ['Pesquisar motivo de abandono','Entenda por que o cliente parou antes de oferecer desconto.'],
 ['Pesquisar motivo de recompra','Descubra o que realmente fez a pessoa voltar.'],
 ['Medir LTV quando possível','Valor de vida do cliente ajuda a decidir investimento e relacionamento.'],
 ['Reativar com contexto','Recupere clientes antigos com histórico, necessidade e motivo real, não promoção genérica.']
]);
appendChecklistSection(marketingStrategyDefinitions,'parcerias','Pontos avançados',[
 ['Avaliar qualidade do público','Seguidores ou alcance só importam se combinarem com o cliente ideal.'],
 ['Usar microcriadores para validação','Microcriadores podem testar mensagem, prova e aceitação em grupos menores.'],
 ['Convidar especialistas validadores','Profissionais reconhecidos podem fortalecer confiança.'],
 ['Mapear parceiros comerciais B2B','Empresas podem vender, indicar ou complementar sua solução.'],
 ['Criar afiliados ou indicadores quando aplicável','Formalize indicação quando fizer sentido financeiro e ético.'],
 ['Preparar material profissional para parceiros','Facilite como o parceiro apresenta sua empresa.'],
 ['Criar página ou kit de parceiro','Centralize oferta, provas, orientações e materiais.'],
 ['Separar parceria para conteúdo, evento, produto e venda','Cada tipo de parceria precisa de entrega e métrica próprias.']
]);
appendChecklistSection(marketingStrategyDefinitions,'identidade-marketing','Pontos avançados',[
 ['Definir direção fotográfica','Fotos precisam combinar com percepção desejada, público e canal.'],
 ['Produzir fotografia de produto','Imagem boa aumenta clareza, confiança e desejo.'],
 ['Usar fotografia lifestyle quando fizer sentido','Mostre produto, serviço ou transformação no contexto de uso.'],
 ['Definir estilo de vídeo','Cortes, ritmo, cenário e linguagem devem reforçar a marca.'],
 ['Organizar iconografia','Ícones e sinais visuais ajudam a explicar sem poluir.'],
 ['Aplicar identidade na ambientação','Ambiente físico também deve parecer a mesma marca.'],
 ['Planejar vitrine e preço visual','Preço, ofertas e destaques precisam de apresentação profissional.'],
 ['Criar materiais para parceiros','Parceiros precisam receber peças coerentes e fáceis de usar.'],
 ['Padronizar apresentação comercial','Propostas e apresentações devem carregar a mesma percepção.'],
 ['Criar padrão de anúncios','Anúncios precisam vender sem fugir da identidade.'],
 ['Criar materiais institucionais','Apresentações, documentos e materiais internos também comunicam marca.']
]);
appendChecklistSection(marketingStrategyDefinitions,'brindes','Pontos avançados',[
 ['Criar brinde para lançamento','Use bônus para ativar curiosidade e primeira experiência.'],
 ['Elevar a experiência com brinde','O brinde deve aumentar percepção, não parecer sobra.'],
 ['Oferecer bônus digital','Guias, checklists e aulas podem complementar produtos e serviços.'],
 ['Criar benefício VIP','Clientes mais valiosos podem receber experiências especiais.'],
 ['Usar benefício progressivo','Reconheça frequência, ticket ou indicação de forma sustentável.'],
 ['Gerar surpresa pós-compra','Surpresas pequenas podem aumentar lembrança e indicação.'],
 ['Usar amostras ou testes quando aplicável','Experimentação reduz risco percebido.'],
 ['Medir impacto em recompra e indicação','Brinde bom precisa gerar comportamento, não só custo.']
]);
appendChecklistSection(businessChecklistDefinitions,'branding-fisico','Pontos avançados',[
 ['Separar fachada e vitrine','A fachada identifica; a vitrine provoca interesse e venda.'],
 ['Revisar circulação e disposição','O caminho do cliente no ambiente influencia decisão.'],
 ['Trabalhar os cinco sentidos','Visão, som, aroma, toque e experiência podem reforçar posicionamento.'],
 ['Pensar antes, durante e depois da compra','Branding físico começa antes da entrada e continua após a saída.'],
 ['Conectar ticket e ambiente','Preço, experiência e percepção precisam conversar.'],
 ['Expor produtos estratégicos','O ambiente deve ajudar a vender o que mais importa.'],
 ['Tratar o ambiente como vendedor','Espaço físico precisa orientar, explicar e gerar confiança.'],
 ['Conectar QR Codes e digital','Leve o cliente para WhatsApp, catálogo, avaliações e campanhas.'],
 ['Padronizar atendimento presencial','A experiência humana é parte central da marca.']
]);
appendChecklistSection(businessChecklistDefinitions,'branding-digital','Pontos avançados',[
 ['Aprofundar tom de voz','Defina como a marca fala, responde, orienta e vende.'],
 ['Explicitar personalidade da marca','A comunicação precisa ter traços reconhecíveis.'],
 ['Definir promessa central','Deixe claro o que a marca se compromete a entregar.'],
 ['Ter mensagem principal','A ideia central deve aparecer nos principais canais.'],
 ['Garantir consistência entre promessa e entrega','Não prometa uma experiência que o negócio não sustenta.'],
 ['Mostrar fundador, equipe ou especialistas','Pessoas reais aumentam confiança quando coerentes com o nicho.'],
 ['Criar biblioteca de provas','Avaliações, casos, resultados e bastidores legítimos precisam estar organizados.'],
 ['Cuidar da reputação digital','Comentários, avaliações e buscas precisam ser acompanhados.'],
 ['Usar mídia/imprensa quando existir','Menções externas podem reforçar autoridade.'],
 ['Demonstrar autoridade técnica','Ensine, explique e prove conhecimento sem exagero.'],
 ['Manter coerência digital completa','Site, redes, WhatsApp, anúncios e Google devem parecer parte da mesma marca.']
]);
appendChecklistSection(businessChecklistDefinitions,'identidade','Pontos avançados',[
 ['Definir personalidade visual','A identidade deve transmitir sensações compatíveis com a marca.'],
 ['Mapear percepção desejada','Clareza, sofisticação, proximidade, técnica ou velocidade mudam a estética.'],
 ['Adequar ao público','Visual bonito mas desalinhado com o cliente perde força.'],
 ['Adequar ao posicionamento','Identidade deve sustentar preço, promessa e categoria.'],
 ['Aplicar em embalagem','Produto físico precisa continuar a marca na mão do cliente.'],
 ['Definir fotografia e audiovisual','Imagem e vídeo também fazem parte da identidade.'],
 ['Criar templates comerciais','Orçamentos, propostas e apresentações precisam de padrão.'],
 ['Criar materiais internos','Equipe deve usar materiais coerentes no dia a dia.'],
 ['Manter consistência em ambientes físicos','A loja, clínica ou escritório deve parecer a mesma marca.']
]);
appendChecklistSection(businessChecklistDefinitions,'diferenciacao','Pontos avançados',[
 ['Separar atributo comum de diferencial real','Nem todo benefício básico pode ser vendido como diferencial.'],
 ['Comparar o que cada concorrente domina','Entenda território, força e promessa de cada alternativa.'],
 ['Identificar território livre','Procure uma posição que ninguém ocupa claramente.'],
 ['Aprender com concorrentes sem copiar','Observe processos, canais e provas que funcionam.'],
 ['Definir o que não copiar','Proteja autenticidade e posicionamento.'],
 ['Transformar diferencial em processo','Diferencial forte aparece na entrega, não só na frase.'],
 ['Criar razões para acreditar','Provas, método, bastidores e resultados sustentam a promessa.'],
 ['Testar posicionamento','Valide a percepção antes de tratar como verdade definitiva.']
]);
appendChecklistSection(businessChecklistDefinitions,'ticket','Pontos avançados',[
 ['Oferecer segunda unidade','Quando fizer sentido, facilite levar mais de uma unidade.'],
 ['Criar assinatura ou recorrência','Transforme reposição ou acompanhamento em receita previsível.'],
 ['Adicionar serviço complementar','Serviço pode elevar valor percebido e resultado.'],
 ['Montar pacotes','Pacotes ajudam a organizar escolha e ticket.'],
 ['Usar venda cruzada','Recomende itens que melhoram a experiência principal.'],
 ['Criar benefício progressivo','Incentive ticket maior sem destruir margem.'],
 ['Usar frete progressivo quando aplicável','Frete pode influenciar cesta e decisão.'],
 ['Adaptar ticket por perfil','Clientes diferentes aceitam composições diferentes.'],
 ['Proteger margem','Não aumente ticket com itens que reduzem lucro real.']
]);
appendChecklistSection(businessChecklistDefinitions,'vendas-tecnicas','Pontos avançados',[
 ['Usar gatilhos mentais com ética','Autoridade, prova social, urgência e escassez só devem aparecer quando forem verdadeiros.'],
 ['Organizar roteiro de abordagem','A equipe precisa saber como iniciar, diagnosticar, apresentar, contornar objeções e fechar.'],
 ['Treinar perguntas estratégicas','Perguntas boas ajudam o cliente a perceber necessidade, prioridade e valor.'],
 ['Usar os cinco sentidos quando aplicável','Ambiente, som, aroma, toque, demonstração e visual podem aumentar percepção de valor.'],
 ['Praticar tratamento de objeções','Preço, prazo, confiança e comparação precisam ser trabalhados sem confronto.'],
 ['Definir técnica de fechamento','Resumo da decisão, escolha guiada, próximo passo e confirmação reduzem indecisão.'],
 ['Medir conversão por vendedor ou canal','Sem medição, a empresa não sabe o que precisa treinar.'],
 ['Revisar vendas perdidas','Toda venda perdida pode revelar uma melhoria na oferta, atendimento ou comunicação.']
]);
appendChecklistSection(businessChecklistDefinitions,'followup','Pontos avançados',[
 ['Definir cadência por estágio','Lead novo, orçamento enviado e quase fechamento pedem ritmos diferentes.'],
 ['Registrar motivo de não fechamento','A causa da perda orienta melhoria de oferta e atendimento.'],
 ['Criar retorno automático','Lembretes reduzem oportunidades esquecidas.'],
 ['Separar reativação de follow-up','Reativar cliente antigo é diferente de acompanhar lead recente.'],
 ['Combinar remarketing e follow-up','Anúncios e conversa podem trabalhar juntos.'],
 ['Usar status comercial','Organize em novo, aguardando, negociando, perdido e vendido.'],
 ['Definir próxima ação obrigatória','Toda oportunidade precisa ter um próximo passo.'],
 ['Definir responsável','Sem dono, o lead some.'],
 ['Medir valor potencial perdido','Ajuda a priorizar recuperação.'],
 ['Medir taxa de recuperação','Acompanhe quanto o follow-up realmente salva.']
]);
appendChecklistSection(businessChecklistDefinitions,'fidelizacao','Pontos avançados',[
 ['Mapear ciclo de renovação','Saiba quando o cliente deveria voltar.'],
 ['Criar lembrete automático','Automação ajuda a aparecer no momento certo.'],
 ['Montar clube de benefícios','Benefícios organizados aumentam recorrência.'],
 ['Oferecer assinatura quando fizer sentido','Recorrência reduz dependência de venda avulsa.'],
 ['Criar recompensa progressiva','Valorize frequência, ticket e indicação.'],
 ['Identificar cliente VIP','Clientes melhores merecem experiência melhor.'],
 ['Medir NPS ou satisfação','Pergunte antes de perder o cliente.'],
 ['Registrar motivo de recompra','Descubra o que gera retorno.'],
 ['Registrar motivo da perda','Use abandono como dado para melhorar.'],
 ['Medir valor do cliente no tempo','LTV orienta investimento em relacionamento.']
]);
appendChecklistSection(businessChecklistDefinitions,'whatsapp','Pontos avançados',[
 ['Identificar tipo de cliente','Novo, recorrente, indicação, orçamento ou suporte mudam a conversa.'],
 ['Identificar nível de consciência','A abordagem muda conforme maturidade do comprador.'],
 ['Registrar origem','Saiba se veio de Instagram, Google, indicação, campanha ou loja.'],
 ['Diagnosticar necessidade','Entenda o problema antes de oferecer solução.'],
 ['Criar roteiro por produto ou serviço','Scripts precisam refletir a oferta específica.'],
 ['Preparar respostas às objeções','Preço, prazo, confiança e comparação devem ter resposta clara.'],
 ['Manter biblioteca de respostas','Organize mensagens recorrentes e atualize com base nas dúvidas reais.'],
 ['Criar script de follow-up','Acompanhe sem parecer insistente.'],
 ['Criar script de reativação','Volte com contexto e motivo.'],
 ['Criar script de pós-venda','Confirme satisfação, uso, suporte e próximos passos.'],
 ['Criar script de indicação','Facilite o cliente indicar quando estiver satisfeito.'],
 ['Criar script de renovação','Antecipe recompra ou continuidade.'],
 ['Definir passagem para humano','Saiba quando automação ou roteiro deve virar atendimento humano.']
]);
appendChecklistSection(businessChecklistDefinitions,'oferta','Pontos avançados',[
 ['Calcular custo e margem mínima','Oferta sustentável começa pela margem.'],
 ['Comparar preço e valor com mercado','Entenda se o preço está caro, barato ou mal explicado.'],
 ['Segmentar por público','Públicos diferentes podem precisar de versões diferentes da oferta.'],
 ['Criar pacote, plano ou assinatura','Organize escolha e recorrência quando fizer sentido.'],
 ['Adicionar cross-sell e upsell','Mostre complementos e upgrades úteis.'],
 ['Explicar formas de pagamento','Pix, cartão, parcelamento e condições devem estar claros.'],
 ['Explicar entrega e prazo','Reduza dúvidas que travam decisão.'],
 ['Explicar política de troca, garantia ou suporte','Diminua risco percebido.'],
 ['Criar oferta de entrada, principal e premium','Níveis de oferta ajudam diferentes momentos de compra.'],
 ['Usar desconto só quando sustentável','Promoção precisa ter objetivo e margem.']
]);

function getCompanyProfile(){
  try{return JSON.parse(localStorage.getItem('mivCompanyProfile')||'{}')}catch(e){return{}}
}
function companyProfileCompletion(){
 const p=getCompanyProfile();
 const keys=['business','owner','niche','subniche','city','region','offers','audience','ticket','team','differentials','goals','problems','channels'];
 const filled=keys.filter(k=>String(p[k]||'').trim()).length;
 return Math.round(filled/keys.length*100);
}
function companyContextText(){
 const p=getCompanyProfile();
 return [p.business,p.niche,p.subniche,p.city,p.offers,p.audience,p.goals,p.differentials].filter(Boolean).join(' · ') || state.profile.niche || 'seu negócio';
}
function profileNotice(){
 const pct=companyProfileCompletion();
 const done=pct>=100;
 return `<div class="profileNotice ${done?'complete':''}"><div><span class="eyebrow">RESPOSTAS MAIS PERSONALIZADAS</span><strong>Seu perfil empresarial está ${pct}% preenchido.</strong><p>${done?'Perfil completo. Esses dados ajudam o sistema e o MARK a deixar respostas, sugestões e relatórios mais precisos.':'Complete informações úteis da empresa para receber sugestões mais específicas neste card e no MARK.'}</p></div><button class="outline" data-company-profile>${done?'Rever / atualizar informações':'Completar informações'} →</button></div>`;
}
function goCompanyProfile(){
 route('central');setTimeout(()=>{const panel=document.getElementById('companyProfilePanel');if(panel)panel.open=true;panel?.scrollIntoView({behavior:'smooth',block:'start'})},80);
}
function prototypeSuggestion(title,guidance){
  const ctx=companyContextText();
  return `<div class="pointSuggestion"><span class="eyebrow">SUGESTÃO PERSONALIZADA</span><strong>${title}</strong><p>${guidance}</p><p><b>Considerando seu contexto:</b> ${ctx}</p><p>Use este ponto como prioridade inicial e peça ao MARK para transformar em plano quando quiser aprofundar.</p></div>`;
}
async function renderPointSuggestion(row,title,guidance,scope='ponto'){
 const out=row?.querySelector('.pointOutput');if(!out)return;
 out.innerHTML='<div class="pointSuggestion"><span class="eyebrow">SUGESTÃO PERSONALIZADA</span><p>MARK está analisando seu contexto...</p></div>';out.scrollIntoView({behavior:'smooth',block:'nearest'});
 try{
  if(!mivUser||!mivSupabase)throw new Error('Entre na sua conta para gerar a sugestão.');
  const {data:sessionData,error}=await mivSupabase.auth.getSession();if(error)throw error;const token=sessionData?.session?.access_token;if(!token)throw new Error('Sessão expirada. Entre novamente.');
  const current=state.current||null,question=`Gere uma sugestão curta, prática e personalizada para este ${scope}: "${title}". Orientação do ponto: ${guidance}. Use o Perfil da Empresa, o nicho atual e a metodologia cadastrada. Responda com diagnóstico breve, uma ação prioritária e o primeiro passo.`;
  const context={route:state.route==='detail'&&document.getElementById('analysisGenerate')?'analysis':state.route||'detail',item_id:current?.id||'',title:current?.title||title,point:title};
  const r=await fetch('/api/mark-ai',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({question,history:[],context})});
  const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||'Não foi possível gerar a sugestão.');
  out.innerHTML=`<div class="pointSuggestion"><span class="eyebrow">SUGESTÃO PERSONALIZADA</span><strong>${markEsc(title)}</strong><p>${markEsc(data.answer||'').replace(/\n/g,'<br>')}</p></div>`;
 }catch(err){
  out.innerHTML=prototypeSuggestion(title,guidance);
  toast(err.message||'Sugestão local gerada.');
 }
}
function askMarkAboutPoint(title,guidance){
 const box=document.getElementById('mark');
 if(box)box.classList.add('open');
 document.getElementById('overlay')?.classList.add('show');
 updateMark();
 const input=document.getElementById('markInput');
 if(input){input.value=`Quero ajuda com este ponto: "${title}". Contexto do ponto: ${guidance}`;input.focus()}
 toast('Pergunta preparada no MARK.IA.');
}

const channelDefinitions=[
 {id:'instagram',name:'Instagram',group:'DIGITAL',importance:'Essencial para muitos negócios',intro:'O Instagram pode funcionar como vitrine, prova social, relacionamento, autoridade e geração de demanda. Um perfil profissional precisa deixar claro quem é a empresa, o que oferece e qual é o próximo passo.',items:[
  ['username','Nome de usuário simples, coerente e fácil de memorizar','Prefira um @ curto, legível e associado ao nome da empresa ou atividade.'],
  ['profile_name','Nome do perfil comunica empresa ou atividade','O campo “Nome” também ajuda o público a entender e encontrar o negócio.'],
  ['profile_image','Foto ou logo está legível','Evite logos com textos minúsculos ou fotos difíceis de reconhecer.'],
  ['bio_clarity','Bio explica claramente o que a empresa faz','Explique em poucos segundos o que você oferece e para quem.'],
  ['bio_audience','Bio fala com o público correto','Quando relevante, deixe explícito para quem é o serviço/produto.'],
  ['location','Cidade/região aparece quando influencia a compra','Negócios locais devem facilitar a identificação da região atendida.'],
  ['cta','Existe um CTA claro','Ex.: Agende, peça orçamento, conheça o catálogo, fale no WhatsApp.'],
  ['main_link','Link principal funciona e leva ao destino correto','Teste o link e evite caminhos desnecessários.'],
  ['highlights','Destaques estão organizados','Use destaques para Sobre, Serviços, Produtos, Resultados, Dúvidas, Localização etc.'],
  ['social_proof','Provas sociais estão fáceis de encontrar','Depoimentos, avaliações, resultados ou casos aumentam confiança quando legítimos.'],
  ['visual_identity','Identidade visual é coerente','Cores, tipografia, fotos e linguagem devem reforçar a mesma percepção de marca.'],
  ['positioning','Conteúdo transmite o posicionamento desejado','O perfil deve parecer compatível com o nível de produto/serviço vendido.'],
  ['authority','Há conteúdo que demonstra conhecimento','Ensine, explique, mostre bastidores e responda dúvidas reais do público.'],
  ['updated','Perfil não aparenta estar abandonado','Não é preciso postar todo dia, mas o perfil deve parecer ativo e atual.'],
  ['contact','Contato é fácil de localizar','Reduza o esforço necessário para a pessoa falar com a empresa.'],
  ['dm_process','Mensagens recebidas têm processo de atendimento','Defina tempo de resposta, roteiro inicial, coleta de informações e acompanhamento.']
 ]},
 {id:'whatsapp',name:'WhatsApp Business',group:'DIGITAL',importance:'Essencial para atendimento e conversão',intro:'O WhatsApp é frequentemente o ponto onde interesse vira conversa, orçamento e venda. Precisa parecer profissional e facilitar o atendimento.',items:[
  ['business_profile','Perfil comercial está completo','Nome, categoria, descrição, horário e endereço quando aplicável.'],
  ['photo','Foto de perfil profissional','Use logo ou identificação coerente com a marca.'],
  ['catalog','Catálogo está configurado quando aplicável','Organize produtos/serviços para facilitar a consulta.'],
  ['welcome','Mensagem de saudação está adequada','Receba sem parecer robótico e indique o próximo passo.'],
  ['away','Mensagem de ausência está configurada','Explique quando haverá retorno.'],
  ['quick_replies','Respostas rápidas estão preparadas','Padronize respostas recorrentes sem perder naturalidade.'],
  ['labels','Etiquetas organizam contatos','Separe lead, orçamento, cliente, pós-venda e follow-up.'],
  ['followup','Existe processo de follow-up','Não deixe oportunidades sem retorno.'],
  ['link','Link de WhatsApp está correto','Use links diretos em canais e campanhas.'],
  ['service_standard','Existe padrão de atendimento','Defina linguagem, coleta de dados, oferta e encerramento.']
 ]},
 {id:'google',name:'Google Perfil da Empresa',group:'DIGITAL / LOCAL',importance:'Muito importante para negócios locais',intro:'O Perfil da Empresa no Google ajuda pessoas próximas a encontrar, avaliar e entrar em contato com o negócio.',items:[
  ['claimed','Perfil foi criado/reivindicado','Garanta controle oficial do perfil.'],
  ['category','Categoria principal está correta','A categoria ajuda o Google a entender o negócio.'],
  ['description','Descrição apresenta a empresa','Explique serviços, diferenciais e região.'],
  ['hours','Horários estão atualizados','Inclua feriados e horários especiais quando necessário.'],
  ['contact','Telefone/site estão corretos','Evite perda de contato por informação desatualizada.'],
  ['photos','Há fotos reais e atuais','Mostre fachada, ambiente, equipe, produtos ou resultados quando apropriado.'],
  ['reviews','Existe estratégia legítima para avaliações','Peça avaliações a clientes reais e responda com profissionalismo.'],
  ['posts','Atualizações são usadas quando fizer sentido','Publique novidades, eventos e ofertas relevantes.']
 ]},
 {id:'site',name:'Site / Landing Page',group:'DIGITAL',importance:'Recomendado conforme objetivo',intro:'O site é um ativo próprio da empresa e pode concentrar posicionamento, prova, informação e conversão.',items:[
  ['clear_offer','A proposta fica clara no início','O visitante precisa entender rapidamente o que é oferecido.'],
  ['mobile','Funciona bem no celular','A navegação móvel é obrigatória.'],
  ['speed','Carrega com rapidez aceitável','Evite imagens e recursos desnecessariamente pesados.'],
  ['proof','Existe prova/confiança','Avaliações, portfólio, cases, equipe ou credenciais quando aplicável.'],
  ['cta','CTA aparece nos pontos certos','Facilite contato, orçamento, compra ou agendamento.'],
  ['contact','Contatos estão corretos','Teste formulários, WhatsApp e links.'],
  ['seo_local','Informações locais estão claras quando aplicável','Cidade/região ajudam usuário e descoberta local.']
 ]},
 {id:'facebook',name:'Facebook',group:'DIGITAL',importance:'Relevância varia por público',intro:'O Facebook ainda pode apoiar presença, anúncios, comunidade, informações e públicos específicos.',items:[
  ['page','Página está configurada como empresa','Evite usar perfil pessoal como página comercial.'],
  ['identity','Identidade e informações estão atualizadas','Capa, foto, descrição, contatos e horários.'],
  ['integration','Está integrado ao ecossistema Meta','Facilita anúncios, mensagens e gestão.'],
  ['content','Conteúdo faz sentido para o público','Não replique tudo automaticamente sem avaliar.']
 ]},
 {id:'tiktok',name:'TikTok',group:'DIGITAL',importance:'Opcional ou estratégico conforme nicho',intro:'O TikTok pode ampliar descoberta e alcance quando o formato e o público combinam com o negócio.',items:[
  ['profile','Perfil comunica claramente o negócio','Nome, bio, imagem e link quando disponível.'],
  ['format','Conteúdo é pensado para vídeo vertical','Evite simplesmente repostar material inadequado ao formato.'],
  ['consistency','Existe consistência temática','Ajude o algoritmo e o público a entenderem o tema.'],
  ['human','Há presença humana/autenticidade quando possível','Bastidores e pessoas costumam aumentar conexão.']
 ]},
 {id:'physical',name:'Comunicação física',group:'FÍSICO',importance:'Essencial para negócios presenciais',intro:'Fachada, vitrine, placas, impressos, embalagem, uniforme e sinalização também comunicam posicionamento e profissionalismo.',items:[
  ['facade','Fachada identifica claramente o negócio','Nome, legibilidade, conservação e coerência com a marca.'],
  ['signage','Sinalização facilita a experiência','Preço, setores, acesso, recepção e orientações quando aplicável.'],
  ['materials','Materiais impressos seguem a identidade','Cartões, folders, cardápios, recibos e outros materiais.'],
  ['uniform','Equipe está visualmente alinhada quando necessário','Uniforme/crachá podem reforçar confiança e identificação.'],
  ['packaging','Embalagem reforça marca e experiência','Quando existe produto físico, avalie apresentação e informação.']
 ]},
 {id:'relationships',name:'Parcerias, indicação e relacionamento',group:'RELACIONAL',importance:'Recomendado para praticamente todos',intro:'Comunicação também acontece por pessoas: atendimento, indicações, parceiros, influenciadores, eventos e pós-venda.',items:[
  ['referrals','Existe estímulo à indicação','Clientes satisfeitos sabem como indicar?'],
  ['partners','Parceiros estratégicos foram mapeados','Busque negócios complementares e relações de benefício mútuo.'],
  ['after_sales','Existe comunicação de pós-venda','Mantenha relacionamento sem depender apenas de nova promoção.'],
  ['events','Eventos e networking são considerados','Avalie presença em eventos relevantes ao público/nicho.'],
 ['service','Atendimento transmite o posicionamento','A experiência humana precisa combinar com a promessa da marca.']
 ]}
];

function addChannelPoints(id,points){
 const ch=channelDefinitions.find(x=>x.id===id);if(!ch)return;
 ch.items.push(...points.map((p,i)=>[`v2_${id}_${i}`,p[0],p[1]]));
}
addChannelPoints('instagram',[
 ['Conteúdo separado por função','Organize educação, autoridade, prova, relacionamento e venda.'],
 ['Reels e vídeos são avaliados','O canal não deve ser medido apenas pela bio e feed estático.'],
 ['Bastidores e presença humana aparecem quando ajudam','Pessoas reais aumentam confiança em muitos nichos.'],
 ['Fundador, equipe ou especialistas aparecem quando faz sentido','Autoridade humana pode reduzir insegurança e aproximar a marca.'],
 ['Dúvidas recorrentes viram conteúdo','FAQ do atendimento deve alimentar posts, stories, reels e destaques.'],
 ['Resultados do canal são acompanhados','Observe alcance, clique, conversa, orçamento e venda.'],
 ['Instagram leva ao canal de conversão','A pessoa precisa entender claramente como comprar, agendar ou pedir orçamento.']
]);
addChannelPoints('whatsapp',[
 ['Biblioteca de respostas está organizada','Padronize respostas por dúvida, produto, objeção e estágio.'],
 ['Lead é qualificado no início','Antes de preço, entenda perfil, necessidade, urgência e contexto.'],
 ['Necessidade é identificada antes da oferta','Apresente a solução certa em vez de mandar catálogo genérico.'],
 ['Existe transferência para atendimento humano','Defina quando a conversa precisa sair do roteiro.'],
 ['Contatos são organizados por estágio comercial','Novo lead, orçamento, negociação, cliente, pós-venda e reativação.'],
 ['Renovação ou recompra são lembradas','Quando aplicável, antecipe a próxima necessidade do cliente.'],
 ['Clientes inativos têm reativação planejada','Volte com contexto, não só com promoção.'],
 ['Origem do lead é registrada','Saiba se veio de Instagram, Google, indicação, site, loja ou anúncio.'],
 ['Conversa, orçamento e venda são medidos','Acompanhe a taxa real de conversão do atendimento.']
]);
addChannelPoints('google',[
 ['Produtos e serviços estão cadastrados','Ajude o público e o Google a entenderem o que você vende.'],
 ['Perguntas e respostas são usadas','Antecipe dúvidas frequentes no próprio perfil.'],
 ['Palavras-chave locais aparecem naturalmente','Serviço, nicho, bairro, cidade e região precisam estar claros.'],
 ['Avaliações recebem resposta estratégica','Responda com cuidado, prova de atendimento e contexto.'],
 ['Fotos têm qualidade e frequência','Fotos reais e atuais aumentam confiança e descoberta.'],
 ['Concorrentes locais são comparados','Veja quem aparece melhor e por quê.'],
 ['Ligações, rotas, cliques e contatos são acompanhados','Mensure o papel do Google no movimento e nas oportunidades.']
]);
addChannelPoints('site',[
 ['Há páginas por grande necessidade do cliente','Páginas específicas convertem melhor do que uma página genérica.'],
 ['Produtos são organizados por necessidade','Ajude o cliente a escolher pelo problema que quer resolver.'],
 ['FAQ está presente','Responda dúvidas que travam compra ou contato.'],
 ['Vídeos ajudam a explicar','Vídeo pode aumentar confiança e entendimento.'],
 ['Depoimentos reais ou provas legítimas aparecem','Use prova social apenas quando verdadeira e autorizada.'],
 ['Garantia e políticas estão claras','Reduza insegurança sobre troca, entrega, suporte e prazos.'],
 ['Preço, Pix e parcelamento estão claros','Evite surpresa no fim da jornada.'],
 ['Prazo e entrega são explicados','Clientes precisam saber o que acontece depois da compra.'],
 ['Produtos relacionados e kits são sugeridos','Facilite segunda compra, cross-sell e composição de oferta.'],
 ['Existe captura de lead para quem não compra','Nem todo visitante está pronto para comprar agora.'],
 ['Abandono e remarketing são considerados','Crie caminhos para recuperar interesse.'],
 ['SEO individual das páginas foi planejado','Cada página relevante precisa poder ser encontrada.']
]);
addChannelPoints('facebook',[
 ['Avaliações e provas estão visíveis','Use prova real para aumentar confiança.'],
 ['Comunidades ou grupos são considerados','Em alguns nichos, grupos podem gerar relacionamento e demanda.'],
 ['Remarketing Meta está previsto','Facebook pode apoiar anúncios para quem já interagiu.'],
 ['Instagram, Facebook e WhatsApp estão integrados','A jornada comercial precisa ficar conectada.']
]);
addChannelPoints('tiktok',[
 ['Tendências compatíveis são filtradas','Use tendências apenas quando combinam com o nicho e a marca.'],
 ['Vídeos educativos são planejados','Ensine algo útil para gerar descoberta e autoridade.'],
 ['Prova social aparece no formato certo','Resultados e bastidores podem reforçar confiança.'],
 ['Bastidores são explorados','Mostre processo, rotina, equipe e transformação.'],
 ['Perguntas frequentes viram vídeos','Dúvidas reais costumam gerar bons conteúdos.'],
 ['TikTok Analytics é acompanhado','Meça retenção, visualizações, perfil e cliques.'],
 ['Retenção dos vídeos é analisada','O início e o ritmo precisam segurar atenção.']
]);
addChannelPoints('physical',[
 ['Vitrine é planejada','A vitrine deve vender atenção, categoria, novidade e desejo.'],
 ['Circulação e layout são revisados','O espaço precisa facilitar descoberta, escolha e atendimento.'],
 ['Zonas quentes são aproveitadas','Coloque itens estratégicos onde o cliente realmente olha e passa.'],
 ['Exposição dos produtos é intencional','Destaques, best-sellers e lançamentos precisam ter lugar.'],
 ['Planograma simples existe quando aplicável','Organize disposição para reduzir bagunça e melhorar venda.'],
 ['Iluminação reforça percepção','Luz comunica cuidado, valor e conforto.'],
 ['Música e aroma são usados com critério','Sensorial ajuda quando combina com público e ambiente.'],
 ['Textura, experimentação ou degustação são consideradas','Teste e contato reduzem risco quando aplicável.'],
 ['Estacionamento, acesso e localização são comunicados','Facilite chegada e reduza dúvidas práticas.'],
 ['QR Code conecta físico e digital','Use para catálogo, WhatsApp, avaliação, conteúdo ou campanha.']
]);
addChannelPoints('relationships',[
 ['Parceiros B2B são mapeados','Empresas complementares podem gerar venda e indicação.'],
 ['Prescritores e indicadores são considerados','Profissionais que influenciam decisão podem fortalecer aquisição.'],
 ['Influenciadores e microinfluenciadores são avaliados','Priorize coerência e qualidade do público.'],
 ['Clientes embaixadores são identificados','Clientes satisfeitos podem indicar, provar e defender a marca.'],
 ['Fornecedores estratégicos são considerados','Alguns fornecedores ajudam com informação, co-marketing ou visibilidade.'],
 ['Associações e comunidades são mapeadas','Grupos certos podem abrir relacionamento e autoridade.'],
 ['Programa formal de indicação existe quando faz sentido','Deixe regra, benefício e rastreamento claros.'],
 ['Origem das indicações é rastreada','Sem medir origem, a empresa não sabe quais relações funcionam.']
]);

function plainChecklistTitle(title){
 const raw=String(title||'').trim();
 if(!raw)return 'Ponto avaliado';
 if(raw.includes(' · ')){const parts=raw.split(' · '),last=parts.pop();return `${parts.join(' · ')} · ${plainChecklistTitle(last)}`}
 const replacements={
  'Existe CTA claro':'Vocês dizem claramente qual ação a pessoa deve fazer agora (CTA)?',
  'Existe um CTA claro':'Vocês dizem claramente qual ação a pessoa deve fazer agora (CTA)?',
  'CTA aparece nos pontos certos':'A chamada para ação aparece nos pontos certos?',
  'Existe uma boa experiência logo após a compra':'Existe uma boa experiência logo após a compra?',
  'Próximo passo é evidente':'O próximo passo para o cliente fica evidente?',
  'Mensagem de saudação está adequada':'A mensagem de saudação está adequada?'
 };
 if(replacements[raw])return replacements[raw];
 if(/[?？]$/.test(raw))return raw;
 if(/^(Existe|Há|Tem|A empresa|O perfil|Google|Vocês|Você|As informações|Os links|A oferta|Os preços|A bio|O atendimento|A marca|O cliente|Clientes|Parceiros|Eventos|Localização|Fachada|Categorias|Fotos|Horários|Depoimentos|Avaliações|Campanhas|Conteúdos|Mensagem|Vitrine|Circulação|Zonas|Exposição|Planograma|Iluminação|Música|Textura|Estacionamento|QR Code|Prescritores|Influenciadores|Fornecedores|Associações|Programa|Origem|Registrar|Medir|Preparar|Manter|Criar|Definir|Calcular|Comparar|Segmentar|Adicionar|Explicar|Usar)/i.test(raw))return raw+'?';
 return raw;
}
function plainChecklistDescription(text){
 return String(text||'').replace(/\bCTA\b/g,'chamada para ação (CTA)');
}
function normalizeChecklistItems(items){
 (items||[]).forEach(item=>{item[1]=plainChecklistTitle(item[1]);item[2]=plainChecklistDescription(item[2])});
}
Object.values(businessChecklistDefinitions||{}).forEach(def=>(def.sections||[]).forEach(sec=>normalizeChecklistItems(sec.items)));
Object.values(marketingStrategyDefinitions||{}).forEach(def=>(def.sections||[]).forEach(sec=>normalizeChecklistItems(sec.items)));
channelDefinitions.forEach(ch=>normalizeChecklistItems(ch.items));

function getChannelState(){try{return JSON.parse(localStorage.getItem('mivChannelChecklist')||'{}')}catch(e){return{}}}
function setChannelState(data){localStorage.setItem('mivChannelChecklist',JSON.stringify(data));persistProgress('channels','canais',data)}
function checklistStateButtons(value='',attr='data-check-value'){
 return `<button class="${value==='correct'?'active ok':''}" ${attr}="correct">✓ Já está OK</button><button class="${value==='improve'?'active improve':''}" ${attr}="improve">○ Está feito, mas precisa melhorar</button><button class="${value==='na'?'active na':''}" ${attr}="na">× Não fiz, preciso fazer</button><button class="${value==='skip'?'active skip':''}" ${attr}="skip">— Não tenho interesse nisso</button>`;
}
function progressFromValues(total,values=[]){const applicable=Math.max(0,total-values.filter(v=>v==='skip').length);return applicable?Math.round(values.filter(v=>v==='correct').length/applicable*100):0}
function channelProgress(ch,stateMap){const vals=ch.items.map(i=>stateMap[`${ch.id}:${i[0]}`]).filter(Boolean);return progressFromValues(ch.items.length,vals)}
function renderChannelSection(ch,stateMap){const p=channelProgress(ch,stateMap);return `<section class="channelSection" id="channel-${ch.id}"><div class="channelSectionHead"><div><span>${ch.group} · ${ch.importance}</span><h3>${ch.name}</h3><p>${ch.intro}</p></div><div class="channelScore"><strong>${p}%</strong><small>estrutura pronta</small></div></div><div class="channelItems">${ch.items.map(item=>{const key=`${ch.id}:${item[0]}`,v=stateMap[key]||'';return `<div class="channelCheckItem status-${v||'pending'}" data-channel-key="${key}"><div class="channelCheckText"><strong>${item[1]}</strong><p>${item[2]}</p></div><div class="channelStates">${checklistStateButtons(v,'data-check-value')}</div><div class="pointActions"><button class="paidAction" data-point-suggest data-title="${encodeURIComponent(item[1])}" data-guidance="${encodeURIComponent(item[2])}">🔒 Sugestão para este ponto</button><button class="paidAction" data-point-mark data-title="${encodeURIComponent(item[1])}" data-guidance="${encodeURIComponent(item[2])}">🔒 Perguntar ao MARK.IA</button></div><div class="pointOutput"></div></div>`}).join('')}</div></section>`}
function renderChannelsModule(){const body=document.getElementById('detailBody'),stateMap=getChannelState();body.innerHTML=`${profileNotice()}<span class="eyebrow">CHECKLIST DE PROFISSIONALIZAÇÃO</span><h2>Como estão seus canais de comunicação?</h2><p>Revise cada canal, marque o que já está certo e acompanhe o que falta melhorar. Seu progresso fica salvo e pode aparecer nos relatórios da sua Central.</p><div class="channelSummary">${channelDefinitions.map(ch=>`<button class="channelJump" data-channel-jump="${ch.id}"><span>${ch.group}</span><strong>${ch.name}</strong><small>${channelProgress(ch,stateMap)}% concluído</small></button>`).join('')}</div><div id="channelChecklist">${channelDefinitions.map(ch=>renderChannelSection(ch,stateMap)).join('')}</div><div class="channelReportActions"><button class="primary" id="channelSaveReport">Salvar relatório</button><button class="outline" id="channelPrint">Imprimir relatório</button></div>`;bindChannelChecklist()}
function bindChannelChecklist(){
 document.querySelectorAll('[data-company-profile]').forEach(b=>b.onclick=goCompanyProfile);
 document.querySelectorAll('[data-channel-jump]').forEach(b=>b.onclick=()=>document.getElementById('channel-'+b.dataset.channelJump)?.scrollIntoView({behavior:'smooth',block:'start'}));
 document.querySelectorAll('.channelCheckItem [data-check-value]').forEach(b=>b.onclick=()=>{
   const row=b.closest('.channelCheckItem'),key=row.dataset.channelKey,data=getChannelState();
   data[key]=b.dataset.checkValue;setChannelState(data);renderChannelsModule();toast('Progresso salvo.');
 });
 document.querySelectorAll('[data-point-suggest]').forEach(b=>b.onclick=()=>{
   if(!hasProAccess()){openPlanPaywall('Sugestões personalizadas');return}
   const row=b.closest('.channelCheckItem'),title=decodeURIComponent(b.dataset.title),guidance=decodeURIComponent(b.dataset.guidance);
    renderPointSuggestion(row,title,guidance,'ponto do checklist');
 });
 document.querySelectorAll('[data-point-mark]').forEach(b=>b.onclick=()=>{if(!hasProAccess()){openPlanPaywall('MARK.IA contextual');return}askMarkAboutPoint(decodeURIComponent(b.dataset.title),decodeURIComponent(b.dataset.guidance))});
 document.getElementById('channelSaveReport')?.addEventListener('click',()=>{
   const data=getChannelState(),total=channelDefinitions.reduce((n,c)=>n+c.items.length,0),answered=Object.keys(data).length,correct=Object.values(data).filter(v=>v==='correct').length;
   saveAndOpenReport({name:'Relatório · Canais de Comunicação',date:new Date().toLocaleDateString('pt-BR'),status:'Salvo',meta:{type:'channels',sourceItemId:'canais',answered,correct,total,progress:progressFromValues(total,Object.values(data)),checklist:flattenChannelChecklist(data)}});
 });
 document.getElementById('channelPrint')?.addEventListener('click',()=>{const data=getChannelState(),total=channelDefinitions.reduce((n,c)=>n+c.items.length,0),answered=Object.keys(data).length,correct=Object.values(data).filter(v=>v==='correct').length;saveAndOpenReport({name:'Relatório · Canais de Comunicação',date:new Date().toLocaleDateString('pt-BR'),status:'Salvo',meta:{type:'channels',sourceItemId:'canais',answered,correct,total,progress:progressFromValues(total,Object.values(data)),checklist:flattenChannelChecklist(data)}},true)})
}
function showChannelsDetail(item){state.current=item;document.getElementById('detailVisual').style.backgroundImage=`url('${item.img}')`;document.getElementById('detailCat').textContent='MARKETING · CHECKLIST PROFISSIONAL';document.getElementById('detailTitle').textContent=item.title;document.getElementById('detailDesc').textContent='Revise seus canais físicos e digitais, marque o que já está adequado e veja exatamente o que falta profissionalizar.';document.getElementById('favBtn').textContent=state.favorites.includes(item.id)?'♥ Salvo':'♡ Salvar';document.getElementById('useBtn').textContent='Iniciar checklist';document.getElementById('useBtn').onclick=()=>{renderChannelsModule();document.getElementById('detailBody')?.scrollIntoView({behavior:'smooth',block:'start'})};renderChannelsModule();document.getElementById('related').innerHTML=`<div class="relatedItem"><strong>Seu progresso fica salvo</strong><span>Na produção, será sincronizado com Supabase e aparecerá em relatórios.</span></div><div class="relatedItem"><strong>MARK por canal</strong><span>Depois poderá sugerir bio, destaques, estrutura, mensagens e correções específicas.</span></div>`;addHistory(item);route('detail')}



function getBusinessChecklistState(id){let data={};try{data=JSON.parse(localStorage.getItem('mivBusinessChecklist:'+id)||'{}')}catch{}return id==='followup'?libraryMergedState(data):data}
function setBusinessChecklistState(id,data){localStorage.setItem('mivBusinessChecklist:'+id,JSON.stringify(data));persistProgress('business',id,data)}
function businessChecklistProgress(def,data){
 const items=def.sections.flatMap(s=>s.items);
 return progressFromValues(items.length,Object.values(data));
}
function renderBusinessChecklist(item){
 const def=businessChecklistDefinitions[item.id],body=document.getElementById('detailBody'),data=getBusinessChecklistState(item.id),pct=businessChecklistProgress(def,data);
  body.innerHTML=`${profileNotice()}<span class="eyebrow">${def.category} · CHECKLIST</span><h2>${def.title}</h2><p>${def.intro}</p><div class="strategyProgress"><div><strong>${pct}%</strong><span>estrutura pronta</span></div><div class="strategyProgressBar"><i style="width:${pct}%"></i></div></div>${def.sections.map((sec,si)=>`<section class="strategySection"><span class="eyebrow">${sec.name.toUpperCase()}</span><div class="channelItems">${sec.items.map(it=>{const key=`${si}:${it[0]}`,v=data[key]||'';return `<div class="channelCheckItem status-${v||'pending'}" data-business-key="${key}"><div class="channelCheckText"><strong>${it[1]}</strong><p>${it[2]}</p></div><div class="channelStates">${checklistStateButtons(v,'data-business-value')}</div><div class="pointActions"><button class="paidAction" data-point-suggest data-title="${encodeURIComponent(it[1])}" data-guidance="${encodeURIComponent(it[2])}">🔒 Sugestão para este ponto</button><button class="paidAction" data-point-mark data-title="${encodeURIComponent(it[1])}" data-guidance="${encodeURIComponent(it[2])}">🔒 Perguntar ao MARK.IA</button></div><div class="pointOutput"></div></div>`}).join('')}</div></section>`).join('')}<div class="channelReportActions"><button class="primary" id="businessSaveReport">Salvar relatório</button><button class="outline" id="businessPrint">Imprimir relatório</button></div>`;
 document.querySelectorAll('[data-company-profile]').forEach(b=>b.onclick=goCompanyProfile);
 librarySupplement(item);
 document.querySelectorAll('[data-business-value]').forEach(b=>b.onclick=()=>{const row=b.closest('[data-business-key]'),d=getBusinessChecklistState(item.id);d[row.dataset.businessKey]=b.dataset.businessValue;setBusinessChecklistState(item.id,d);renderBusinessChecklist(item);toast('Progresso salvo.')});
  document.querySelectorAll('[data-point-suggest]').forEach(b=>b.onclick=()=>{if(!hasProAccess()){openPlanPaywall('Sugestões personalizadas');return}const row=b.closest('.channelCheckItem');renderPointSuggestion(row,decodeURIComponent(b.dataset.title),decodeURIComponent(b.dataset.guidance),'ponto do checklist')});
 document.querySelectorAll('[data-point-mark]').forEach(b=>b.onclick=()=>{if(!hasProAccess()){openPlanPaywall('MARK.IA contextual');return}askMarkAboutPoint(decodeURIComponent(b.dataset.title),decodeURIComponent(b.dataset.guidance))});
 document.getElementById('businessSaveReport')?.addEventListener('click',()=>{const d=getBusinessChecklistState(item.id);saveAndOpenReport({name:`Relatório · ${item.title}`,date:new Date().toLocaleDateString('pt-BR'),status:'Salvo',meta:{type:'business',sourceItemId:item.id,progress:businessChecklistProgress(def,d),checklist:flattenSectionChecklist(def,d)}})});
 document.getElementById('businessPrint')?.addEventListener('click',()=>{const d=getBusinessChecklistState(item.id);saveAndOpenReport({name:`Relatório · ${item.title}`,date:new Date().toLocaleDateString('pt-BR'),status:'Salvo',meta:{type:'business',sourceItemId:item.id,progress:businessChecklistProgress(def,d),checklist:flattenSectionChecklist(def,d)}},true)});
}
function showBusinessChecklist(item){
 const def=businessChecklistDefinitions[item.id];state.current=item;document.getElementById('detailVisual').style.backgroundImage=`url('${item.img}')`;document.getElementById('detailCat').textContent=def.category;document.getElementById('detailTitle').textContent=item.title;document.getElementById('detailDesc').textContent=def.intro;document.getElementById('favBtn').textContent=state.favorites.includes(item.id)?'♥ Salvo':'♡ Salvar';document.getElementById('useBtn').textContent='Iniciar checklist';document.getElementById('useBtn').onclick=()=>{renderBusinessChecklist(item);document.getElementById('detailBody')?.scrollIntoView({behavior:'smooth',block:'start'})};renderBusinessChecklist(item);document.getElementById('related').innerHTML=`<div class="relatedItem"><strong>Progresso persistente</strong><span>O checklist alimenta relatórios e prioridades.</span></div><div class="relatedItem"><strong>Ajuda contextual</strong><span>Planos pagos podem gerar sugestões e conversar com o MARK sobre qualquer ponto.</span></div>`;addHistory(item);route('detail')
}

function getMarketingChecklistState(id){try{return JSON.parse(localStorage.getItem('mivMarketingChecklist:'+id)||'{}')}catch(e){return{}}}
function setMarketingChecklistState(id,data){localStorage.setItem('mivMarketingChecklist:'+id,JSON.stringify(data));persistProgress('marketing',id,data)}
function marketingChecklistProgress(def,data){
 const items=def.sections.flatMap(s=>s.items);
 return progressFromValues(items.length,Object.values(data));
}
function renderMarketingChecklist(item){
 const def=marketingStrategyDefinitions[item.id],body=document.getElementById('detailBody'),data=getMarketingChecklistState(item.id),pct=marketingChecklistProgress(def,data);
  body.innerHTML=`${profileNotice()}<span class="eyebrow">ESTRATÉGIA + CHECKLIST</span><h2>${def.title}</h2><p>${def.intro}</p><div class="strategyProgress"><div><strong>${pct}%</strong><span>estrutura pronta</span></div><div class="strategyProgressBar"><i style="width:${pct}%"></i></div></div>${def.sections.map((sec,si)=>`<section class="strategySection"><span class="eyebrow">${sec.name.toUpperCase()}</span><div class="channelItems">${sec.items.map(it=>{const key=`${si}:${it[0]}`,v=data[key]||'';return `<div class="channelCheckItem status-${v||'pending'}" data-marketing-key="${key}"><div class="channelCheckText"><strong>${it[1]}</strong><p>${it[2]}</p></div><div class="channelStates">${checklistStateButtons(v,'data-mkt-value')}</div><div class="pointActions"><button class="paidAction" data-point-suggest data-title="${encodeURIComponent(it[1])}" data-guidance="${encodeURIComponent(it[2])}">🔒 Sugestão para este ponto</button><button class="paidAction" data-point-mark data-title="${encodeURIComponent(it[1])}" data-guidance="${encodeURIComponent(it[2])}">🔒 Perguntar ao MARK.IA</button></div><div class="pointOutput"></div></div>`}).join('')}</div></section>`).join('')}<div class="channelReportActions"><button class="primary" id="mktSaveReport">Salvar relatório</button><button class="outline" id="mktPrint">Imprimir relatório</button></div>`;
 document.querySelectorAll('[data-company-profile]').forEach(b=>b.onclick=goCompanyProfile);
 document.querySelectorAll('[data-mkt-value]').forEach(b=>b.onclick=()=>{const row=b.closest('[data-marketing-key]'),d=getMarketingChecklistState(item.id);d[row.dataset.marketingKey]=b.dataset.mktValue;setMarketingChecklistState(item.id,d);renderMarketingChecklist(item);toast('Progresso salvo.')});
  document.querySelectorAll('[data-point-suggest]').forEach(b=>b.onclick=()=>{if(!hasProAccess()){openPlanPaywall('Sugestões personalizadas');return}const row=b.closest('.channelCheckItem');renderPointSuggestion(row,decodeURIComponent(b.dataset.title),decodeURIComponent(b.dataset.guidance),'ponto da estratégia')});
 document.querySelectorAll('[data-point-mark]').forEach(b=>b.onclick=()=>{if(!hasProAccess()){openPlanPaywall('MARK.IA contextual');return}askMarkAboutPoint(decodeURIComponent(b.dataset.title),decodeURIComponent(b.dataset.guidance))});
 document.getElementById('mktSaveReport')?.addEventListener('click',()=>{const d=getMarketingChecklistState(item.id);saveAndOpenReport({name:`Relatório · ${item.title}`,date:new Date().toLocaleDateString('pt-BR'),status:'Salvo',meta:{type:'marketing',sourceItemId:item.id,progress:marketingChecklistProgress(def,d),checklist:flattenSectionChecklist(def,d)}})});
 document.getElementById('mktPrint')?.addEventListener('click',()=>{const d=getMarketingChecklistState(item.id);saveAndOpenReport({name:`Relatório · ${item.title}`,date:new Date().toLocaleDateString('pt-BR'),status:'Salvo',meta:{type:'marketing',sourceItemId:item.id,progress:marketingChecklistProgress(def,d),checklist:flattenSectionChecklist(def,d)}},true)});
}
function showMarketingChecklist(item){
 state.current=item;document.getElementById('detailVisual').style.backgroundImage=`url('${item.img}')`;document.getElementById('detailCat').textContent='ESTRATÉGIAS DE MARKETING';document.getElementById('detailTitle').textContent=item.title;document.getElementById('detailDesc').textContent=marketingStrategyDefinitions[item.id].intro;document.getElementById('favBtn').textContent=state.favorites.includes(item.id)?'♥ Salvo':'♡ Salvar';document.getElementById('useBtn').textContent='Iniciar checklist';document.getElementById('useBtn').onclick=()=>{renderMarketingChecklist(item);document.getElementById('detailBody')?.scrollIntoView({behavior:'smooth',block:'start'})};renderMarketingChecklist(item);document.getElementById('related').innerHTML=`<div class="relatedItem"><strong>Checklist persistente</strong><span>Seu progresso fica salvo e alimentará o relatório.</span></div><div class="relatedItem"><strong>Sugestões contextualizadas</strong><span>Nos planos pagos, o sistema usará o Perfil Mestre da Empresa para gerar recomendações específicas.</span></div>`;addHistory(item);route('detail')
}


function consultBenefits(item){
 const title=item.title.toLowerCase();
 if(title.includes('mark.ia'))return ['Orientação contínua com IA','Contexto do seu negócio','Ajuda para decisões e prioridades','Acesso recorrente conforme plano'];
 if(title.includes('mentoria'))return ['Encontro focado em uma área específica','Dúvidas respondidas com profundidade','Direção prática para aplicar','Plano de próximos passos'];
 if(title.includes('setor')||title.includes('individual'))return ['Análise aprofundada do setor escolhido','Diagnóstico de gargalos','Prioridades e plano de ação','Recomendações personalizadas'];
 if(title.includes('acompanhamento'))return ['Consultoria completa inicial','Plano estratégico por áreas','Acompanhamento mensal','Revisões e ajustes conforme evolução'];
 return ['Visão completa do negócio','Identificação de gargalos','Priorização do que fazer primeiro','Plano de ação personalizado'];
}
function serviceBenefits(item){
 const t=item.title.toLowerCase();
 if(t.includes('logo'))return ['Identidade mais profissional','Aplicação adequada ao negócio','Arquivos organizados para uso','Orientação para aplicação da marca'];
 if(t.includes('site')||t.includes('landing')||t.includes('loja'))return ['Estrutura profissional','Experiência pensada para conversão','Adaptação ao celular','Integração com seus canais'];
 if(t.includes('instagram')||t.includes('facebook')||t.includes('linkedin'))return ['Perfil mais profissional','Informações organizadas','Identidade coerente','Melhor apresentação para o público'];
 if(t.includes('google'))return ['Mais presença local','Informações corretas','Melhor descoberta','Estrutura pronta para avaliações e atualizações'];
 if(t.includes('arte')||t.includes('vídeo')||t.includes('video'))return ['Material profissional','Comunicação alinhada à marca','Peça pronta para divulgação','Ajustes conforme objetivo da campanha'];
 return ['Execução profissional','Aplicação da identidade','Entrega pronta para uso','Orientação sobre próximos passos'];
}
function renderCommercialPage(item,type){
 const isConsult=type==='consult',benefits=isConsult?consultBenefits(item):serviceBenefits(item);
 const price=item.price||item.access||'Sob consulta';
 document.getElementById('detailBody').innerHTML=`<span class="eyebrow">${isConsult?'CONSULTORIA & MENTORIA':'A MIVCAST EXECUTA PARA VOCÊ'}</span><h2>${item.title}</h2><p>${item.desc}</p><div class="commercialPrice"><small>INVESTIMENTO</small><strong>${price}</strong></div><section class="commercialSection"><h3>Como isso pode ajudar você</h3><div class="benefitChecklist">${benefits.map(x=>`<div>✓ ${x}</div>`).join('')}</div></section><section class="commercialSection"><h3>Antes de contratar</h3><p>${isConsult?'Esta solução é indicada para quem quer clareza, orientação e um plano de ação aplicável à realidade do próprio negócio.':'Esta solução é indicada para quem prefere que a MivCast execute a parte técnica/criativa, em vez de fazer sozinho.'}</p></section><div class="commercialCTAs"><button class="primary" data-buy-commercial>${isConsult?'Quero contratar':'Solicitar este serviço'}</button><button class="outline" data-more-commercial>Saiba mais</button><button class="outline" data-talk-commercial>Falar com ${isConsult?'consultor / mentor':'especialista'}</button></div><p class="commercialNote">Os links definitivos de compra, páginas explicativas e atendimento serão conectados posteriormente.</p>`;
 document.querySelector('[data-buy-commercial]')?.addEventListener('click',()=>toast('Fluxo de compra será conectado nesta etapa.'));
 document.querySelector('[data-more-commercial]')?.addEventListener('click',()=>toast('Aqui entraremos com o link da página “Saiba mais”.'));
 document.querySelector('[data-talk-commercial]')?.addEventListener('click',()=>{const input=document.getElementById('markInput');document.getElementById('mark')?.classList.add('open');if(input){input.value=`Quero tirar dúvidas antes de contratar: ${item.title}`;input.focus()}});
}
function showCommercialDetail(item,type){
 state.current=item;document.getElementById('detailVisual').style.backgroundImage=`url('${item.img}')`;document.getElementById('detailCat').textContent=type==='consult'?'CONSULTORIA & MENTORIA':'SERVIÇOS MIVCAST';document.getElementById('detailTitle').textContent=item.title;document.getElementById('detailDesc').textContent=item.desc;document.getElementById('favBtn').textContent=state.favorites.includes(item.id)?'♥ Salvo':'♡ Salvar';document.getElementById('useBtn').textContent=type==='consult'?'Contratar':'Solicitar serviço';document.getElementById('useBtn').onclick=()=>renderCommercialPage(item,type);renderCommercialPage(item,type);document.getElementById('related').innerHTML=`<div class="relatedItem"><strong>Quer entender melhor?</strong><span>Use “Saiba mais” ou fale com o especialista antes de contratar.</span></div><div class="relatedItem"><strong>Atendimento humano</strong><span>Esses itens serão executados fora do sistema pela MivCast/consultor.</span></div>`;addHistory(item);route('detail')
}
function showToolPreview(item){
 state.current=item;document.getElementById('detailVisual').style.backgroundImage=`url('${item.img}')`;document.getElementById('detailCat').textContent='FERRAMENTA EM DESENVOLVIMENTO';document.getElementById('detailTitle').textContent=item.title;document.getElementById('detailDesc').textContent=item.desc;document.getElementById('favBtn').textContent=state.favorites.includes(item.id)?'♥ Salvo':'♡ Salvar';document.getElementById('useBtn').textContent='Quero ser avisado';document.getElementById('useBtn').onclick=()=>toast('Interesse registrado. Quando o recurso estiver pronto, ele poderá aparecer na sua Central.');
 const benefits={'markia-app':['Consultor inteligente com contexto da empresa','Sugestões dentro dos cards, análises e relatórios','Histórico de conversas e decisões','Apoio contínuo para priorizar próximos passos'],'agendamentos':['Agenda de atendimentos e horários','Organização de clientes e retornos','Lembretes e visão da rotina','Integração futura com WhatsApp e Central'],'financeiro':['Entradas, saídas e contas em um só lugar','Visão simples de fluxo de caixa','Alertas para obrigações e recorrências','Conexão futura com metas e relatórios'],'orcamentos':['Criação de propostas e orçamentos','Acompanhamento de status comercial','Histórico por cliente','Base para follow-up e fechamento']}[item.id]||['Recurso conectado à Central','Uso integrado aos cards','Histórico e evolução','Apoio do MARK contextual'];
 document.getElementById('detailBody').innerHTML=`<span class="eyebrow">SAIBA MAIS</span><h2>${markEsc(item.title)}</h2><p>${markEsc(item.desc)}</p><section class="commercialSection"><h3>O que este recurso deve resolver</h3><div class="benefitChecklist">${benefits.map(x=>`<div>✓ ${markEsc(x)}</div>`).join('')}</div></section><section class="commercialSection"><h3>Status</h3><p>Recurso em fase de preparação. Ele aparece na vitrine para o usuário entender o caminho do ecossistema e salvar interesse, sem prometer disponibilidade imediata.</p></section><div class="commercialCTAs"><button class="primary" data-tool-interest>Quero ser avisado</button><button class="outline" data-tool-mark>Perguntar ao MARK</button></div>`;
 document.querySelector('[data-tool-interest]')?.addEventListener('click',()=>toast('Interesse registrado.'));
 document.querySelector('[data-tool-mark]')?.addEventListener('click',()=>askMarkAboutPoint(item.title,'Quero entender como esta ferramenta pode ajudar meu negócio quando estiver disponível.'));
 document.getElementById('related').innerHTML=`<div class="relatedItem"><strong>Salvar na Central</strong><span>Use o coração para guardar esta ferramenta e acompanhar depois.</span></div><div class="relatedItem"><strong>Contexto conectado</strong><span>Quando ficar pronta, poderá usar dados do Perfil da Empresa e relatórios.</span></div>`;addHistory(item);route('detail')
}

function openItem(id){if(String(id).startsWith('diagnosis:')){window.MivEvolution?.openCard(id.slice(10));return}id=librarySuccessor(id);if(id==='monthly-strategy-plan'){openMonthlyPlanModal();return}const sp=getItem(id);if(!sp)return;const commercial=['consult-sale','service-sale','notify'].includes(sp.special);if(!commercial&&!hasItemAccess(sp)){openPaywall(sp);return}if(sp?.special==='calendar'){openCalendar();return}if(sp?.special==='channels'){showChannelsDetail(sp);return}if(sp?.special==='marketing-checklist'){showMarketingChecklist(sp);return}if(sp?.special==='business-checklist'){showBusinessChecklist(sp);return}if(sp?.special==='consult-sale'){showCommercialDetail(sp,'consult');return}if(sp?.special==='service-sale'){showCommercialDetail(sp,'service');return}if(sp?.special==='notify'){showToolPreview(sp);return}const item=getItem(id);if(!item)return;state.current=item;showDetail(item)}
function showDetail(item){state.current=item;if(item._learning){document.getElementById('useBtn').textContent=item.learningVideoId?'Assistir no sistema':item.learningExternal?'Abrir material':'Marcar como aplicado';document.getElementById('useBtn').onclick=()=>{if(item.learningVideoId)openLearningVideo(item);else if(item.learningExternal)window.open(item.learningExternal,'_blank','noopener');else toast('Conteúdo marcado como aplicado no seu histórico.');};document.getElementById('detailVisual').style.backgroundImage=`url('${item.img}')`;document.getElementById('detailCat').textContent=`APRENDA & APLIQUE · ${String(item.format||'CONTEÚDO').toUpperCase()}`;document.getElementById('detailTitle').textContent=item.title;document.getElementById('detailDesc').textContent=item.desc;document.getElementById('favBtn').textContent=state.favorites.includes(item.id)?'♥ Salvo':'♡ Salvar';document.getElementById('detailBody').innerHTML=`<span class="eyebrow">${item.learningArea||'APRENDIZADO'}</span><h2>Aplicação prática</h2><div class="learningBody">${String(item.learningBody||item.desc||'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</div>${item.learningVideoId?`<button class="primary learningExternal" data-watch-learning>Assistir aula no sistema</button>`:item.learningExternal?`<a class="outline learningExternal" href="${item.learningExternal}" target="_blank" rel="noopener">Abrir material externo →</a>`:''}<h2>Use o MARK.IA</h2><p>Peça ao MARK para adaptar este conteúdo ao contexto da sua empresa e transformar o aprendizado em próximos passos.</p>`;document.querySelector('[data-watch-learning]')?.addEventListener('click',()=>openLearningVideo(item));document.getElementById('related').innerHTML=items.filter(x=>x._learning&&x.id!==item.id&&(x.learningArea===item.learningArea)).slice(0,5).map(x=>`<div class="relatedItem" data-related="${x.id}"><strong>${x.title}</strong><span>${x.format} · ${x.access}</span></div>`).join('');document.querySelectorAll('[data-related]').forEach(x=>x.onclick=()=>openItem(x.dataset.related));addHistory(item);route('detail');return;}document.getElementById('useBtn').textContent='Usar agora';document.getElementById('useBtn').onclick=()=>toast('Resultado salvo na sua Central.');document.getElementById('detailVisual').style.backgroundImage=`url('${item.img}')`;document.getElementById('detailCat').textContent=`${item.cat.toUpperCase()} · ${item.format.toUpperCase()}`;document.getElementById('detailTitle').textContent=item.title;document.getElementById('detailDesc').textContent=item.desc;document.getElementById('favBtn').textContent=state.favorites.includes(item.id)?'♥ Salvo':'♡ Salvar';document.getElementById('detailBody').innerHTML=`<span class="eyebrow">APLICAÇÃO DO CARD</span><h2>Conteúdo prático e conectado ao seu contexto</h2><p>Esta área combina orientação objetiva, exemplos específicos do nicho, checklist, ferramenta interativa ou resultado salvável conforme a finalidade do card.</p><h2>Aplicação sugerida</h2><ul><li>Entenda o objetivo desta solução.</li><li>Adapte ao contexto de <strong>${state.profile.niche}</strong>.</li><li>Escolha uma única ação prioritária.</li><li>Salve o resultado na sua Central.</li><li>Peça ao MARK para revisar ou transformar em plano.</li></ul><h2>MARK nesta página</h2><p>O MARK sabe que você está vendo <strong>${item.title}</strong> e pode responder considerando seu nicho atual.</p>`;const rel=items.filter(x=>x.id!==item.id&&(x.cat===item.cat||x.tag===item.tag)).slice(0,5);document.getElementById('related').innerHTML=rel.map(x=>`<div class="relatedItem" data-related="${x.id}"><strong>${x.title}</strong><span>${x.format} · ${x.access}</span></div>`).join('');document.querySelectorAll('[data-related]').forEach(x=>x.onclick=()=>openItem(x.dataset.related));addHistory(item);route('detail')}
function addHistory(item){if(!item)return;const existing=state.history.find(x=>x.id===item.id),entry={id:item.id,title:item.title,ts:new Date().toISOString()};if(existing){Object.assign(existing,entry);state.history=state.history.filter(x=>x.id!==item.id);state.history.unshift(existing)}else state.history.unshift(entry);save();if(mivUser&&mivSupabase)persistHistory(entry).catch(err=>console.warn('[MIV history]',err))}
function openPaywall(item){state.current=item;if(!mivUser&&item?.id)pendingAuthAction={type:'paywall',itemId:item.id};document.getElementById('payTitle').textContent=item.title;document.getElementById('singlePrice').textContent=item.price||'Plano Pro';const cc=document.getElementById('couponCode');if(cc)cc.value='';const cf=document.getElementById('couponFeedback');if(cf){cf.style.display='none';cf.textContent=''};const bs=document.getElementById('buySingle');if(bs)bs.childNodes[0].textContent='Comprar este item ';document.getElementById('paywall').classList.add('show');document.getElementById('overlay').classList.add('show')}

async function applyCouponPreview(){
 const item=state.current,code=(document.getElementById('couponCode')?.value||'').trim();const feedback=document.getElementById('couponFeedback'),btn=document.getElementById('applyCoupon');
 if(!code){if(feedback){feedback.style.display='block';feedback.textContent='Digite um cupom.'}return}if(!mivUser||!mivSupabase){pendingAuthAction={type:'paywall',itemId:item?.id};closePaywall();openAuth('login');toast('Entre na sua conta para aplicar o cupom.');return}
 try{if(btn){btn.disabled=true;btn.textContent='Validando...'}const {data:sessionData,error}=await mivSupabase.auth.getSession();if(error)throw error;const token=sessionData?.session?.access_token;if(!token)throw new Error('Sessão expirada. Entre novamente.');const r=await fetch('/api/validate-coupon',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({item_id:normalizeAccessItemId(item.id),coupon_code:code})});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||'Cupom inválido.');const money=v=>Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});document.getElementById('singlePrice').textContent=money(data.amount);if(feedback){feedback.style.display='block';feedback.innerHTML=`<strong style="color:#18864b">Cupom ${data.code} aplicado ✓</strong><br><span style="text-decoration:line-through">${money(data.original)}</span> · desconto ${money(data.discount)} · <strong>Total ${money(data.amount)}</strong>`}const buy=document.getElementById('buySingle');if(buy)buy.childNodes[0].textContent=data.free_unlock?'Liberar com cupom ':'Comprar por ';}
 catch(err){if(feedback){feedback.style.display='block';feedback.innerHTML=`<strong style="color:#b42318">${err.message||'Cupom inválido.'}</strong>`}document.getElementById('singlePrice').textContent=item.price||'Plano Pro';}
 finally{if(btn){btn.disabled=false;btn.textContent='Aplicar'}}
}
async function startMercadoPagoSinglePurchase(){
 const item=state.current;
 if(!item)return;
 if(!mivUser||!mivSupabase){pendingAuthAction={type:'paywall',itemId:item?.id};closePaywall();openAuth('login');toast('Entre na sua conta para comprar.');return}
 if(!window.MivPrivacy||!await window.MivPrivacy.ensureTerms())return;
 const btn=document.getElementById('buySingle');const old=btn?.innerHTML;
 try{
  if(btn){btn.disabled=true;btn.textContent='Abrindo Mercado Pago...'}
  const {data:sessionData,error:sessionError}=await mivSupabase.auth.getSession();
  if(sessionError)throw sessionError;const token=sessionData?.session?.access_token;if(!token)throw new Error('Sessão expirada. Entre novamente.');
  const r=await fetch('/api/create-mercadopago-preference',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({item_id:normalizeAccessItemId(item.id),coupon_code:(document.getElementById('couponCode')?.value||'').trim(),analytics_context:window.MivAnalytics?.context()})});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(data.error||'Não foi possível abrir o pagamento.');
  if(data.free_unlock){closePaywall();toast('Cupom de 100% aplicado. Item liberado!');await loadAccessFromSupabase();renderTracks();maybeRenderCentral();return}if(!data.checkout_url)throw new Error('URL do checkout não recebida.');
  if(Number.isInteger(item.price_cents)&&Math.round(data.amount*100)!==item.price_cents&&!confirm('O valor final confirmado pelo servidor é '+new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(data.amount)+'. Deseja continuar no Mercado Pago?')){if(btn){btn.disabled=false;btn.innerHTML=old;}return;}
  window.location.href=data.checkout_url;
 }catch(err){console.error('[MIV checkout]',err);toast(err.message||'Não foi possível abrir o Mercado Pago.');if(btn){btn.disabled=false;btn.innerHTML=old||'Comprar este item'}}
}
function closePaywall(){document.getElementById('paywall').classList.remove('show');if(!document.getElementById('mark').classList.contains('open'))document.getElementById('overlay').classList.remove('show')}
const analysisSubDescriptions={
 'Estrutura Ideal do Negócio':'Faça uma auditoria aqui e descubra como deve ser a estrutura ideal para o seu negócio.',
 'Equipe & Organização Ideal':'Faça uma auditoria aqui e descubra como deve ser a organização certa da sua equipe.',
 'Processos & Produtividade':'Faça uma auditoria aqui e descubra como devem ser feitos corretamente os processos no seu negócio.',
 'Tecnologia, IA & Automação':'Faça uma auditoria aqui e descubra onde tecnologia, IA e automação podem economizar tempo e reduzir falhas.',
 'Modelo de Gestão':'Faça uma auditoria aqui e descubra como sua rotina de gestão pode ficar mais clara, simples e eficiente.',
 'Capacidade & Gargalos':'Faça uma auditoria aqui e descubra o que está travando crescimento, entrega ou atendimento.',
 'Identidade & Apresentação da Marca':'Faça uma auditoria aqui e descubra se sua marca transmite profissionalismo e confiança.',
 'Posicionamento & Diferenciação':'Faça uma auditoria aqui e descubra como sua empresa pode ser lembrada pelo motivo certo.',
 'Autoridade, Confiança & Reputação':'Faça uma auditoria aqui e descubra como aumentar confiança antes da pessoa comprar.',
 'Mercado, Oportunidades & Validação':'Faça uma auditoria aqui e descubra oportunidades reais antes de investir energia no caminho errado.',
 'Público & Comportamento':'Faça uma auditoria aqui e descubra quem é seu público e como ele decide comprar.',
 'Concorrência & Benchmarking':'Faça uma auditoria aqui e descubra o que observar nos concorrentes sem copiar literalmente.',
 'O que Posso Vender?':'Faça uma auditoria aqui e descubra quais ofertas fazem mais sentido para o seu momento.',
 'Portfólio Estratégico & Performance':'Faça uma auditoria aqui e descubra quais produtos ou serviços merecem prioridade.',
 'Validação Individual de Produto/Serviço':'Faça uma auditoria aqui e descubra se uma oferta específica tem clareza, demanda e potencial.',
 'Preço, Valor & Oferta':'Faça uma auditoria aqui e descubra se seu preço e sua oferta comunicam valor suficiente.',
 'Presença Física Ideal':'Faça uma auditoria aqui e descubra como seu espaço físico pode passar mais confiança.',
 'Presença Digital Ideal':'Faça uma auditoria aqui e descubra onde sua empresa precisa aparecer melhor no digital.',
 'Integração Físico + Digital / Omnichannel':'Faça uma auditoria aqui e descubra se seus canais físicos e digitais trabalham juntos.',
 'Estratégia de Divulgação':'Faça uma auditoria aqui e descubra como divulgar com mais foco e menos tentativa solta.',
 'Conteúdo & Comunicação':'Faça uma auditoria aqui e descubra que tipo de conteúdo sua empresa deveria publicar.',
 'Orgânico & Descoberta':'Faça uma auditoria aqui e descubra como ser encontrado sem depender só de anúncios.',
 'Tráfego Pago':'Faça uma auditoria aqui e descubra se anúncios fazem sentido e o que precisa estar pronto antes.',
 'Campanhas & Criativos':'Faça uma auditoria aqui e descubra como criar campanhas com tema, oferta e mensagem mais fortes.',
 'Mensuração & Otimização':'Faça uma auditoria aqui e descubra quais números acompanhar para melhorar resultado.',
 'Funil & Processo Comercial':'Faça uma auditoria aqui e descubra como transformar interesse em venda com mais organização.',
 'Atendimento, Argumentação & Conversão':'Faça uma auditoria aqui e descubra como melhorar atendimento, argumentos e fechamento.',
 'CRM & Gestão Comercial':'Faça uma auditoria aqui e descubra como organizar contatos, retornos e oportunidades.',
 'Equipe & Performance Comercial':'Faça uma auditoria aqui e descubra como sua equipe pode vender com mais padrão e clareza.',
 'Jornada do Cliente':'Faça uma auditoria aqui e descubra como melhorar cada etapa da experiência do cliente.',
 'Experiência & Branding na Prática':'Faça uma auditoria aqui e descubra se a experiência entregue combina com a promessa da marca.',
 'Satisfação & Pós-venda':'Faça uma auditoria aqui e descubra como acompanhar clientes depois da compra.',
 'Fidelização, Retenção & Recompra':'Faça uma auditoria aqui e descubra como fazer clientes voltarem mais vezes.',
 'Indicação & Advocacia da Marca':'Faça uma auditoria aqui e descubra como transformar clientes satisfeitos em indicação.',
 'Gestão Financeira & Rentabilidade':'Faça uma auditoria aqui e descubra se o negócio está crescendo com saúde financeira.',
 'Indicadores, Metas & Planejamento':'Faça uma auditoria aqui e descubra quais metas e indicadores devem guiar suas decisões.',
 'Gestão de Marketing':'Faça uma auditoria aqui e descubra como organizar marketing com rotina, prioridade e resultado.',
 'Gestão de Redes & Conteúdo':'Faça uma auditoria aqui e descubra como manter redes sociais com consistência e propósito.',
 'Gestão Comercial':'Faça uma auditoria aqui e descubra como acompanhar vendas, atendimento e follow-up.',
 'Gestão de Pessoas':'Faça uma auditoria aqui e descubra como organizar melhor funções, responsabilidades e evolução da equipe.',
 'Riscos & Capacidade':'Faça uma auditoria aqui e descubra riscos operacionais antes que eles prejudiquem crescimento.',
 'Plano de Evolução Contínua':'Faça uma auditoria aqui e descubra o próximo plano de melhoria para evoluir sem se perder.'
};
function analysisSubDescription(name){return analysisSubDescriptions[name]||`Faça uma auditoria aqui e descubra como melhorar ${String(name||'este ponto').toLowerCase()} no seu negócio.`}
function renderAnalyses(){window.MivEvolution?.render();bindAnalysisFav();document.querySelectorAll('[data-analysis]').forEach(b=>b.onclick=()=>startAnalysis(b.dataset.analysis))}
function bindAnalysisFav(){document.querySelectorAll('[data-analysis-fav]').forEach(b=>b.onclick=async()=>{const id=b.dataset.analysisFav;const adding=!state.analysisFav.includes(id);state.analysisFav=adding?[...state.analysisFav,id]:state.analysisFav.filter(x=>x!==id);save();renderAnalyses();toast(adding?'Análise salva para fazer depois':'Análise removida dos favoritos');if(mivUser&&mivSupabase){try{await persistFavorite('analysis',id,adding)}catch(err){console.error('[MIV analysis favorite]',err);toast('Favorito alterado aqui, mas não sincronizou.')}}})}

function analysisProfileNotice(){
 const pct=companyProfileCompletion();
 const done=pct>=100;
 return `<div class="profileNotice analysisProfileNotice ${done?'complete':''}"><div><span class="eyebrow">ANTES DE ANALISAR</span><strong>Perfil empresarial ${pct}% preenchido</strong><p>${done?'Perfil completo. A análise já pode usar o contexto da empresa para orientar melhor as prioridades.':'Quanto mais informações da empresa estiverem completas, mais precisa ficará a análise.'}</p></div><button class="outline" data-analysis-profile>${done?'Rever / atualizar perfil':'Completar perfil'} →</button></div>`;
}
function specialistOpinion(areaTitle,score){
 let msg=score>=75?'Seu cenário já tem uma base relativamente organizada. Priorize os poucos pontos de maior impacto antes de abrir novas frentes.':score>=45?'Há uma base funcionando, mas existem gargalos suficientes para dispersar resultado. Priorize correções estruturais antes de ampliar investimento.':'Há sinais de que a prioridade deve ser organização básica e clareza antes de buscar crescimento acelerado.';
 return `<div class="specialistView"><span class="eyebrow">VISÃO DOS ESPECIALISTAS</span><h3>O que priorizar agora</h3><p>${msg}</p><div class="specialistPriority"><strong>1.</strong><span>Resolva primeiro os itens marcados como prioridade alta.</span></div><div class="specialistPriority"><strong>2.</strong><span>Complete os pontos estruturais que afetam várias áreas ao mesmo tempo.</span></div><div class="specialistPriority"><strong>3.</strong><span>Depois avance para otimização e crescimento.</span></div><p class="specialistHuman">Essa seção será refinada com a metodologia da MivCast e, quando necessário, contexto humano/especialista para deixar a recomendação menos genérica.</p></div>`;
}


function analysisQuestions(id,sub=''){
 const common=[
  'Qual é hoje a principal dificuldade que você percebe nesta área?',
  'O que você já tentou fazer para melhorar isso?',
  'Qual resultado você gostaria de alcançar?',
  'Existe alguma limitação de equipe, tempo, orçamento ou capacidade que devemos considerar?'
 ];
 const map={
  empresa:['Como sua empresa está organizada hoje?','Quais atividades mais geram retrabalho ou atraso?','As responsabilidades da equipe estão bem definidas?','Qual é hoje o maior gargalo operacional?'],
  marca:['Como você acredita que o público percebe sua marca hoje?','Quais diferenciais gostaria que fossem mais reconhecidos?','Sua comunicação é consistente nos principais pontos de contato?','Existe algum concorrente cuja percepção de marca você considera mais forte?'],
  mercado:['Quem é seu principal público atualmente?','Quais concorrentes você acompanha?','Que mudanças no mercado mais afetam seu negócio?','Existe alguma oportunidade que acredita estar deixando passar?'],
  oferta:['Quais produtos ou serviços mais vendem?','Quais têm melhor margem ou potencial?','Existe algo que você oferece mas quase não vende?','Como você define preços e condições atualmente?'],
  presenca:['Quais canais físicos e digitais você usa hoje?','Onde os clientes normalmente conhecem sua empresa?','Qual canal está mais desorganizado ou incompleto?','Seu físico e digital funcionam de forma integrada?'],
  marketing:['Quais ações de marketing você faz atualmente?','Quais canais mais geram resultado?','Você acompanha métricas e origem dos clientes?','Qual é sua maior dificuldade para gerar demanda?'],
  vendas:['Como funciona hoje o processo do primeiro contato até a venda?','Onde você mais perde oportunidades?','Existe follow-up e controle de leads?','Sua equipe usa algum padrão de atendimento ou argumentação?'],
  clientes:['Como você acompanha a experiência do cliente após a compra?','Existe processo de pós-venda?','Você estimula recompra, fidelização ou indicação?','Quais reclamações ou elogios aparecem com mais frequência?'],
  gestao:['Quais indicadores você acompanha hoje?','Existe planejamento de metas e prioridades?','Quais áreas mais consomem tempo ou dinheiro sem retorno claro?','O que mais dificulta a evolução da empresa atualmente?']
 };
 if(sub)return [`Sobre "${sub}", qual é a principal dificuldade hoje?`,`O que você já tentou fazer especificamente nesse ponto?`,`Como gostaria que esse ponto funcionasse?`,common[3]];
 return map[id]||common;
}
function analysisKey(id,sub=''){return 'mivAnalysis:'+id+':'+sub}
function getAnalysisData(id,sub=''){try{return JSON.parse(localStorage.getItem(analysisKey(id,sub))||'{}')}catch(e){return{}}}
function saveAnalysisData(id,sub,data){localStorage.setItem(analysisKey(id,sub),JSON.stringify(data));persistProgress('analysis',id+':'+sub,data)}
const analysisDepthPoints={
 'Estrutura Ideal do Negócio':['Clareza de modelo de negócio','Prioridades por área','Oferta principal definida','Canais mais importantes','Rotina de acompanhamento','Pontos que dependem de dono, equipe ou processo'],
 'Equipe & Organização Ideal':['Funções e responsabilidades','Comunicação interna','Treinamento recorrente','Capacidade atual','Gargalos de execução','Indicadores por equipe'],
 'Processos & Produtividade':['Etapas repetitivas','Retrabalho','Prazos e responsáveis','Ferramentas usadas','Automação possível','Ponto onde o cliente espera mais'],
 'Tecnologia, IA & Automação':['Sistemas atuais','Dados que podem ser centralizados','Tarefas que podem virar automação','Uso de IA com contexto','Riscos de depender de processo manual','Próxima automação de maior impacto'],
 'Identidade & Apresentação da Marca':['Percepção desejada','Consistência visual','Tom de voz','Fotografia e vídeo','Materiais comerciais','Coerência físico/digital'],
 'Posicionamento & Diferenciação':['Promessa central','Diferencial real','Provas disponíveis','Território não ocupado','Concorrentes que dominam percepção','Mensagem que precisa ser testada'],
 'Autoridade, Confiança & Reputação':['Provas legítimas','Avaliações','Cases ou portfólio','Presença de especialistas','Resposta a dúvidas','Reputação em canais de busca'],
 'Mercado, Oportunidades & Validação':['Demanda percebida','Tendências do nicho','Oportunidades locais','Barreiras de compra','Validação de oferta','Riscos antes de investir'],
 'Público & Comportamento':['Perfil de cliente ideal','Nível de consciência','Motivos de compra','Objeções','Canais usados','Momento de decisão'],
 'Concorrência & Benchmarking':['Concorrentes diretos','Alternativas indiretas','O que cada concorrente domina','O que aprender','O que não copiar','Território livre'],
 'O que Posso Vender?':['Produto principal','Serviço complementar','Pacotes','Recorrência','Oferta de entrada','Oferta premium'],
 'Portfólio Estratégico & Performance':['Itens que vendem mais','Itens com melhor margem','Itens que atraem cliente','Itens que geram recompra','Itens que confundem o cliente','Ordem de exposição'],
 'Validação Individual de Produto/Serviço':['Problema resolvido','Público específico','Preço aceitável','Prova necessária','Canal ideal','Critério de manter, ajustar ou remover'],
 'Preço, Valor & Oferta':['Custo e margem','Valor percebido','Comparação com mercado','Condições de pagamento','Desconto sustentável','Argumentos de valor'],
 'Presença Física Ideal':['Fachada','Vitrine','Circulação','Sensorial','Atendimento','Integração com digital'],
 'Presença Digital Ideal':['Site','Instagram','WhatsApp','Google','Provas','Caminho de conversão'],
 'Integração Físico + Digital / Omnichannel':['Loja para WhatsApp','WhatsApp para compra','QR Codes','Retirada e entrega','Histórico do cliente','Mensuração de origem'],
 'Estratégia de Divulgação':['Objetivo da campanha','Público','Canal','Mensagem','Orçamento','Métrica'],
 'Conteúdo & Comunicação':['Educação','Autoridade','Prova','Relacionamento','Venda','Bastidores'],
 'Orgânico & Descoberta':['SEO','Google','Redes sociais','Indicação','Comunidades','Conteúdo evergreen'],
 'Tráfego Pago':['Oferta pronta','Página de destino','Público','Criativo','Verba','Métrica de conversão'],
 'Campanhas & Criativos':['Tema','Canal','Criativo','CTA','Antecedência','Resultado esperado'],
 'Mensuração & Otimização':['Origem dos leads','Conversão por canal','Custo por oportunidade','Taxa de fechamento','Recompra','Ajustes por evidência']
};
function detailedAnalysisPoints(basePoints,sub){const extra=analysisDepthPoints[sub]||[];return [...basePoints,...extra.filter(x=>!basePoints.includes(x))]}
function analysisPointGuidance(point,id='',sub=''){
 const p=String(point||'').toLowerCase();
 if(p.includes('cta'))return 'Veja se a pessoa entende claramente o que deve fazer agora: chamar, agendar, comprar, pedir orçamento, enviar dados ou escolher uma opção.';
 if(p.includes('preço')||p.includes('valor'))return 'Compare se o preço está explicado pelo valor entregue, pela confiança transmitida e pelas condições oferecidas.';
 if(p.includes('cliente')||p.includes('público'))return 'Pense em quem compra de verdade, o que essa pessoa valoriza, quais dúvidas ela tem e o que faz ela escolher ou desistir.';
 if(p.includes('concorr'))return 'Observe referências e concorrentes para entender o que eles fazem bem, o que você pode adaptar e o que não deve copiar.';
 if(p.includes('equipe'))return 'Veja se as pessoas sabem suas funções, entendem a promessa da empresa e conseguem manter um padrão de atendimento.';
 if(p.includes('canal')||p.includes('instagram')||p.includes('whatsapp')||p.includes('google')||p.includes('site'))return 'Confira se esse canal está atualizado, coerente com a marca e facilita o próximo passo do cliente.';
 if(p.includes('oferta')||p.includes('produto')||p.includes('serviço'))return 'Avalie se a oferta está clara, desejável, fácil de entender e conectada ao problema que o cliente quer resolver.';
 if(p.includes('processo')||p.includes('produtividade'))return 'Veja se existe um jeito definido de executar, acompanhar responsáveis e reduzir retrabalho no dia a dia.';
 if(p.includes('marca')||p.includes('identidade')||p.includes('posicionamento'))return 'Analise se a empresa parece profissional, coerente e fácil de reconhecer nos materiais, canais e atendimento.';
 if(p.includes('venda')||p.includes('comercial')||p.includes('funil'))return 'Revise como a oportunidade entra, como é atendida, como recebe proposta e como chega ao fechamento.';
 if(p.includes('conteúdo')||p.includes('campanha')||p.includes('divulgação'))return 'Veja se existe objetivo, público, mensagem, canal e uma forma simples de medir se a ação funcionou.';
 if(p.includes('gestão')||p.includes('indicador')||p.includes('meta'))return 'Confira se existe acompanhamento simples para decidir com base em dados, prioridade e resultado, não só no improviso.';
 return `Pense em como este ponto aparece hoje na sua empresa e se ele ajuda ou atrapalha o objetivo desta análise${sub?` em ${sub}`:''}.`;
}
function analysisSpecialistView(score,priorities){
 let intro=score>=75
  ?'A base desta área está relativamente organizada. Agora vale concentrar energia nos poucos pontos que ainda limitam o resultado.'
  :score>=45
   ?'Existem pontos funcionando, mas alguns gargalos ainda podem estar dispersando resultado. Corrija primeiro o que afeta mais de uma etapa.'
   :'Neste momento, a prioridade deve ser organizar os fundamentos desta área antes de avançar para otimizações mais complexas.';
 return `<div class="specialistView"><span class="eyebrow">VISÃO DOS ESPECIALISTAS</span><h3>O que priorizar agora</h3><p>${intro}</p>${priorities.length?priorities.map((x,i)=>`<div class="specialistPriority"><strong>${i+1}</strong><span>${x}</span></div>`).join(''):'<div class="specialistPriority"><strong>1</strong><span>Consolide os pontos avaliados e avance para otimizações de maior impacto.</span></div>'}<p class="specialistHuman">Esta orientação representa a metodologia da MivCast aplicada às informações fornecidas. Ela não significa que houve revisão humana individual nesta etapa.</p></div>`;
}
function toggleAnalysisFavorite(id){
 const adding=!state.analysisFav.includes(id);state.analysisFav=adding?[...state.analysisFav,id]:state.analysisFav.filter(x=>x!==id);
 save();if(mivUser&&mivSupabase)persistFavorite('analysis',id,adding).catch(err=>console.warn('[MIV analysis favorite]',err));
 if(state.route==='home')renderAnalyses();
 if(state.route==='detail')document.getElementById('favBtn').textContent=state.analysisFav.includes(id)?'♥ Salvo':'♡ Salvar';
 toast(state.analysisFav.includes(id)?'Análise salva na Minha Central':'Análise removida dos favoritos');
}
function renderAnalysisDetail(id,sub=''){
 const a=analyses.find(x=>x[0]===id);
 if(!a)return;
 const data=getAnalysisData(id,sub),basePoints=sub?[sub]:a[4],points=detailedAnalysisPoints(basePoints,sub),qs=analysisQuestions(id,sub),body=document.getElementById('detailBody');
 body.innerHTML=`${analysisProfileNotice()}
 <span class="eyebrow">ANÁLISE EMPRESARIAL</span><h2>${sub||a[2]}</h2><p>Responda as perguntas específicas desta análise. Elas serão combinadas com as informações já salvas sobre sua empresa.</p>
 <div class="analysisBrief">${qs.map((q,i)=>`<label>${q}<textarea data-analysis-answer="${i}" placeholder="Digite sua resposta...">${data['q'+i]||''}</textarea></label>`).join('')}</div>
 <h3>Checklist da análise</h3><div class="analysisChecklist">${points.map((p,i)=>{const v=data['s'+i]||'',guidance=analysisPointGuidance(p,id,sub);return `<div class="channelCheckItem status-${v||'pending'}" data-analysis-row="${i}"><div class="channelCheckText"><strong>${plainChecklistTitle(p)}</strong><p>${guidance}</p></div><div class="channelStates">${checklistStateButtons(v,'data-analysis-status')}</div><div class="pointActions"><button class="paidAction" data-analysis-suggest>🔒 Sugestão para este ponto</button><button class="paidAction" data-analysis-mark>🔒 Perguntar ao MARK.IA</button></div><div class="pointOutput"></div></div>`}).join('')}</div>
 <div class="channelReportActions"><button class="primary" id="analysisGenerate">Gerar análise</button><button class="outline" id="analysisPrint">Imprimir</button></div><div id="analysisResult"></div>`;

 document.querySelector('[data-analysis-profile]')?.addEventListener('click',goCompanyProfile);
 document.querySelectorAll('[data-analysis-answer]').forEach(el=>el.addEventListener('change',()=>{const d=getAnalysisData(id,sub);d['q'+el.dataset.analysisAnswer]=el.value;saveAnalysisData(id,sub,d)}));
 document.querySelectorAll('[data-analysis-status]').forEach(btn=>btn.addEventListener('click',()=>{const row=btn.closest('[data-analysis-row]'),d=getAnalysisData(id,sub);d['s'+row.dataset.analysisRow]=btn.dataset.analysisStatus;saveAnalysisData(id,sub,d);renderAnalysisDetail(id,sub)}));
 document.querySelectorAll('[data-analysis-suggest]').forEach((btn,i)=>btn.addEventListener('click',()=>{if(!window.MivDiagnosis?.markAllowed()){openPlanPaywall('MARK.IA nas análises: Premium');return}const row=btn.closest('.channelCheckItem');renderPointSuggestion(row,points[i],'Considere este ponto com base na realidade, objetivo e contexto atual da empresa.','ponto da análise')}));
 document.querySelectorAll('[data-analysis-mark]').forEach((btn,i)=>btn.addEventListener('click',()=>{if(!window.MivDiagnosis?.markAllowed()){openPlanPaywall('MARK.IA nas análises: Premium');return}askMarkAboutPoint(points[i],'Quero entender melhor este ponto dentro desta análise.')}));
 document.getElementById('analysisGenerate')?.addEventListener('click',async()=>{
   const d=getAnalysisData(id,sub),vals=points.map((_,i)=>d['s'+i]).filter(Boolean),score=progressFromValues(points.length,vals);
   const localPriorities=points.filter((_,i)=>d['s'+i]==='improve').slice(0,5);
   const answers=qs.map((question,i)=>({question,answer:d['q'+i]||''})),checklist=points.map((point,i)=>({point,status:d['s'+i]||'pending'}));
   const box=document.getElementById('analysisResult');
   const canUseAnalysisAi=window.MivDiagnosis?.markAllowed()===true;
   box.innerHTML=canUseAnalysisAi
    ?`<div class="analysisResultCard"><span class="eyebrow">RESULTADO DA ANÁLISE</span><h3>${score}% de adequação inicial</h3><p>Interpretando respostas, checklist, Perfil da Empresa e metodologia cadastrada no MARK.IA...</p><div class="analysisAiLoading">● ● ● Gerando interpretação inteligente</div></div>`
    :`<div class="analysisResultCard"><span class="eyebrow">RESULTADO INICIAL GRATUITO</span><h3>${score}% de adequação inicial</h3><p>Seu resultado básico foi calculado pelo checklist. A interpretação contextual depende de um plano com MARK.IA nas análises, como o Premium.</p></div>`;
   let ai=null;
   try{
     if(canUseAnalysisAi&&mivUser&&mivSupabase){
       const {data:sessionData,error}=await mivSupabase.auth.getSession();if(error)throw error;const token=sessionData?.session?.access_token;if(!token)throw new Error('Sessão expirada');
       const r=await fetch('/api/analysis-ai',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({analysis_id:id,analysis_title:a[2],sub,score,answers,checklist})});
       const out=await r.json().catch(()=>({}));if(!r.ok)throw new Error(out.error||'Falha na interpretação inteligente');ai=out.analysis||null;
     }
   }catch(err){console.warn('[MIV analysis-ai]',err);}
   const priorities=(ai?.priorities?.length?ai.priorities:localPriorities).slice(0,5);
   const list=(title,arr)=>Array.isArray(arr)&&arr.length?`<section class="analysisAiSection"><span class="eyebrow">${title}</span>${arr.map((x,i)=>`<div class="analysisAiLine"><strong>${i+1}</strong><span>${x}</span></div>`).join('')}</section>`:'';
   box.innerHTML=`<div class="analysisResultCard"><span class="eyebrow">${canUseAnalysisAi?'RESULTADO DA ANÁLISE':'RESULTADO INICIAL GRATUITO'}</span><h3>${score}% de adequação inicial</h3><p>${ai?.score_interpretation||(canUseAnalysisAi?'Este resultado combina suas respostas específicas com o Perfil da Empresa.':'Este resultado básico foi calculado a partir do checklist preenchido.')}</p>${ai?.summary?`<section class="analysisAiSummary"><span class="eyebrow">LEITURA DO CENÁRIO</span><p>${ai.summary}</p></section>`:''}${list('O QUE ANALISAMOS',ai?.what_we_analyzed)}${list('O QUE ENCONTRAMOS',ai?.what_we_found)}${list('FATOS INFORMADOS',ai?.facts)}${list('SINAIS OBSERVADOS',ai?.signals)}${list('HIPÓTESES',ai?.hypotheses)}${list('O QUE ISSO REVELA',ai?.what_it_reveals)}${list('PONTOS FORTES',ai?.strengths)}${list('GARGALOS IDENTIFICADOS',ai?.bottlenecks)}${priorities.length?`<section class="analysisAiSection"><span class="eyebrow">PRIORIDADES</span><div class="analysisPriorities">${priorities.map((x,i)=>`<div><strong>${i+1}</strong><span>${x}</span></div>`).join('')}</div></section>`:'<p>Nenhum ponto prioritário foi identificado nesta etapa.</p>'}${list('DECISÃO RECOMENDADA',ai?.recommended_decision)}${list('PRÓXIMOS PASSOS',ai?.next_steps)}${list('NÃO FAÇA AGORA',ai?.do_not_do_now)}${list('PLANO DE AÇÃO',ai?.action_plan)}${list('REVISAR EM',ai?.review_in)}${list('PONTOS DE ATENÇÃO',ai?.watchouts)}${canUseAnalysisAi?(!ai?analysisSpecialistView(score,priorities):'<p class="specialistHuman">Interpretação gerada pelo MARK.IA com a metodologia cadastrada e os dados fornecidos. Não representa revisão humana individual.</p>'):`<div class="specialistView"><span class="eyebrow">ANÁLISE COMPLETA</span><h3>Desbloqueie a interpretação contextual</h3><p>O acesso ao MARK nas análises usa Perfil da Empresa, respostas e metodologia do MARK.IA para gerar leitura completa e prioridades personalizadas.</p><button class="primary" data-analysis-upgrade>Ver planos</button></div>`}<button class="outline" onclick="window.print()">Imprimir relatório</button></div>`;
   document.querySelector('[data-analysis-upgrade]')?.addEventListener('click',()=>openPlanPaywall('Análises completas com MARK.IA'));
   addReport({name:`Relatório · ${sub?`${a[2]} · ${sub}`:a[2]}`,date:new Date().toLocaleDateString('pt-BR'),status:'Concluído',meta:{type:'analysis',analysisId:id,sub,score,answers,checklist,priorities,ai}});
 });
 document.getElementById('analysisPrint')?.addEventListener('click',()=>window.print());
}
function openAnalysisDetail(id,sub=''){
 const a=analyses.find(x=>x[0]===id);if(!a)return;
 state.current=null;
 document.getElementById('detailVisual').style.backgroundImage=`url('${imgs.analytics}')`;
 document.getElementById('detailCat').textContent='ANÁLISES EMPRESARIAIS';
 document.getElementById('detailTitle').textContent=sub?`${a[2]} · ${sub}`:a[2];
 document.getElementById('detailDesc').textContent='Faça uma análise guiada, combine o Perfil da Empresa com perguntas específicas e receba prioridades e recomendações.';
 document.getElementById('favBtn').textContent=state.analysisFav.includes(id)?'♥ Salvo':'♡ Salvar';
 document.getElementById('favBtn').onclick=()=>toggleAnalysisFavorite(id);
 document.getElementById('useBtn').textContent='Gerar análise';
 document.getElementById('useBtn').onclick=()=>document.getElementById('analysisGenerate')?.click();
 renderAnalysisDetail(id,sub);
 document.getElementById('related').innerHTML=`<div class="relatedItem"><strong>Perfil da Empresa</strong><span>Complete apenas se quiser aumentar ainda mais a precisão.</span></div><div class="relatedItem"><strong>Perguntas específicas</strong><span>Cada área pede informações próprias antes de gerar o resultado.</span></div>`;
 route('detail');
}

function startAnalysis(id,sub=''){if(id==='completa'){if(state.route!=='analises')route('analises');window.MivEvolution?.openComplete();return}openAnalysisDetail(id,sub)}

const testimonialExamples=[
 ['Clínica de estética','Marketing','O calendário deixou minhas campanhas menos improvisadas e me ajudou a planejar datas com objetivo, público e canal.','Calendário inteligente'],
 ['Loja de roupas','Vendas','O card de ticket médio me fez enxergar combos, segunda peça e benefício progressivo sem depender só de desconto.','Ticket médio'],
 ['Consultório odontológico','Marca','O branding digital mostrou que meu site, Instagram e WhatsApp não pareciam a mesma clínica. Ficou muito claro o que ajustar.','Branding digital'],
 ['Restaurante delivery','Marketing','A parte de Google e WhatsApp ajudou a organizar fotos, avaliações, cardápio e atendimento para transformar busca em pedido.','Canais'],
 ['Academia','Gestão','As análises deram uma visão mais prática dos gargalos de equipe, recorrência e retenção de alunos.','Análises'],
 ['Advocacia empresarial','Marca','O checklist de autoridade e reputação digital ajudou a deixar a comunicação mais sóbria e confiável.','Autoridade'],
 ['Pet shop','Vendas','O card de fidelização abriu ideias simples de recompra, lembrete e indicação para clientes recorrentes.','Fidelização'],
 ['Padaria','Marketing','O marketing local conectou vitrine, fluxo de pessoas, Google e campanhas do bairro em uma lógica só.','Marketing local'],
 ['Escola de idiomas','Gestão','A Central ficou útil para salvar ideias, relatórios e pontos que eu queria revisar depois com calma.','Minha Central'],
 ['Imobiliária','Vendas','O follow-up ficou muito mais organizado por estágio, responsável e próxima ação.','Follow-up'],
 ['Salão de beleza','Marketing','O Instagram saiu de “postar qualquer coisa” para educação, prova, relacionamento e venda.','Instagram'],
 ['Software house','Gestão','A análise de tecnologia, processos e produtividade ajudou a separar problema técnico de problema de gestão.','Análise empresarial'],
 ['Loja de móveis','Marca','A identidade aplicada ao marketing mostrou onde a marca precisava aparecer melhor: vitrine, preço, fotos e proposta.','Identidade visual'],
 ['Hamburgueria','Vendas','O montador de oferta ajudou a pensar combos, adicionais, entrega e margem antes da campanha.','Oferta'],
 ['Clínica médica','Marketing','O sistema deixou mais evidente quais informações precisavam estar no Google e no site para gerar confiança.','Google e site'],
 ['Contabilidade','Marca','A diferenciação competitiva ajudou a parar de falar só “atendimento personalizado” e pensar em prova e processo.','Diferenciação'],
 ['Barbearia','Marketing','A comunicação física ganhou importância: fachada, vitrine, aroma, música e experiência começaram a fazer parte do plano.','Branding físico'],
 ['Loja de cosméticos','Vendas','Os brindes passaram a ter objetivo: lançamento, recompra, VIP e indicação, sem virar custo solto.','Brindes'],
 ['Corretor de seguros','Vendas','O WhatsApp ficou mais consultivo, com perguntas, objeções e retorno planejado.','Script de WhatsApp'],
 ['Cafeteria','Marketing','Gostei de enxergar datas, lançamentos e ações locais junto com posts e campanhas.','Calendário'],
 ['Fisioterapeuta','Marca','O posicionamento ficou mais claro para não parecer genérico em um mercado cheio de opções parecidas.','Posicionamento'],
 ['Boutique','Marketing','A parte de conteúdo me ajudou a separar vitrine, prova social, bastidores e venda.','Conteúdo'],
 ['Construtora','Marca','O card de prova e reputação mostrou que portfólio, fotos e apresentação comercial precisavam conversar melhor.','Marca'],
 ['Marmitaria','Vendas','Compreendi melhor como organizar recompra semanal, assinatura e relacionamento com cliente recorrente.','Recorrência'],
 ['Designer freelancer','Gestão','O sistema ajudou a transformar diagnóstico em prioridade e não em uma lista infinita de coisas soltas.','Prioridades'],
 ['Ótica','Marketing','O marketing local destacou Google, avaliações, vitrine, fluxo e parcerias do entorno.','Marketing local'],
 ['Escola infantil','Marca','A comunicação ficou mais coerente entre confiança, acolhimento, prova e rotina.','Branding digital'],
 ['Oficina mecânica','Vendas','O follow-up de orçamento virou processo, com motivo de perda e valor potencial.','Follow-up'],
 ['Nutricionista','Marketing','As ideias de conteúdo ficaram mais conectadas com dúvidas reais dos pacientes.','Conteúdo e autoridade'],
 ['Arquiteta','Marca','A identidade visual aplicada mostrou como proposta, portfólio, Instagram e apresentação precisam ter o mesmo nível.','Identidade'],
 ['Loja de presentes','Vendas','O card de oferta ajudou a montar kits e benefícios por ocasião sem bagunçar preço.','Oferta'],
 ['Psicóloga','Marca','A parte de reputação e tom de voz ajudou a equilibrar autoridade com cuidado.','Tom de voz'],
 ['Pizzaria','Marketing','A integração loja, WhatsApp e Instagram ficou muito mais fácil de visualizar.','Canais'],
 ['Curso livre','Gestão','O Aprenda & Aplique virou uma área boa para estudar e transformar em ação com o MARK.','Aprenda & Aplique'],
 ['Energia solar','Vendas','O script de WhatsApp ajudou a diagnosticar necessidade antes de apresentar proposta.','WhatsApp'],
 ['Supermercado','Marketing','Datas, campanhas, lançamentos e ações de relacionamento ficaram mais fáceis de organizar.','Calendário'],
 ['Estúdio de pilates','Clientes','O pós-venda e a reativação ficaram mais claros para alunos inativos.','Clientes'],
 ['Fotógrafa','Marketing','A direção fotográfica e o estilo visual entraram como parte real da estratégia.','Identidade aplicada'],
 ['Auto elétrica','Marca','O Google Perfil da Empresa apareceu como prioridade para descoberta local e confiança.','Google'],
 ['Doceria','Vendas','O ticket médio ajudou a pensar kits, segunda compra, encomendas e datas especiais.','Ticket'],
 ['Mentor de carreira','Marca','A diferenciação ficou menos abstrata e mais ligada a método, prova e entrega.','Diferenciação'],
 ['Loja de calçados','Marketing','A vitrine, os best-sellers e o WhatsApp passaram a trabalhar juntos.','Marketing físico'],
 ['Produtora de vídeo','Gestão','As análises ajudaram a enxergar capacidade, gargalos e prioridades de crescimento.','Análises'],
 ['Jardim e paisagismo','Vendas','A oferta ficou mais clara com prazo, entrega, escopo e próximos passos.','Oferta'],
 ['Clínica veterinária','Clientes','O ciclo de vida do cliente ajudou a pensar lembretes, retornos e cuidados contínuos.','Fidelização'],
 ['Papelaria','Marketing','O calendário de datas e campanhas locais deu ideias práticas para movimento na loja.','Calendário'],
 ['Consultoria B2B','Vendas','O funil de conversa, proposta e follow-up ficou mais objetivo.','Vendas'],
 ['Maquiadora','Marketing','A presença humana, bastidores e prova social ficaram mais estratégicos.','Instagram'],
 ['Administração de condomínios','Gestão','A análise de processos separou gargalos de comunicação, equipe e tecnologia.','Gestão'],
 ['E-commerce artesanal','Vendas','O site passou a precisar de FAQ, políticas, kits, produtos relacionados e recuperação de abandono.','Site']
].map((x,i)=>{
 const names=['Marina Costa','Rafael Lima','Camila Duarte','Bruno Teixeira','Aline Moraes','Eduardo Prado','Patricia Nunes','Lucas Ferreira','Bianca Rocha','Marcelo Alves','Renata Martins','Thiago Sousa','Juliana Castro','Felipe Ribeiro','Carolina Mendes','Daniel Pires','Fernanda Lopes','Gustavo Freitas','Larissa Vieira','Andre Moreira','Isabela Gomes','Rodrigo Barros','Natasha Almeida','Pedro Henrique','Helena Cardoso','Vinicius Araujo','Sofia Martins','Leonardo Campos','Ana Paula','Caio Oliveira','Priscila Ramos','Diego Batista','Manuela Reis','Igor Santana','Tatiane Melo','Matheus Borges','Leticia Farias','Victor Cunha','Gabriela Tavares','Murilo Pinto','Clara Rezende','Henrique Dias','Raquel Martins','Paulo Sergio','Nathalia Peixoto','Fabio Correa','Amanda Lopes','Joao Vitor','Simone Assis','Karen Carvalho'];
 return {id:i+1,niche:x[0],area:x[1],quote:x[2],card:x[3],name:names[i]||`Cliente ${i+1}`,photo:`assets/depoimentos/depoimento-${String(i+1).padStart(2,'0')}.webp`};
});
function renderTestimonials(filter='Todos'){
 const grid=document.getElementById('testimonialGrid');if(!grid)return;
 const rows=testimonialExamples.filter(x=>filter==='Todos'||x.area===filter);
 grid.innerHTML=rows.map(t=>`<article><header><span class="testimonial-avatar"><b>${markEsc(t.name.split(' ').map(p=>p[0]).join('').slice(0,2))}</b></span><span><strong>${markEsc(t.name)}</strong><small>${markEsc(t.niche)}</small></span></header><small>Exemplo ilustrativo · relato em revisão</small><blockquote>${markEsc(t.quote)}</blockquote><div><strong>${markEsc(t.card)}</strong><b>${markEsc(t.area)}</b></div></article>`).join('');
}

function renderLogos(){
  const track=document.getElementById('logoTrack');
  if(!track)return;
  const logos=['agatha.webp','alda.webp','aline2.webp','almac.webp','aluprime.webp','ana.webp','blublella.webp','cafe.webp','cleber.webp','clic.webp','corponamedida.webp','costurapaixao.webp','da.webp','dih.webp','drika.webp','dts.webp','ecovb2.webp','elisangela.webp','em.webp','higorbissoli.webp','honest.webp','hoop.webp','iedo.webp','italian.webp','ju.webp','karen.webp','kellyn8.webp','klc.webp','lahmoca.webp','laine.webp','larios.webp','leao.webp','logo bruno.webp','logoalianca.webp','logob1.webp','logob10.webp','logob11.webp','logob12.webp','logob13.webp','logob14.webp','logob15.webp','logob16.webp','logob17.webp','logob18.webp','logob2.webp','logob3.webp','logob4.webp','logob5.webp','logob6.webp','logob7.webp','logob8.webp','logob9.webp','logobabishoes.webp','logobrunaestevesstore.webp','logoellquadros.webp','logoemily.webp','logoglobal.webp','logomiv.webp','logop1.webp','logop10.webp','logop11.webp','logop12.webp','logop13.webp','logop14.webp','logop15.webp','logop16.webp','logop17.webp','logop18.webp','logop19.webp','logop2.webp','logop20.webp','logop21.webp','logop22.webp','logop23.webp','logop24.webp','logop25.webp','logop26.webp','logop27.webp','logop28.webp','logop29.webp','logop3.webp','logop30.webp','logop31.webp','logop33.webp','logop34.webp','logop35.webp','logop36.webp','logop37.webp','logop38.webp','logop39.webp','logop4.webp','logop5.webp','logop6.webp','logop7.webp','logop8.webp','logop9.webp','logopamela.webp','logopamplona.webp','logope.webp','logopetra.webp','lopes.webp','maldonado.webp','maya.webp','mb.webp','mef.webp','melissa.webp','miss.webp','miv.webp','moreti.webp','ms.webp','msm.webp','natalia2.webp','ns.webp','ns1.webp','nutri.webp','nvk.webp','orange.webp','paula.webp','pedropaixao.webp','planeta.webp','prime.webp','rampim.webp','rose.webp','sandra.webp','thais.webp','top.webp','trasnlider.webp','wellington.webp','you.webp','ziloa2.webp'];
  const chip=name=>`<div class="logo-chip logo-image-chip"><img src="assets/clientes/${name}" alt="${name.replace(/\.[^.]+$/,'')}" loading="lazy" onerror="this.closest('.logo-chip').classList.add('logo-missing');this.remove()"><span>${name.replace(/\.[^.]+$/,'').replace(/[-_]/g,' ')}</span></div>`;
  track.innerHTML=[...logos,...logos].map(chip).join('');
}
const mivHomeMetadata={
 title:document.title,
 description:document.querySelector('meta[name="description"]').content
};
function route(name,options={}){
 document.body.classList.remove('menu-open');
 document.getElementById('mobileMenu')?.setAttribute('aria-expanded','false');
 if((name==='central'||name==='report') && !mivUser){
  openAuth('login');
  authStatus('loginStatus','Entre ou crie uma conta para acessar sua Central.','');
  return;
 }
 const target=document.getElementById('view-'+name);if(!target)return;
 document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
 const previous=state.route;
 target.classList.add('active');state.route=name;
 document.title=name==='analises'?'Análises Empresariais — MIV Ecosystem':mivHomeMetadata.title;
 document.querySelector('meta[name="description"]').content=name==='analises'
  ? 'Avalie sua empresa em quatro etapas, acompanhe sua evolução e explore orientações avulsas ou incluídas no seu plano.'
  : mivHomeMetadata.description;
 if(name==='analises'&&previous!==name)document.getElementById('analises-title').focus({preventScroll:true});
 if(!options.fromPop && previous!==name){
  const url=name==='home'?location.pathname:(location.pathname+'#'+name);
  if(options.replace)history.replaceState({mivRoute:name},'',url);else history.pushState({mivRoute:name},'',url);
 }
 window.scrollTo({top:0,behavior:options.instant||matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 if(name==='central'){renderCentral();setTimeout(async()=>{try{await syncMySubscription();await loadAccessFromSupabase();maybeRenderCentral()}catch(e){console.warn('[MIV central subscription refresh]',e)}},150)}updateMark();
}
function renderCentral(){
 renderAccessUI();fillCompanyProfileForm();renderCompanySuggestions();window.MivDiagnosis?.renderCentral();
 const hero=activeHeroContent(state.profile.niche);setCentralHeroBackground(hero.image);if(!hero.image)applyLocalHeroIfExists(state.profile.niche);
 const centralTitle=document.getElementById('centralTitle');if(centralTitle)centralTitle.textContent=hero.centralTitle;
 const centralText=centralTitle?.nextElementSibling;if(centralText)centralText.textContent=hero.centralText;
 const favoriteCount=state.favorites.length+state.analysisFav.length,usedCount=state.history.length,reportCount=state.reports.length,progress=Math.min(100,18+favoriteCount*3+usedCount*2+reportCount*5);
 const setStat=(id,value,hint)=>{const el=document.getElementById(id);if(el){el.textContent=value;const small=el.nextElementSibling;if(small)small.textContent=hint}};
 setStat('favCount',favoriteCount,favoriteCount?'Revise sua biblioteca e escolha o próximo passo.':'Salve cards para montar sua biblioteca.');
 setStat('usedCount',usedCount,usedCount?'Continue pelos itens recentes.':'Abra um card e comece seu histórico.');
 setStat('repCount',reportCount,reportCount?'Use os relatórios para decidir prioridades.':'Preencha um checklist para gerar seu primeiro relatório.');
 setStat('progCount',progress+'%',progress>=80?'Sua Central já tem um contexto forte.':'Cada resposta deixa o MARK mais preciso.');
 const email=document.getElementById('accountEmail');if(email)email.textContent=mivUser?.email||'Entre na conta para ver seu e-mail.';
 const fs=state.favorites.map(getItem).filter(Boolean);
 const af=state.analysisFav.map(id=>id==='completa'?['completa','','Análise Empresarial Completa']:analyses.find(a=>a[0]===id)).filter(Boolean);
 const favEl=document.getElementById('favorites');
 favEl.innerHTML=(fs.length||af.length)?fs.map(card).join('')+af.map(a=>`<article class="card centralAnalysisCard"><div class="cardBody"><div class="meta"><span>ANÁLISE FAVORITA</span><small>ANÁLISE</small></div><h3>${a[2]}</h3><p>Salva para você fazer depois.</p><button class="open" data-analysis-central="${a[0]}">Usar agora →</button></div></article>`).join(''):`<div class="empty">Use o ♡ em estratégias, ferramentas, conteúdos ou análises para montar sua biblioteca.</div>`;
 favEl.classList.toggle('centralCarousel',fs.length+af.length>0);
 bindCards();document.querySelectorAll('[data-analysis-central]').forEach(x=>x.onclick=()=>startAnalysis(x.dataset.analysisCentral));
 const histItems=state.history.filter(Boolean).map(h=>getItem(h.id)).filter(Boolean);
 document.getElementById('history').innerHTML=histItems.length?`<div class="centralGrid centralCarousel">${histItems.map(card).join('')}</div>`:`<div class="empty">Seu histórico aparecerá conforme você explorar.</div>`;
 bindCards();
 const reports=(state.reports||[]).filter(Boolean),reportsEl=document.getElementById('reports');
 reportsEl.innerHTML=reports.length?reports.map((r,i)=>`<div class="centralItem reportCard"><small>${String(r.status||'Salvo').toUpperCase()}</small><h3>${r.name||'Relatório'}</h3><p>Iniciada em ${r.date||'—'}. O relatório está salvo na sua conta.</p><button class="outline centralUse" data-report-index="${i}">Ver relatório</button></div>`).join(''):`<div class="empty">Nenhuma análise iniciada.</div>`;
 reportsEl.classList.toggle('centralCarousel',reports.length>0);
 document.querySelectorAll('[data-report-index]').forEach(btn=>btn.onclick=()=>openSavedReport(reports[Number(btn.dataset.reportIndex)]));
 renderCentralExtras();
 setupCentralCarouselControls();
}
function setupCentralCarouselControls(){
 document.querySelectorAll('#view-central .centralSec').forEach(sec=>{
  sec.querySelector('.centralCarouselActions')?.remove();
  const rail=sec.querySelector('.centralCarousel');if(!rail||rail.children.length<2)return;
  const controls=document.createElement('div');controls.className='centralCarouselActions';
  controls.innerHTML='<button type="button" aria-label="Voltar carrossel">‹</button><button type="button" aria-label="Avançar carrossel">›</button>';
  const [prev,next]=controls.querySelectorAll('button');
  prev.onclick=()=>rail.scrollBy({left:-Math.max(280,rail.clientWidth*.72),behavior:'smooth'});
  next.onclick=()=>rail.scrollBy({left:Math.max(280,rail.clientWidth*.72),behavior:'smooth'});
  sec.appendChild(controls);
 });
}
function updateCompanyProfileToggle(){
 const panel=document.getElementById('companyProfilePanel'),btn=document.getElementById('companyProfileToggle');
 if(!panel||!btn)return;
 const open=!!panel.open;
 btn.textContent=open?'Ocultar informações':'Abrir informações';
 btn.setAttribute('aria-expanded',String(open));
}

function reportMetricRows(meta={}){
 const rows=[];
 if(meta.score!=null)rows.push(['Pontuação',`${meta.score}%`]);
 if(meta.progress!=null)rows.push(['Progresso',`${meta.progress}%`]);
 if(meta.correct!=null&&meta.total!=null)rows.push(['Pontos adequados',`${meta.correct} de ${meta.total}`]);
 if(meta.answered!=null&&meta.total!=null)rows.push(['Respondidos',`${meta.answered} de ${meta.total}`]);
 return rows;
}
function reportStatusLabel(v){return v==='correct'?'Já está OK':v==='improve'?'Está feito, mas precisa melhorar':v==='na'?'Não fiz, preciso fazer':v==='skip'?'Não tenho interesse nisso':'Não respondido'}
function flattenSectionChecklist(def,data={}){
 if(!def||!Array.isArray(def.sections))return [];
 return def.sections.flatMap((sec,si)=>(Array.isArray(sec.items)?sec.items:[]).map(it=>({point:plainChecklistTitle(it?.[1]||it?.[0]||'Ponto avaliado'),status:data[`${si}:${it?.[0]}`]||'pending'})));
}
function flattenChannelChecklist(data={}){
 return channelDefinitions.flatMap(ch=>(Array.isArray(ch.items)?ch.items:[]).map(it=>({point:`${ch.name} · ${plainChecklistTitle(it?.[1]||it?.[0]||'Ponto avaliado')}`,status:data[`${ch.id}:${it?.[0]}`]||'pending'})));
}
function saveAndOpenReport(report,shouldPrint=false){
 const row=addReport(report);
 toast(shouldPrint?'Relatório aberto para impressão.':'Relatório salvo na sua Central.');
 openSavedReport(row);
 if(shouldPrint)setTimeout(()=>window.print(),350);
 return row;
}
function currentReportShareText(){
 const r=state.currentReport||{};const m=r.meta||{};let parts=[r.name||'Relatório MIV Ecosystem'];
 if(m.type==='monthly-strategy-plan'){parts.push(`Dossiê de ${m.month}/${m.year} para ${m.niche}`);if(Array.isArray(m.weeks))parts.push('Plano por semana: '+m.weeks.join(' | '));parts.push('MIV Ecosystem');return parts.join('\n')}
 if(m.score!=null)parts.push(`Pontuação: ${m.score}%`);
 else if(m.progress!=null)parts.push(`Progresso: ${m.progress}%`);
 const priorities=Array.isArray(m.priorities)?m.priorities:(Array.isArray(m.checklist)?m.checklist.filter(x=>x.status==='improve').map(x=>x.point).slice(0,3):[]);
 if(priorities.length)parts.push('Prioridades: '+priorities.slice(0,3).join(' • '));
 parts.push('MIV Ecosystem');return parts.join('\n');
}
function printCurrentReport(){window.print()}
function saveCurrentReportPdf(){toast('Na janela de impressão, escolha “Salvar como PDF”.');setTimeout(()=>window.print(),250)}
function shareCurrentReportWhatsApp(){
 const text=currentReportShareText();const url='https://wa.me/?text='+encodeURIComponent(text+'\n'+location.href);window.open(url,'_blank','noopener');
}
function backToReportAnalysis(){
 const id=state.currentReport?.meta?.sourceItemId||state.current?.id;
 if(id&&getItem(id)){openItem(id);return}
 route('central');
}
async function shareCurrentReport(){
 const text=currentReportShareText();
 try{
  if(navigator.share){await navigator.share({title:state.currentReport?.name||'Relatório MIV Ecosystem',text,url:location.href});return}
  await navigator.clipboard.writeText(text+'\n'+location.href);toast('Resumo e link copiados para compartilhar.');
 }catch(e){if(e?.name!=='AbortError')toast('Não foi possível compartilhar agora.')}
}
let reportViewMode='all';
function reportFilterLabel(mode){
 return {all:'Completo',titles:'Só títulos',correct:'Já feito',improve:'A melhorar',na:'Precisa fazer',skip:'Sem interesse',pending:'Pendentes'}[mode]||'Completo';
}
function filterReportChecklist(checklist=[]){
 if(reportViewMode==='all'||reportViewMode==='titles')return checklist;
 return checklist.filter(x=>(x.status||'pending')===reportViewMode);
}
function renderReportFilters(checklist=[]){
 if(!checklist.length)return '';
 const opts=[['all','Completo'],['titles','Só títulos'],['correct','Já feito'],['improve','A melhorar'],['na','Precisa fazer'],['skip','Sem interesse'],['pending','Pendentes']];
 return `<div class="reportFilterBar"><span>Visualizar relatório:</span>${opts.map(([mode,label])=>`<button type="button" class="${reportViewMode===mode?'active':''}" data-report-filter="${mode}">${label}</button>`).join('')}</div>`;
}
function renderFullSavedReport(report){
 if(!report)return;
 const meta=report.meta||{}, rows=reportMetricRows(meta), body=document.getElementById('fullSavedReport');if(!body)return;
 const date=report.date||new Date(report.created_at||Date.now()).toLocaleDateString('pt-BR');
 if(meta.type==='monthly-strategy-plan'){
  const actions=`<div class="reportActionPanel"><button type="button" class="outline" data-report-action="back-analysis">Voltar para Central</button><button type="button" class="outline" data-report-action="print">Imprimir relatório</button><button type="button" class="outline" data-report-action="pdf">Salvar como PDF</button><button type="button" class="primary" data-report-action="whatsapp">Enviar pelo WhatsApp</button></div>`;
  body.innerHTML=`<header class="fullReportHeader"><span class="eyebrow">RELATÓRIO SALVO</span><h1>${report.name||'Plano Estratégico do Mês'}</h1><p>${String(report.status||'Salvo')} · ${date}</p></header>${actions}<div class="fullReportMonthly">${monthlyPlanReportHtml(meta,false)}</div>`;
  body.querySelectorAll('[data-report-action]').forEach(btn=>btn.onclick=()=>btn.dataset.reportAction==='back-analysis'?route('central'):({print:printCurrentReport,pdf:saveCurrentReportPdf,whatsapp:shareCurrentReportWhatsApp}[btn.dataset.reportAction]||(()=>{}))());
  return;
 }
 const answers=Array.isArray(meta.answers)?meta.answers:[];
 const checklist=Array.isArray(meta.checklist)?meta.checklist:[];
 const visibleChecklist=filterReportChecklist(checklist);
 const priorities=Array.isArray(meta.priorities)?meta.priorities:checklist.filter(x=>x.status==='improve').map(x=>x.point).slice(0,3);
 const hasDetails=answers.length||checklist.length||priorities.length;
 const actions=`<div class="reportActionPanel"><button type="button" class="outline" data-report-action="back-analysis">Voltar para análise</button><button type="button" class="outline" data-report-action="print">Imprimir relatório</button><button type="button" class="outline" data-report-action="pdf">Salvar como PDF</button><button type="button" class="primary" data-report-action="whatsapp">Enviar pelo WhatsApp</button></div>`;
 const itemRow=x=>`<div class="report-status-${x.status||'pending'}"><strong>${plainChecklistTitle(x.point||'Ponto avaliado')}</strong>${reportViewMode==='titles'?'':`<span>${reportStatusLabel(x.status)}</span>`}</div>`;
 const groupChecklist=(status,title)=>{const items=visibleChecklist.filter(x=>(x.status||'pending')===status);return items.length?`<div class="fullReportChecklistGroup"><h3>${title}</h3>${items.map(itemRow).join('')}</div>`:''};
 const flatChecklist=visibleChecklist.length?`<div class="fullReportChecklistGroup"><h3>${reportFilterLabel(reportViewMode)}</h3>${visibleChecklist.map(itemRow).join('')}</div>`:'<p class="reportEmptyFilter">Nenhum ponto encontrado neste filtro.</p>';
 body.innerHTML=`<header class="fullReportHeader"><span class="eyebrow">RELATÓRIO SALVO</span><h1>${report.name||'Relatório'}</h1><p>${String(report.status||'Salvo')} · ${date}</p></header>
 ${actions}
 ${renderReportFilters(checklist)}
 ${rows.length?`<section class="fullReportMetrics">${rows.map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</section>`:''}
 ${meta.score!=null?`<section class="fullReportSection"><span class="eyebrow">RESULTADO</span><h2>${meta.score}% de adequação inicial</h2><p>Este resultado representa o cenário registrado no momento em que a análise foi salva.</p></section>`:''}
 ${answers.length?`<section class="fullReportSection"><span class="eyebrow">RESPOSTAS DA ANÁLISE</span><h2>Contexto informado</h2><div class="fullReportAnswers">${answers.map((x,i)=>`<div><small>${x.question||`Pergunta ${i+1}`}</small><p>${x.answer||'Não respondido'}</p></div>`).join('')}</div></section>`:''}
 ${checklist.length?`<section class="fullReportSection"><span class="eyebrow">CHECKLIST</span><h2>Situação dos pontos avaliados</h2><div class="fullReportChecklist grouped">${reportViewMode==='all'?`${groupChecklist('na','Precisa ser feito')}${groupChecklist('improve','Está pronto, mas precisa melhorar')}${groupChecklist('correct','Já está pronto')}${groupChecklist('skip','Sem interesse agora')}${groupChecklist('pending','Ainda não respondido')}`:flatChecklist}</div></section>`:''}
 ${priorities.length?`<section class="fullReportSection"><span class="eyebrow">PRIORIDADES</span><h2>O que merece atenção primeiro</h2><div class="analysisPriorities">${priorities.map((x,i)=>`<div><strong>${i+1}</strong><span>${x}</span></div>`).join('')}</div></section>`:''}
 ${meta.score!=null?`<section class="fullReportSection">${analysisSpecialistView(Number(meta.score)||0,priorities)}</section>`:''}
 ${!hasDetails?`<section class="fullReportSection legacyReport"><span class="eyebrow">RELATÓRIO HISTÓRICO</span><h2>Dados disponíveis deste relatório</h2><p>Este relatório foi criado antes de o sistema começar a armazenar o conteúdo completo das análises. Por isso, os indicadores acima foram preservados, mas respostas e checklist detalhado não estavam salvos. Os novos relatórios passarão a abrir completos nesta página.</p></section>`:''}`;
 body.querySelectorAll('[data-report-filter]').forEach(btn=>btn.onclick=()=>{reportViewMode=btn.dataset.reportFilter||'all';renderFullSavedReport(report)});
 body.querySelectorAll('[data-report-action]').forEach(btn=>btn.onclick=()=>({print:printCurrentReport,pdf:saveCurrentReportPdf,whatsapp:shareCurrentReportWhatsApp,'back-analysis':backToReportAnalysis}[btn.dataset.reportAction]||(()=>{}))());
}
function openSavedReport(report){
 if(!report)return;
 if(report.meta?.type==='evolution'){window.MivEvolution?.openSavedReport(report.meta);return}
 state.currentReport=report;
 reportViewMode='all';
 renderFullSavedReport(report);
 route('report');
}
function closeSavedReport(){route('central')}
function updateMark(){const title=document.getElementById('ctxTitle'),text=document.getElementById('ctxText');if(state.route==='detail'&&state.current){title.textContent=state.current.title;text.textContent=`Página atual + nicho ${state.profile.niche}. Posso adaptar esta solução.`}else if(state.route==='central'){title.textContent='Minha Central';text.textContent='Posso revisar seus favoritos e sugerir o próximo passo.'}else if(state.route==='report'){title.textContent='Relatório salvo';text.textContent='Posso ajudar a interpretar este relatório e transformar prioridades em próximos passos.'}else{title.textContent=state.profile.niche;text.textContent='Posso indicar estratégias, análises, ferramentas e conteúdos para este nicho.'}}
function markReply(q){if(state.route==='detail'&&state.current)return `Para ${state.profile.niche}, eu adaptaria “${state.current.title}” para uma ação simples, específica e mensurável. Posso transformar esta página em checklist ou plano.`;if(/começo|começar|primeiro/i.test(q))return `Eu começaria por uma análise curta da área mais ligada ao seu objetivo e depois abriria uma ferramenta prática. Para ${state.profile.niche}, o Mapa de Evolução Empresarial ajuda a avaliar esses pontos.`;return `Considerando ${state.profile.niche}, eu posso filtrar a vitrine, explicar um card, comparar opções ou transformar uma ideia em próximos passos.`}
function toast(t){const e=document.getElementById('toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2100)}


const companyProfileFields={
 cpBusiness:'business',cpOwner:'owner',cpNiche:'niche',cpSubniche:'subniche',cpCity:'city',cpRegion:'region',
 cpOffers:'offers',cpAudience:'audience',cpTicket:'ticket',cpTeam:'team',cpDiff:'differentials',
 cpGoals:'goals',cpProblems:'problems',cpChannels:'channels',cpNotes:'notes'
};
function fillCompanyProfileForm(){
 const p=getCompanyProfile();
 renderCompanyNicheSelects(p);
 Object.entries(companyProfileFields).forEach(([id,key])=>{if(id==='cpNiche'||id==='cpSubniche')return;const el=document.getElementById(id);if(el)el.value=p[key]||''});
 renderCompanyNicheSelects(p);
 const pct=companyProfileCompletion(),pctEl=document.getElementById('companyProfilePct');if(pctEl)pctEl.textContent=pct+'%';
 const st=document.getElementById('companyProfileStatus');if(st)st.textContent=p.savedAt?`Última atualização: ${new Date(p.savedAt).toLocaleString('pt-BR')}`:'';
}
async function saveCompanyProfileForm(){
 if(window.MivNiche&&!window.MivNiche.require(()=>goCompanyProfile()))return;
 if(!mivUser||!mivSupabase){openAuth('login');toast('Entre na sua conta para salvar a empresa.');return}
 const p=getCompanyProfile();
 Object.entries(companyProfileFields).forEach(([id,key])=>{if(id==='cpNiche'||id==='cpSubniche')return;const el=document.getElementById(id);if(el)p[key]=el.value.trim()});
 p.niche=selectedWithOther('cpNiche');
 p.subniche=selectedWithOther('cpSubniche');
 if(!p.business){toast('Informe o nome da empresa.');document.getElementById('cpBusiness')?.focus();return}
 const btn=document.getElementById('saveCompanyProfile');if(btn){btn.disabled=true;btn.textContent='Salvando...'}
 const status=document.getElementById('companyProfileStatus');if(status)status.textContent='Salvando no Supabase...';
 try{
  const cs=splitCityState(p.city);
  if(!mivActiveCompanyId){
   const {data:id,error}=await mivSupabase.rpc('create_company',{p_name:p.business,p_niche:p.niche||null,p_subniche:p.subniche||null,p_city:cs.city,p_state:cs.state});
   if(error)throw error;mivActiveCompanyId=id;
  }else{
   const {error}=await mivSupabase.from('companies').update({name:p.business,niche:p.niche||null,subniche:p.subniche||null,city:cs.city,state:cs.state,updated_at:new Date().toISOString()}).eq('id',mivActiveCompanyId);
   if(error)throw error;
  }
  const detail={company_id:mivActiveCompanyId,owner_name:p.owner||null,business_type:null,service_area:p.region||null,products_services:p.offers||null,target_audience:p.audience||null,average_ticket:numericFromBR(p.ticket),team_size:integerFromText(p.team),differentials:p.differentials||null,current_goals:p.goals||null,main_difficulties:p.problems||null,current_channels:p.channels||null,other_info:p.notes||null,updated_at:new Date().toISOString()};
  const {error:profileError}=await mivSupabase.from('company_profiles').upsert(detail,{onConflict:'company_id'});
  if(profileError)throw profileError;
  p.savedAt=new Date().toISOString();mirrorCompanyProfile(p);
  if(!window.MivNiche&&(p.subniche||p.niche)){state.profile.niche=p.subniche||p.niche;state.profile.theme=niches[state.profile.niche]?.theme||niches[p.niche]?.theme||state.profile.theme;save()}
  fillCompanyProfileForm();toast('Informações da empresa salvas no Supabase.');
  if(status)status.textContent='Salvo na sua conta · disponível em qualquer navegador';
 }catch(err){console.error('[MIV company save]',err);toast('Erro ao salvar a empresa.');if(status)status.textContent='Não foi possível salvar. Tente novamente.'}
 finally{if(btn){btn.disabled=false;btn.textContent='Salvar informações da empresa'}}
}
document.getElementById('saveCompanyProfile')?.addEventListener('click',saveCompanyProfileForm);
document.getElementById('companyProfilePanel')?.addEventListener('toggle',updateCompanyProfileToggle);
document.getElementById('companyProfileToggle')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const panel=document.getElementById('companyProfilePanel');if(panel){panel.open=!panel.open;updateCompanyProfileToggle();}});
bindNicheSelectWithOther('cpNiche',e=>{const raw=e.target.value===OTHER_NICHE_VALUE?selectedWithOther('cpNiche'):e.target.value;renderCompanyNicheSelects({niche:raw,subniche:''});const sub=document.getElementById('cpSubniche');if(sub)sub.value=''});
bindNicheSelectWithOther('cpSubniche');
document.addEventListener('click',e=>{const btn=e.target.closest('[data-suggestion-target]');if(btn)appendSuggestionToField(btn.dataset.suggestionTarget,btn.dataset.suggestion)});
async function updateAccountPassword(){
 const status=document.getElementById('accountStatus'),pass=document.getElementById('accountNewPassword')?.value||'',confirm=document.getElementById('accountConfirmPassword')?.value||'';
 if(!mivUser||!mivSupabase){openAuth('login');toast('Entre na sua conta para alterar a senha.');return}
 if(pass.length<6){if(status)authStatus('accountStatus','Digite uma senha com pelo menos 6 caracteres.','error');return}
 if(pass!==confirm){if(status)authStatus('accountStatus','As senhas não coincidem.','error');return}
 const btn=document.getElementById('updateAccountPassword');if(btn){btn.disabled=true;btn.textContent='Atualizando...'}authStatus('accountStatus','Atualizando senha...');
 try{
  const {error}=await mivSupabase.auth.updateUser({password:pass});if(error)throw error;
  document.getElementById('accountNewPassword').value='';document.getElementById('accountConfirmPassword').value='';
  authStatus('accountStatus','Senha atualizada com sucesso.','ok');toast('Senha atualizada.');
 }catch(err){authStatus('accountStatus',friendlyAuthError(err),'error')}
 finally{if(btn){btn.disabled=false;btn.textContent='Atualizar senha'}}
}
document.getElementById('updateAccountPassword')?.addEventListener('click',updateAccountPassword);

function initEcosystem(){
  try{hydrateMarketCache()}catch(e){console.warn('Market cache init',e)}
  try{hydrateCompetitorNames()}catch(e){console.warn('Competitor names init',e)}
  try{renderNiches()}catch(e){console.warn('Niches init',e)}
  try{renderRegisterNicheSelect();renderCalendarNicheSelect(state.profile.niche)}catch(e){console.warn('Niche selects init',e)}
  try{renderAnalyses()}catch(e){console.warn('Analyses init',e)}
  try{renderLogos()}catch(e){console.warn('Logos init',e)}
  try{renderTestimonials()}catch(e){console.warn('Testimonials init',e)}
  document.body.dataset.theme=state.profile.theme||'clean';
  try{applyTheme(state.profile.niche,state.profile.theme)}catch(e){
    console.warn('Theme init',e);
    try{renderTracks()}catch(err){console.error('Tracks init',err)}
  }
}
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(initEcosystem),{once:true});
}else{
  requestAnimationFrame(initEcosystem);
}

document.getElementById('applyNiche').onclick=()=>{const v=document.getElementById('nicheSearch').value.trim();if(!v)return toast('Digite ou escolha um nicho.');const hit=Object.keys(niches).find(n=>n.toLowerCase()===v.toLowerCase());applyTheme(hit||v,hit?niches[hit].theme:'clean',true)};document.getElementById('focusNiche').onclick=()=>document.getElementById('nicho').scrollIntoView({behavior:'smooth'});document.getElementById('editProfile').onclick=()=>route('home');document.getElementById('favBtn').onclick=()=>state.current&&toggleFav(state.current.id);document.getElementById('useBtn').onclick=()=>toast('Use o botão desta página para iniciar a ferramenta.');
document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{document.body.classList.remove('menu-open');document.getElementById('mobileMenu')?.setAttribute('aria-expanded','false');route(b.dataset.route)});document.querySelectorAll('[data-scroll]').forEach(b=>b.onclick=()=>{document.body.classList.remove('menu-open');document.getElementById('mobileMenu')?.setAttribute('aria-expanded','false');route('home');setTimeout(()=>document.getElementById(b.dataset.scroll)?.scrollIntoView({behavior:'smooth'}),60)});document.getElementById('mobileMenu')?.addEventListener('click',()=>{const open=document.body.classList.toggle('menu-open');document.getElementById('mobileMenu')?.setAttribute('aria-expanded',open?'true':'false')});document.querySelectorAll('[data-prev]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.prev).scrollBy({left:-580,behavior:'smooth'}));document.querySelectorAll('[data-next]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.next).scrollBy({left:580,behavior:'smooth'}));document.querySelectorAll('[data-tool-filter]').forEach(b=>b.onclick=()=>{state.toolFilter=b.dataset.toolFilter;document.querySelectorAll('[data-tool-filter]').forEach(x=>x.classList.toggle('active',x===b));renderTools()});document.querySelectorAll('[data-learn-filter]').forEach(b=>b.onclick=()=>{state.learnFilter=b.dataset.learnFilter;document.querySelectorAll('[data-learn-filter]').forEach(x=>x.classList.toggle('active',x===b));renderLearn()});
document.getElementById('refreshTrends')?.addEventListener('click',refreshMarketTrends);
document.getElementById('refreshCompetitors')?.addEventListener('click',()=>refreshCompetitors(false));
document.getElementById('suggestCompetitors')?.addEventListener('click',()=>refreshCompetitors(true));
document.getElementById('competitorNames')?.addEventListener('input',()=>saveCompetitorNames());
document.querySelectorAll('[data-testimonial-filter]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-testimonial-filter]').forEach(x=>x.classList.toggle('active',x===b));renderTestimonials(b.dataset.testimonialFilter)});
document.getElementById('closeVideoModal')?.addEventListener('click',closeLearningVideo);document.getElementById('videoOverlay')?.addEventListener('click',closeLearningVideo);
const mark=document.getElementById('mark'),overlay=document.getElementById('overlay');document.getElementById('markFab').onclick=()=>{mark.classList.add('open');overlay.classList.add('show');updateMark()};function closeMark(){if(state.current?.diagnosis_point_id)state.current=null;mark.classList.remove('open');if(!document.getElementById('paywall').classList.contains('show'))overlay.classList.remove('show')}document.getElementById('closeMark').onclick=closeMark;document.getElementById('closePaywall').onclick=closePaywall;overlay.onclick=()=>{closeMark();closePaywall()};document.getElementById('buySingle').onclick=startMercadoPagoSinglePurchase;document.getElementById('applyCoupon').onclick=applyCouponPreview;document.getElementById('couponCode').addEventListener('input',()=>{const f=document.getElementById('couponFeedback');if(f){f.style.display='none';f.textContent=''};if(state.current)document.getElementById('singlePrice').textContent=state.current.price||'Plano Pro'});document.getElementById('goPlans').onclick=()=>{closePaywall();route('home');setTimeout(()=>document.getElementById('planos').scrollIntoView({behavior:'smooth'}),80)};
let markConversation=[];
function markEsc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function openMarketMarkSuggestion(channel){if(!hasPremiumAccess()){openPlanPaywall('Chat Premium com MARK sobre movimentos da concorrência');return}document.getElementById('markFab')?.click();setTimeout(()=>{const ta=document.querySelector('#markForm textarea');if(ta){ta.value=`Quero exemplos práticos para aplicar as estratégias do canal ${channel} no nicho ${state.profile.niche}. Explique quais pilares priorizar, quais formatos usar, quais ganchos funcionariam, como me diferenciar e como transformar isso em autoridade, alcance, relacionamento e geração de clientes. Use exemplos concretos de títulos, quadros, CTAs e abordagens sem copiar concorrentes.`;ta.focus()}},150)}
function markAnswerHtml(text,sources=[]){const body=markEsc(text).replace(/\n/g,'<br>');const refs=Array.isArray(sources)&&sources.length?`<span class="markSources"><small>Fontes consultadas</small>${sources.map(x=>`<a href="${markEsc(x.url)}" target="_blank" rel="noopener">${markEsc(x.title||x.url)}</a>`).join('')}</span>`:'';return `<p>${body}${refs}</p>`}
async function sendMarkQuestion(q){
 const m=document.getElementById('messages');
 if(!mivUser||!mivSupabase){openAuth('login');toast('Entre na sua conta para conversar com o MARK.IA.');return}
 m.insertAdjacentHTML('beforeend',`<p class="user">${markEsc(q)}</p>`);m.insertAdjacentHTML('beforeend','<p class="markThinking" id="markThinking">MARK está analisando seu contexto<span>...</span></p>');m.scrollTop=m.scrollHeight;
 try{
  const {data:sessionData,error}=await mivSupabase.auth.getSession();if(error)throw error;const token=sessionData?.session?.access_token;if(!token)throw new Error('Sessão expirada. Entre novamente.');
  const current=state.current||null;const context={route:current?.diagnosis_point_id||(state.route==='detail'&&document.getElementById('analysisGenerate'))?'analysis':state.route||'home',item_id:current?.id||'',diagnosis_point_id:current?.diagnosis_point_id||'',title:current?.title||document.getElementById('ctxTitle')?.textContent||''};
  const r=await fetch('/api/mark-ai',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({question:q,history:markConversation.slice(-8),context})});
  const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||'Não foi possível conversar com o MARK.IA.');
  document.getElementById('markThinking')?.remove();m.insertAdjacentHTML('beforeend',markAnswerHtml(data.answer,data.sources));
  markConversation.push({role:'user',text:q},{role:'assistant',text:data.answer});markConversation=markConversation.slice(-10);m.scrollTop=m.scrollHeight;
 }catch(err){document.getElementById('markThinking')?.remove();m.insertAdjacentHTML('beforeend',`<p><b>Não consegui responder agora.</b><br>${markEsc(err.message)}</p>`);m.scrollTop=m.scrollHeight}
}
document.getElementById('markForm').onsubmit=e=>{e.preventDefault();const i=document.getElementById('markInput'),q=i.value.trim();if(!q)return;i.value='';sendMarkQuestion(q)};document.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>{document.getElementById('markInput').value=b.textContent;document.getElementById('markForm').requestSubmit()});

function suggestByNeed(){const el=document.getElementById('needInput');if(!el)return;const q=el.value.toLowerCase().trim();if(!q){toast('Conte em uma frase o que você precisa resolver.');return}let ids=[];const rules=[[['whatsapp','chamam','atendimento','lead','contato'],['whatsapp','followup','video-vendas-base']], [['vender','vendas','conversão','converter'],['vendas-tecnicas','oferta','ticket','followup','video-vendas-base']], [['divulgar','marketing','anúncio','trafego','tráfego'],['canais','local','video-marketing-base','calendario']], [['marca','profissional','branding','identidade'],['identidade','branding-digital','branding-fisico','diferenciacao']], [['google','local','mapa'],['local','tool-calendario','video-marketing-base']], [['conteúdo','conteudo','post','criativo','instagram'],['canais','calendario','video-conteudo-base','clientes-marketing']], [['preço','preco','barato','ticket'],['ticket','oferta','diferenciacao']], [['cliente','fidelizar','recompra','indicação'],['clientes-marketing','followup','whatsapp','ticket']]];for(const [keys,vals] of rules)if(keys.some(k=>q.includes(k)))ids.push(...vals);ids=[...new Set([...ids,...recommended()])].slice(0,8);document.getElementById('needResults').hidden=false;renderShelf('needResults',ids);document.getElementById('needStatus').textContent=`MARK encontrou ${ids.length} caminhos iniciais para sua necessidade. Veja as opções abaixo.`;document.getElementById('needResults').scrollIntoView({behavior:'smooth',block:'center'});toast('Recomendações reorganizadas para sua necessidade')}
const needBtn=document.getElementById('needSuggest');if(needBtn)needBtn.onclick=suggestByNeed;

function monthlyPlanSaleItem(){return getItem('monthly-strategy-plan')||{id:'monthly-strategy-plan',title:'Plano Estratégico do Mês',price:'R$ 99,00'}}
function openMonthlyPlanModal(){renderMonthlyPlanControls();const modal=document.getElementById('monthlyPlanDialog');if(modal&&!modal.open)modal.showModal()}
function closeMonthlyPlanModal(){document.getElementById('monthlyPlanDialog')?.close()}
function hasMonthlyPlanAccess(){return hasPremiumAccess()||accessState.purchases.has('monthly-strategy-plan')}
function renderMonthlyPlanControls(){
 const n=document.getElementById('monthlyPlanNiche'),m=document.getElementById('monthlyPlanMonth'),y=document.getElementById('monthlyPlanYear'),access=document.getElementById('monthlyPlanAccess'),buy=document.getElementById('buyMonthlyPlan');
 if(!n||!m||!y)return;
 n.value=state.profile.niche||'Visão geral para negócios';
 if(!m.options.length)m.innerHTML=calMonths.map((x,i)=>`<option value="${i+1}">${x}</option>`).join('');
 if(!y.options.length){const yr=new Date().getFullYear();y.innerHTML=Array.from({length:5},(_,i)=>yr+i).map(v=>`<option value="${v}">${v}</option>`).join('')}
 if(!m.value)m.value=String(new Date().getMonth()+1);
 const ok=hasMonthlyPlanAccess();
 const price=monthlyPlanSaleItem().price;
 if(access){access.innerHTML=ok?'<strong>Acesso liberado</strong><small>Gere quantos planos precisar enquanto o acesso estiver ativo.</small>':`<strong>Premium ou ${markEsc(price)}</strong><small>Assinantes Premium acessam sem compra avulsa.</small>`}
 if(buy){buy.hidden=ok;buy.textContent='Comprar avulso '+price}
 document.querySelectorAll('[data-monthly-price]').forEach(el=>el.textContent='Avulso '+price);
}
function openMonthlyPlanPaywall(){closeMonthlyPlanModal();if(!mivUser){openAuth('login');toast('Entre na sua conta para comprar ou acessar o plano mensal.');return}openPaywall(monthlyPlanSaleItem())}
function monthlyPlanProfileSummary(useProfile){
 const p=getCompanyProfile(),pct=companyProfileCompletion();
 if(!useProfile||pct<10)return {label:'Somente nicho',text:`O plano será gerado com base no nicho ${state.profile.niche}. Para mais precisão, complete os dados da empresa na Minha Central.`};
 const bits=[p.business&&`empresa ${p.business}`,p.city&&`atuação em ${p.city}`,p.offers&&`ofertas: ${p.offers}`,p.audience&&`público: ${p.audience}`,p.goals&&`objetivos: ${p.goals}`,p.problems&&`dificuldades: ${p.problems}`,p.channels&&`canais: ${p.channels}`].filter(Boolean);
 return {label:`Perfil ${pct}% preenchido`,text:bits.join(' · ')};
}
function monthEventsFor(month,year){
 const days=new Date(year,month,0).getDate(),rows=[];
 for(let d=1;d<=days;d++){
  const fixed=(calEvents[`${month}-${d}`]||[]).map(name=>({day:d,name,type:'base'}));
  const custom=(customCalendarEvents()[`${month}-${d}`]||[]).map(name=>({day:d,name,type:'custom'}));
  const dyn=calDynamicEvents.filter(e=>String(e.date||'').startsWith(`${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`)).map(e=>({day:d,name:e.name,type:e.type||'niche',reason:e.reason||''}));
  rows.push(...fixed,...custom,...dyn);
 }
 return rows;
}
function monthlyCampaignRows(month,year,niche){
 const events=monthEventsFor(month,year).slice(0,18);
 if(!events.length)return [{title:'Campanha própria do mês',text:`Crie uma ação central de ${niche} para relacionamento, autoridade ou venda consultiva, mesmo sem uma data comemorativa forte. Use uma promessa clara, uma história curta e um convite simples para conversa.`}];
 return events.map(e=>({title:`Dia ${String(e.day).padStart(2,'0')} · ${e.name}`,text:`Transforme esta data em uma peça simples para ${niche}: um post de contexto, um Story com pergunta, uma mensagem curta no WhatsApp e uma chamada coerente para conversa, agendamento ou oferta.`}));
}
function defActionIdeas(id,limit=5){
 const item=getItem(id),def=marketingStrategyDefinitions[id]||businessChecklistDefinitions[id],items=[];
 if(def?.sections)def.sections.forEach(sec=>(sec.items||[]).slice(0,2).forEach(x=>items.push(`${plainChecklistTitle(x[1]||x[0])}: ${x[2]||'transforme em ação prática neste mês.'}`)));
 if(!items.length&&item)items.push(item.desc);
 return {title:item?.title||id,desc:item?.desc||'',ideas:items.slice(0,limit)};
}
function monthlyTrendIdeas(){
 const trends=(marketTrendItems||[]).slice(0,5).map(x=>`${x.title}: ${x.mark_strategy||x.desc}`);
 return trends.length?trends:['Atualize tendências do mercado para acrescentar notícias e movimentos atuais ao plano mensal.'];
}
function monthlyCompetitorIdeas(){
 const base=(competitorInsightItems.length?competitorInsightItems:COMPETITOR_CHANNELS.map(competitorChannelPlaceholder)).slice(0,7);
 return base.map(x=>`${x.title}: ${stripRecentCompetitorSection(x.desc).split('\n').slice(0,3).join(' ')}`);
}
function buildMonthlyPlanData(){
 const month=Number(document.getElementById('monthlyPlanMonth')?.value||new Date().getMonth()+1),year=Number(document.getElementById('monthlyPlanYear')?.value||new Date().getFullYear()),niche=state.profile.niche||'seu nicho',useProfile=!!document.getElementById('monthlyUseProfile')?.checked,profile=monthlyPlanProfileSummary(useProfile);
 const marketingIds=['local','equipe-marketing','parcerias'],salesIds=['ticket','vendas-tecnicas','followup','whatsapp','oferta'];
 const campaigns=monthlyCampaignRows(month,year,niche),marketing=marketingIds.map(id=>defActionIdeas(id,4)),sales=salesIds.map(id=>defActionIdeas(id,3)),trends=monthlyTrendIdeas(),competitors=monthlyCompetitorIdeas();
 const weeks=[`Semana 1: escolha 1 campanha principal de ${calMonths[month-1]}, ajuste promessa, criativo e CTA.`,`Semana 2: publique conteúdos educativos e de identificação nos canais mais fortes do nicho.`,`Semana 3: ative vendas com WhatsApp, follow-up, oferta, ticket médio e prova social.`,`Semana 4: revise métricas, salve aprendizados, reative contatos e prepare o próximo mês.`];
 const checklist=['Escolher campanha principal do mês','Separar 4 pautas de conteúdo','Definir oferta ou chamada comercial','Organizar WhatsApp e follow-up','Atualizar Google/Instagram/site quando aplicável','Salvar aprendizados para o próximo mês'];
 return {type:'monthly-strategy-plan',month:calMonths[month-1],monthNumber:month,year,niche,profile,campaigns,marketing,sales,trends,competitors,weeks,checklist};
}
function monthlySplitInsight(text){
 const raw=String(text||'').trim(),parts=raw.split(':');
 if(parts.length<2)return {title:raw,text:''};
 return {title:parts.shift().trim(),text:parts.join(':').trim()};
}
function monthlyInsightCards(arr,kind='insight'){
 return `<div class="monthlyInsightList">${(arr||[]).map(item=>{
  const value=typeof item==='string'?monthlySplitInsight(item):{title:item.title||'',text:item.text||item.desc||''};
  return `<article class="monthlyInsightCard ${kind}"><strong>${markEsc(value.title||'Ação recomendada')}</strong>${value.text?`<p>${markEsc(value.text)}</p>`:''}</article>`;
 }).join('')}</div>`;
}
function monthlyPlanReportHtml(data,actions=true){
 const strategyBlock=x=>`<section class="monthlyReportSection monthlyPrintBlock"><div class="monthlySectionTitle"><span>Estratégia</span><h4>${markEsc(x.title)}</h4></div>${x.desc?`<p class="monthlySectionLead">${markEsc(x.desc)}</p>`:''}${monthlyInsightCards(x.ideas,'strategy')}</section>`;
 const profile=data.profile||{label:'Contexto do nicho',text:`Plano gerado para ${data.niche||'seu nicho'}.`};
 return `<div class="monthlyReportCover monthlyPrintBlock">
  <span class="eyebrow">RELATÓRIO CONSULTIVO MIV</span>
  <h3>Plano Estratégico de ${markEsc(data.month)} de ${markEsc(data.year)}</h3>
  <p>Nossa equipe aprofundou as principais oportunidades do mês, cruzando calendário comercial, estratégias de marketing, movimentos de mercado e ações de vendas para transformar informação em uma rota prática de execução.</p>
  <div class="monthlyReportMeta"><span>Nicho: <b>${markEsc(data.niche)}</b></span><span>Mês analisado: <b>${markEsc(data.month)}/${markEsc(data.year)}</b></span><span>Personalização: <b>${markEsc(profile.label)}</b></span></div>
  <p class="monthlyProfileNote"><b>Contexto usado:</b> ${markEsc(profile.text)}</p>
 </div>
 <div class="monthlyReportGrid">
  <section class="monthlyReportSection full monthlyPrintBlock"><div class="monthlySectionTitle warm"><span>Direção do mês</span><h4>O que priorizar agora</h4></div><p class="monthlySectionLead">Este dossiê foi pensado como uma conversa de consultoria: escolha poucas ações, execute com consistência, acompanhe o retorno semanalmente e transforme os aprendizados do mês em repertório para o próximo ciclo.</p></section>
  <section class="monthlyReportSection full monthlyPrintBlock"><div class="monthlySectionTitle campaign"><span>Calendário estratégico</span><h4>Campanhas para o mês</h4></div><div class="monthlyActionList">${(data.campaigns||[]).slice(0,10).map(x=>`<article><small>Campanha sugerida</small><strong>${markEsc(x.title)}</strong><p>${markEsc(x.text)}</p></article>`).join('')}</div></section>
  ${(data.marketing||[]).map(strategyBlock).join('')}
  <section class="monthlyReportSection full monthlyPrintBlock"><div class="monthlySectionTitle trend"><span>Leitura externa</span><h4>Tendências do seu mercado</h4></div>${monthlyInsightCards(data.trends,'trend')}</section>
  <section class="monthlyReportSection full monthlyPrintBlock"><div class="monthlySectionTitle channel"><span>Comunicação</span><h4>Movimentos do mercado em cada canal</h4></div>${monthlyInsightCards(data.competitors,'channel')}</section>
  ${(data.sales||[]).map(strategyBlock).join('')}
  <section class="monthlyReportSection full monthlyPrintBlock"><div class="monthlySectionTitle week"><span>Execução</span><h4>Ritmo sugerido por semana</h4></div><div class="monthlyWeekGrid">${(data.weeks||[]).map((x,i)=>`<div><strong>Semana ${i+1}</strong><p>${markEsc(x.replace(/^Semana \d:\s*/,'')).replace(/\n/g,'<br>')}</p></div>`).join('')}</div></section>
  <section class="monthlyReportSection full monthlyPrintBlock"><div class="monthlySectionTitle check"><span>Fechamento</span><h4>Checklist final do mês</h4></div><div class="monthlyChecklist">${(data.checklist||[]).map(x=>`<label><span>✓</span>${markEsc(x)}</label>`).join('')}</div></section>
 </div>${actions?`<div class="monthlyReportActions"><button class="primary" id="saveMonthlyPlan">Salvar na Minha Central</button><button class="outline" id="printMonthlyPlan">Salvar em PDF</button><button class="outline" id="whatsappMonthlyPlan">Compartilhar no WhatsApp</button></div>`:''}`;
}
function generateMonthlyStrategyPlan(){
 if(!mivUser){closeMonthlyPlanModal();openAuth('login');toast('Entre na sua conta para gerar o plano mensal.');return}
 if(!hasMonthlyPlanAccess()){openMonthlyPlanPaywall();toast('O Plano Estratégico do Mês é Premium ou avulso por '+monthlyPlanSaleItem().price+'.');return}
 const data=buildMonthlyPlanData(),box=document.getElementById('monthlyPlanResult');
 if(!box)return;
 box.classList.add('show');box.innerHTML=monthlyPlanReportHtml(data,true);box.scrollIntoView({behavior:'smooth',block:'start'});
 document.getElementById('saveMonthlyPlan')?.addEventListener('click',()=>{const row=addReport({name:`Plano Estratégico · ${data.month}/${data.year} · ${data.niche}`,date:new Date().toLocaleDateString('pt-BR'),status:'Concluído',meta:data});toast('Plano salvo na Minha Central.');closeMonthlyPlanModal();openSavedReport(row)});
 document.getElementById('printMonthlyPlan')?.addEventListener('click',()=>{const row=addReport({name:`Plano Estratégico · ${data.month}/${data.year} · ${data.niche}`,date:new Date().toLocaleDateString('pt-BR'),status:'Concluído',meta:data});closeMonthlyPlanModal();openSavedReport(row);setTimeout(()=>window.print(),350)});
 document.getElementById('whatsappMonthlyPlan')?.addEventListener('click',()=>{const text=`Plano Estratégico de ${data.month}/${data.year} para ${data.niche}\nPrioridades:\n- ${data.weeks.join('\n- ')}`;window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener')});
}
function bindMonthlyPlan(){
 document.getElementById('closeMonthlyPlan')?.addEventListener('click',closeMonthlyPlanModal);
 document.getElementById('monthlyPlanDialog')?.addEventListener('click',event=>{const modal=event.currentTarget;if(event.target!==modal)return;const rect=modal.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeMonthlyPlanModal()});
 renderMonthlyPlanControls();
 document.getElementById('generateMonthlyPlan')?.addEventListener('click',generateMonthlyStrategyPlan);
 document.getElementById('buyMonthlyPlan')?.addEventListener('click',openMonthlyPlanPaywall);
 document.getElementById('monthlyEditProfile')?.addEventListener('click',()=>{closeMonthlyPlanModal();goCompanyProfile()});
}



let calDate=new Date();
const calMonths=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const calEvents={
 '1-1':['Confraternização Universal','Dia Mundial da Paz'],'1-6':['Dia da Gratidão','Dia de Reis'],'1-8':['Dia do Fotógrafo'],'1-12':['Dia do Empresário Contábil'],'1-20':['Dia do Farmacêutico'],'1-24':['Dia Internacional da Educação'],'1-25':['Dia do Carteiro'],'1-30':['Dia da Saudade'],'1-31':['Dia Mundial do Mágico'],
 '2-1':['Dia do Publicitário'],'2-4':['Dia Mundial contra o Câncer'],'2-7':['Dia do Gráfico'],'2-10':['Dia do Atleta Profissional'],'2-11':['Mulheres e Meninas na Ciência'],'2-13':['Dia Mundial do Rádio'],'2-14':['Dia da Amizade'],'2-16':['Dia do Repórter'],'2-19':['Dia do Esportista'],'2-20':['Dia Mundial da Justiça Social'],'2-22':['Dia do Auxiliar de Serviços Gerais'],'2-27':['Dia Nacional do Livro Didático'],
 '3-1':['Dia da Discriminação Zero'],'3-2':['Dia Nacional do Turismo'],'3-3':['Dia Mundial da Vida Selvagem'],'3-8':['Dia Internacional da Mulher'],'3-9':['Dia Internacional do DJ'],'3-10':['Dia do Sogro'],'3-12':['Dia do Bibliotecário'],'3-14':['Dia Nacional da Poesia'],'3-15':['Dia Mundial do Consumidor','Dia da Escola'],'3-19':['Dia do Carpinteiro','Dia do Marceneiro'],'3-20':['Dia Internacional da Felicidade','Início do Outono'],'3-21':['Dia Mundial da Poesia','Dia Universal do Teatro'],'3-22':['Dia Mundial da Água'],'3-26':['Dia do Cacau'],'3-27':['Dia do Circo'],'3-28':['Dia do Diagramador','Dia do Revisor'],'3-31':['Dia da Saúde e Nutrição'],
 '4-1':['Dia da Mentira'],'4-2':['Dia Mundial de Conscientização do Autismo'],'4-5':['Páscoa (2026)'],'4-7':['Dia do Jornalismo','Dia Mundial da Saúde'],'4-8':['Dia da Natação'],'4-10':['Dia da Engenharia'],'4-11':['Dia do Infectologista'],'4-12':['Dia do Obstetra'],'4-16':['Dia da Voz'],'4-18':['Dia Nacional do Livro Infantil'],'4-21':['Tiradentes'],'4-22':['Descobrimento do Brasil','Dia do Planeta Terra'],'4-23':['Dia Mundial do Livro'],'4-24':['Dia do Agente de Viagem'],'4-25':['Dia da Contabilidade'],'4-28':['Dia Mundial da Segurança e Saúde no Trabalho','Dia da Sogra'],'4-29':['Dia Internacional da Dança'],'4-30':['Dia Nacional da Mulher'],
 '5-1':['Dia Mundial do Trabalho'],'5-3':['Dia Mundial da Liberdade de Imprensa','Dia do Sertanejo'],'5-5':['Dia do Artista Pintor'],'5-7':['Dia do Oftalmologista'],'5-8':['Dia do Profissional de Marketing'],'5-10':['Dia das Mães (2026)'],'5-12':['Dia Mundial do Enfermeiro'],'5-13':['Dia do Automóvel','Dia do Zootecnista'],'5-15':['Dia Internacional das Famílias','Dia do Assistente Social'],'5-16':['Dia Internacional da Luz','Dia do Gari'],'5-17':['Dia Internacional da Comunicação e Telecomunicações'],'5-18':['Dia Internacional dos Museus'],'5-20':['Dia Mundial da Abelha'],'5-22':['Dia do Apicultor'],'5-25':['Dia da Indústria','Dia do Massagista','Dia do Trabalhador Rural'],'5-27':['Dia do Profissional Liberal'],'5-28':['Dia Mundial do Hambúrguer'],'5-29':['Dia do Estatístico','Dia do Geógrafo'],'5-30':['Dia do Geólogo'],
 '6-1':['Dia da Imprensa','Semana Mundial do Meio Ambiente'],'6-3':['Dia Mundial da Bicicleta'],'6-5':['Dia da Ecologia','Dia Mundial do Meio Ambiente'],'6-7':['Dia Mundial da Segurança Alimentar'],'6-8':['Dia Mundial dos Oceanos'],'6-9':['Dia da Imunização','Dia do Porteiro','Dia do Tenista'],'6-10':['Dia da Língua Portuguesa'],'6-11':['Dia da Marinha Brasileira'],'6-12':['Dia dos Namorados','Dia Mundial contra o Trabalho Infantil'],'6-13':['Dia do Turista','Dia do Economista'],'6-14':['Dia Mundial do Doador de Sangue'],'6-18':['Dia do Químico'],'6-19':['Dia do Cinema Brasileiro'],'6-20':['Dia Mundial do Refugiado','Dia do Vigilante'],'6-21':['Dia Internacional do Yoga','Início do Inverno'],'6-24':['Dia de São João','Dia das Empresas Gráficas'],'6-27':['Dia das Micro, Pequenas e Médias Empresas'],'6-29':['Dia do Pescador'],'6-30':['Dia do Caminhoneiro'],
 '7-1':['Dia da Vacina BCG'],'7-2':['Dia do Bombeiro Brasileiro','Dia do Hospital'],'7-4':['Dia do Operador de Telemarketing'],'7-6':['Dia da Criação do IBGE'],'7-7':['Dia Mundial do Chocolate'],'7-8':['Dia do Panificador'],'7-9':['Revolução Constitucionalista'],'7-10':['Dia da Pizza'],'7-11':['Dia Mundial da População'],'7-13':['Dia do Cantor','Dia Mundial do Rock'],'7-16':['Dia do Comerciante'],'7-19':['Dia Nacional do Futebol'],'7-20':['Dia do Amigo'],'7-25':['Dia do Escritor','Dia do Motorista'],'7-26':['Dia dos Avós'],'7-27':['Dia do Motociclista'],'7-28':['Dia do Agricultor'],'7-30':['Dia Mundial contra o Tráfico de Pessoas'],
 '8-1':['Dia Nacional do Selo'],'8-3':['Dia do Capoeirista'],'8-5':['Dia Nacional da Saúde'],'8-6':['Dia Nacional dos Profissionais da Educação'],'8-9':['Dia dos Pais (2026)','Dia Internacional dos Povos Indígenas'],'8-11':['Dia da Televisão','Dia do Advogado','Dia do Estudante','Dia do Garçom'],'8-12':['Dia Internacional da Juventude','Dia Nacional das Artes'],'8-13':['Dia do Economista','Dia do Psiquiatra'],'8-14':['Dia do Cardiologista'],'8-15':['Dia da Informática','Dia dos Solteiros'],'8-16':['Dia do Filósofo'],'8-18':['Dia do Estagiário'],'8-19':['Dia Mundial da Fotografia','Dia Nacional do Ciclista'],'8-22':['Dia do Folclore'],'8-24':['Dia da Infância'],'8-25':['Dia do Feirante','Dia do Soldado'],'8-27':['Dia do Corretor de Imóveis','Dia do Psicólogo'],'8-28':['Dia da Avicultura','Dia dos Bancários'],'8-29':['Dia Nacional de Combate ao Fumo'],'8-31':['Dia do Nutricionista'],
 '9-1':['Dia do Profissional de Educação Física'],'9-2':['Dia do Repórter Fotográfico'],'9-3':['Dia do Biólogo'],'9-5':['Dia da Amazônia'],'9-6':['Dia do Alfaiate'],'9-7':['Independência do Brasil'],'9-8':['Dia Internacional da Alfabetização'],'9-9':['Dia do Administrador','Dia do Médico Veterinário'],'9-10':['Dia Mundial de Prevenção do Suicídio'],'9-13':['Dia do Programador','Dia do Agrônomo'],'9-15':['Dia do Cliente'],'9-19':['Dia do Teatro'],'9-20':['Dia do Gaúcho'],'9-21':['Dia Internacional da Paz','Dia da Árvore'],'9-22':['Início da Primavera','Dia do Contador'],'9-23':['Dia do Sorvete','Dia do Técnico em Edificações'],'9-25':['Dia Nacional do Trânsito'],'9-27':['Dia Mundial do Turismo','Dia Nacional do Idoso'],'9-29':['Dia do Anunciante'],'9-30':['Dia da Secretária'],
 '10-1':['Dia do Vendedor','Dia Nacional do Idoso'],'10-3':['Dia Mundial do Dentista'],'10-4':['Dia da Natureza','Dia Mundial dos Animais'],'10-5':['Dia Mundial dos Professores','Dia do Empreendedor'],'10-8':['Dia do Nordestino'],'10-9':['Dia Mundial dos Correios'],'10-10':['Dia Mundial da Saúde Mental'],'10-12':['Nossa Senhora Aparecida','Dia das Crianças','Dia do Corretor de Seguros'],'10-13':['Dia do Fisioterapeuta','Dia do Terapeuta Ocupacional'],'10-15':['Dia do Professor'],'10-16':['Dia Mundial da Alimentação'],'10-17':['Dia do Profissional de Propaganda'],'10-18':['Dia do Médico','Dia do Pintor'],'10-19':['Dia do Profissional da Informática'],'10-20':['Dia do Arquivista','Dia do Poeta'],'10-22':['Dia do Enólogo'],'10-23':['Dia do Aviador'],'10-25':['Dia do Dentista Brasileiro'],'10-26':['Dia do Trabalhador da Construção Civil'],'10-28':['Dia do Funcionário Público'],'10-29':['Dia Nacional do Livro'],'10-30':['Dia do Comerciário','Dia do Fisiculturista'],'10-31':['Halloween','Dia Mundial das Cidades'],
 '11-1':['Dia Mundial do Veganismo'],'11-2':['Finados'],'11-3':['Dia do Cabeleireiro'],'11-4':['Dia do Inventor'],'11-5':['Dia da Ciência e Cultura','Dia Nacional do Designer'],'11-7':['Dia do Radialista'],'11-8':['Dia do Radiologista'],'11-9':['Dia do Hoteleiro'],'11-10':['Dia do Trigo'],'11-12':['Dia do Diretor de Escola','Dia do Supermercado'],'11-13':['Dia Mundial da Gentileza'],'11-14':['Dia Mundial do Combate ao Diabetes'],'11-15':['Proclamação da República'],'11-17':['Dia da Criatividade','Dia Internacional do Estudante'],'11-18':['Dia do Conselheiro Tutelar'],'11-19':['Dia Internacional do Homem'],'11-20':['Dia do Biomédico','Dia do Esteticista','Dia Nacional da Consciência Negra'],'11-21':['Dia Mundial da Televisão'],'11-22':['Dia do Músico'],'11-23':['Dia do Engenheiro Eletricista'],'11-25':['Dia Nacional do Doador de Sangue'],'11-27':['Dia do Técnico da Segurança do Trabalho'],'11-29':['Dia Nacional da Onça-Pintada'],'11-30':['Dia do Síndico','Dia do Teólogo'],
 '12-1':['Dia Internacional da Luta contra a AIDS'],'12-2':['Dia da Astronomia','Dia Nacional do Samba','Dia Nacional das Relações Públicas'],'12-3':['Dia Internacional da Pessoa com Deficiência'],'12-4':['Dia da Propaganda'],'12-5':['Dia Internacional dos Voluntários'],'12-7':['Dia do Médico Cirurgião Plástico','Dia Internacional da Aviação Civil'],'12-8':['Dia da Família','Dia da Justiça'],'12-9':['Dia Internacional contra a Corrupção','Dia do Fonoaudiólogo'],'12-10':['Declaração Universal dos Direitos Humanos','Dia do Sociólogo'],'12-11':['Dia do Engenheiro'],'12-13':['Dia do Cego','Dia do Ótico'],'12-15':['Dia do Arquiteto','Dia da Advogada','Dia do Jardineiro'],'12-18':['Dia Internacional dos Migrantes','Dia do Museólogo'],'12-20':['Dia do Mecânico'],'12-21':['Início do Verão','Dia do Atleta'],'12-23':['Dia do Vizinho'],'12-25':['Natal'],'12-28':['Dia do Salva-vidas'],'12-31':['Réveillon','Dia de São Silvestre']
};
let calDynamicEvents=[];
let calDynamicSources=[];
function calEsc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function readCalendarPrefs(){try{return JSON.parse(localStorage.getItem('mivCalendarPrefs')||'{}')}catch(e){return{}}}
function saveCalendarPrefs(p){localStorage.setItem('mivCalendarPrefs',JSON.stringify(p))}
function customCalendarEvents(){const p=readCalendarPrefs(),result={};(p.customEvents||[]).forEach(x=>{const k=`${x.month}-${x.day}`;(result[k]||(result[k]=[])).push(x.label)});return result}
function parseCustomDates(text){const monthNames={janeiro:1,fevereiro:2,março:3,marco:3,abril:4,maio:5,junho:6,julho:7,agosto:8,setembro:9,outubro:10,novembro:11,dezembro:12};const out=[];text.split(/\n|;/).map(x=>x.trim()).filter(Boolean).forEach(line=>{let m=line.match(/^(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*[-–—:]?\s*)(.*)$/i);if(m){out.push({day:+m[1],month:+m[2],label:(m[3]||'Data importante').trim()});return}m=line.match(/^(\d{1,2})\s+de\s+([a-zçãéô]+)(?:\s*[-–—:]?\s*)(.*)$/i);if(m&&monthNames[m[2].toLowerCase()])out.push({day:+m[1],month:monthNames[m[2].toLowerCase()],label:(m[3]||'Data importante').trim()})});return out.filter(x=>x.day>=1&&x.day<=31&&x.month>=1&&x.month<=12)}
async function openCalendar(inline=false){if(!inline){route('home');document.getElementById('calendario-marketing').scrollIntoView({behavior:'smooth'});}calDate=new Date();fillCalSelectors();const local=readCalendarPrefs();renderCalendarNicheSelect(local.niche||state.profile.niche||'');document.getElementById('calCity').value=local.city||state.profile.city||'';document.getElementById('calCustomDates').value=local.customText||'';calDynamicEvents=Array.isArray(local.dynamicEvents)?local.dynamicEvents:[];calDynamicSources=Array.isArray(local.dynamicSources)?local.dynamicSources:[];if(mivUser&&mivSupabase){try{const {data}=await mivSupabase.from('marketing_calendar_profiles').select('*').eq('user_id',mivUser.id).maybeSingle();if(data&&(!window.MivNiche||data.niche===window.MivNiche.value('calNiche'))){renderCalendarNicheSelect(data.niche||selectedWithOther('calNiche'));document.getElementById('calCity').value=data.city||document.getElementById('calCity').value;document.getElementById('calCustomDates').value=data.custom_text||'';calDynamicEvents=Array.isArray(data.dynamic_events)?data.dynamic_events:[];calDynamicSources=Array.isArray(data.dynamic_sources)?data.dynamic_sources:[];saveCalendarPrefs({niche:data.niche||'',city:data.city||'',customText:data.custom_text||'',customEvents:Array.isArray(data.custom_events)?data.custom_events:[],dynamicEvents:calDynamicEvents,dynamicSources:calDynamicSources,savedAt:data.updated_at,dynamicUpdatedAt:data.dynamic_updated_at})}}catch(e){console.warn('[Calendar cloud load]',e)}}renderCalendar();updateCalSavedStatus();renderCalSources()}
function fillCalSelectors(){const m=document.getElementById('calMonth'),y=document.getElementById('calYear');m.innerHTML=calMonths.map((x,i)=>`<option value="${i}" ${i===calDate.getMonth()?'selected':''}>${x}</option>`).join('');const years=[];for(let yr=2025;yr<=2032;yr++)years.push(yr);y.innerHTML=years.map(x=>`<option value="${x}" ${x===calDate.getFullYear()?'selected':''}>${x}</option>`).join('')}
function dynamicEventsFor(year,month,day){return calDynamicEvents.filter(e=>{const d=String(e.date||'').split('-');return +d[0]===year&&+d[1]===month&&+d[2]===day}).map(e=>({name:e.name,type:e.type||'sector',relevance:e.relevance||'medium',reason:e.reason||''}))}
function allEventsFor(month,day){const fixed=calEvents[`${month}-${day}`]||[],custom=customCalendarEvents()[`${month}-${day}`]||[],dyn=dynamicEventsFor(calDate.getFullYear(),month,day);return [...fixed.map(x=>({name:x,type:'base'})),...dyn,...custom.map(x=>({name:x,type:'custom'}))]}
function relevanceFor(name,event){if(event?.relevance)return event.relevance;const niche=(selectedWithOther('calNiche')||state.profile.niche||'').toLowerCase(),n=String(name||'').toLowerCase();const maps={'nutri':['nutri','aliment','saúde','saude','fitness','personal','academia'],'psic':['psic','terap','saúde','saude'],'cardio':['méd','med','saúde','saude','fitness','personal','academia'],'cliente':['loja','comércio','comercio','serviço','servico','agência','agencia','empresa'],'marketing':['marketing','agência','agencia','social media','designer'],'trabalho':['empresa','negócio','negocio','comércio','comercio','serviço','servico'],'fotografia':['fotóg','fotog','marketing','designer','agência','agencia'],'saúde':['méd','med','nutri','psic','fisi','personal','academia','clínica','clinica','saúde','saude'],'mães':['loja','beleza','clínica','clinica','saúde','saude','fitness','aliment','comércio','comercio'],'pais':['loja','beleza','fitness','aliment','comércio','comercio']};for(const [key,terms] of Object.entries(maps))if(n.includes(key)&&terms.some(t=>niche.includes(t)))return'high';return'low'}
function calTypeLabel(t){return t==='custom'?'◆':t==='city'?'●':t==='niche'?'▲':t==='sector'?'■':'●'}
function renderCalendar(){const y=calDate.getFullYear(),m=calDate.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();document.getElementById('calHeading').textContent=`${calMonths[m]} de ${y}`;document.getElementById('calMonth').value=String(m);document.getElementById('calYear').value=String(y);let h=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(x=>`<div class="calHead">${x}</div>`).join('');for(let i=0;i<first;i++)h+='<div class="calBlank" aria-hidden="true"></div>';for(let d=1;d<=days;d++){const es=allEventsFor(m+1,d),high=es.some(e=>relevanceFor(e.name,e)==='high');h+=`<button class="calDay ${high?'recommended':''}" data-calday="${d}"><b>${d}${high?'<em>★</em>':''}</b>${es.slice(0,4).map(e=>`<span class="calEvent ${e.type==='custom'?'custom':e.type==='city'?'city':e.type==='niche'?'niche':''}">${calTypeLabel(e.type)} ${calEsc(e.name)}</span>`).join('')}${es.length>4?`<span class="calMore">+${es.length-4}</span>`:''}</button>`}document.getElementById('calendarGrid').innerHTML=h;document.querySelectorAll('[data-calday]').forEach(el=>el.onclick=()=>showCalIdeas(+el.dataset.calday))}
function suggestAngle(eventName,rel,event){const niche=selectedWithOther('calNiche')||state.profile.niche||'seu negócio';if(event?.reason)return event.reason;if(!eventName)return`Use este dia para uma ação própria da empresa, conteúdo planejado ou relacionamento com o público de ${niche}.`;if(rel==='high')return`Essa data conversa bem com ${niche}. Use-a para criar conteúdo útil, lembrar uma dor real do cliente e conectar naturalmente com o que sua empresa entrega.`;if(rel==='medium')return`Essa data pode render um conteúdo leve para ${niche}. Você pode educar, contar uma história, reconhecer clientes ou parceiros e só depois pensar se existe uma oferta coerente.`;return`Mesmo não tendo uma ligação direta com ${niche}, a data ainda pode ser usada de forma humana: homenageie o profissional, reconheça clientes ou parceiros que tenham relação com o tema e, se fizer sentido, mande uma mensagem simples pelo WhatsApp. Só evite transformar tudo em promoção forçada.`}
function calEventDate(d){return `${calDate.getFullYear()}-${String(calDate.getMonth()+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
function showCalIdeas(d){const es=allEventsFor(calDate.getMonth()+1,d),events=es.length?es:[{name:'Sem data cadastrada — use uma oportunidade própria',type:'empty'}];const paid=hasProAccess()||accessState.purchases.has('calendario')||accessState.purchases.has('tool-calendario');const rows=events.map((e,i)=>{const rel=relevanceFor(e.name,e),label=rel==='high'?'★ Alta relação':rel==='medium'?'Relação média':'Relação baixa';return`<article class="calOpportunity"><div><span class="calSource">${calEsc(e.type==='custom'?'DATA PERSONALIZADA':e.type==='city'?'EVENTO LOCAL':e.type==='niche'?'DATA DO NICHO':e.type==='sector'?'DATA SETORIAL':'DATA DO CALENDÁRIO')}</span><h4>${calEsc(e.name)}</h4><p>${calEsc(suggestAngle(e.name,rel,e))}</p>${paid&&e.type!=='empty'?`<button class="calAiBtn" data-cal-ai="${i}" data-cal-day="${d}">✨ Gerar campanha com MARK.IA</button>`:''}</div><span class="relBadge ${rel}">${label}</span></article>`}).join('');document.getElementById('calIdeas').innerHTML=`<div class="calIdeaBox"><span class="eyebrow">${d} DE ${calMonths[calDate.getMonth()].toUpperCase()}</span><h3>Como aproveitar esta data</h3>${rows}${paid?'':'<div class="calLocked"><div>🔒 <b>Ideias de criativos</b><br><small>Planos pagos</small></div><div>🔒 <b>Campanha e mensagem</b><br><small>Planos pagos</small></div><div>🔒 <b>Oferta + CTA</b><br><small>Planos pagos</small></div><button type="button" class="primary" data-scroll="planos">Ver planos e liberar ideias</button></div>'}<div id="calGeneratedIdea"></div></div>`;document.querySelectorAll('[data-cal-ai]').forEach(btn=>btn.onclick=()=>generateCalendarIdeas(events[+btn.dataset.calAi],+btn.dataset.calDay,btn));document.getElementById('calIdeas').scrollIntoView({behavior:'smooth',block:'nearest'})}
function renderCalSources(){const el=document.getElementById('calSources');if(!el)return;if(!calDynamicSources.length){el.innerHTML='';return}el.innerHTML=`<details><summary>Fontes das datas pesquisadas (${calDynamicSources.length})</summary>${calDynamicSources.map(s=>`<a href="${calEsc(s.url)}" target="_blank" rel="noopener">${calEsc(s.title||s.url)}</a>`).join('')}</details>`}
function updateCalSavedStatus(){const p=readCalendarPrefs(),el=document.getElementById('calSavedStatus');if(!el)return;const n=(p.customEvents||[]).length,dyn=calDynamicEvents.filter(e=>String(e.date||'').startsWith(`${calDate.getFullYear()}-${String(calDate.getMonth()+1).padStart(2,'0')}`)).length;el.textContent=p.savedAt?`Configuração salva · ${n} data(s) própria(s) · ${dyn} data(s) pesquisada(s) neste mês.`:'Configure nicho/cidade e salve para personalizar o calendário.'}
async function saveImportantCalendarDates(){const niche=selectedWithOther('calNiche'),city=document.getElementById('calCity').value.trim(),customText=document.getElementById('calCustomDates').value.trim(),customEvents=parseCustomDates(customText),savedAt=new Date().toISOString(),payload={niche,city,customText,customEvents,dynamicEvents:calDynamicEvents,dynamicSources:calDynamicSources,savedAt};saveCalendarPrefs(payload);if(mivUser&&mivSupabase){const {error}=await mivSupabase.from('marketing_calendar_profiles').upsert({user_id:mivUser.id,niche,city,custom_text:customText,custom_events:customEvents,dynamic_events:calDynamicEvents,dynamic_sources:calDynamicSources,updated_at:savedAt},{onConflict:'user_id'});if(error)console.warn('[Calendar cloud save]',error)}updateCalSavedStatus();renderCalendar();toast(customEvents.length?`${customEvents.length} data(s) importante(s) salva(s).`:'Preferências do calendário salvas.')}
async function refreshCalendarResearch(){if(!mivUser){toast('Entre na sua conta para pesquisar datas do nicho e da cidade.');return}const btn=document.getElementById('calRefreshResearch');btn.disabled=true;btn.textContent='Pesquisando...';try{const niche=selectedWithOther('calNiche'),city=document.getElementById('calCity').value.trim();const {data:{session}}=await mivSupabase.auth.getSession();const r=await fetch('/api/calendar-ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session?.access_token||''}`},body:JSON.stringify({action:'discover_events',year:calDate.getFullYear(),month:calDate.getMonth()+1,niche,city})});const data=await r.json();if(!r.ok)throw new Error(data.error||'Falha na pesquisa');const prefix=`${calDate.getFullYear()}-${String(calDate.getMonth()+1).padStart(2,'0')}`;calDynamicEvents=[...calDynamicEvents.filter(e=>!String(e.date||'').startsWith(prefix)),...(data.events||[])];calDynamicSources=data.sources||[];const p=readCalendarPrefs();saveCalendarPrefs({...p,niche,city,dynamicEvents:calDynamicEvents,dynamicSources:calDynamicSources,dynamicUpdatedAt:new Date().toISOString(),savedAt:new Date().toISOString()});if(mivUser&&mivSupabase)await mivSupabase.from('marketing_calendar_profiles').upsert({user_id:mivUser.id,niche,city,custom_text:document.getElementById('calCustomDates').value.trim(),custom_events:parseCustomDates(document.getElementById('calCustomDates').value),dynamic_events:calDynamicEvents,dynamic_sources:calDynamicSources,dynamic_updated_at:new Date().toISOString(),updated_at:new Date().toISOString()},{onConflict:'user_id'});renderCalendar();renderCalSources();updateCalSavedStatus();toast(`${(data.events||[]).length} data(s) contextual(is) encontrada(s) para o mês.`)}catch(e){console.error(e);toast(e.message||'Não foi possível pesquisar eventos agora.')}finally{btn.disabled=false;btn.textContent='↻ Atualizar datas do nicho/cidade'}}
async function generateCalendarIdeas(event,d,btn){if(!mivUser){toast('Entre na sua conta para gerar campanhas.');return}btn.disabled=true;btn.textContent='MARK.IA criando...';const target=document.getElementById('calGeneratedIdea');target.innerHTML='<div class="calAiLoading">Analisando empresa, data e oportunidade...</div>';try{const {data:{session}}=await mivSupabase.auth.getSession();const r=await fetch('/api/calendar-ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session?.access_token||''}`},body:JSON.stringify({action:'generate_ideas',event:event.name,date:calEventDate(d),reason:event.reason||suggestAngle(event.name,relevanceFor(event.name,event),event),niche:selectedWithOther('calNiche'),city:document.getElementById('calCity').value.trim()})});const data=await r.json();if(r.status===403){openPlanPaywall('Ideias completas do Calendário');return}if(!r.ok)throw new Error(data.error||'Falha ao gerar campanha');const x=data.idea||{},list=v=>Array.isArray(v)?v:[];target.innerHTML=`<div class="calAiResult"><span class="eyebrow">MARK.IA · CAMPANHA PERSONALIZADA</span><h3>${calEsc(x.campaign?.name||event.name)}</h3><p><b>Estratégia:</b> ${calEsc(x.strategy||'')}</p><div class="calAiCols"><div><h4>Ideias de criativos</h4><ul>${list(x.creative_ideas).map(i=>`<li>${calEsc(i)}</li>`).join('')}</ul></div><div><h4>Campanha</h4><p><b>Objetivo:</b> ${calEsc(x.campaign?.objective||'')}</p><p><b>Mecânica:</b> ${calEsc(x.campaign?.mechanic||'')}</p></div></div><h4>Mensagem sugerida</h4><p class="calCopy">${calEsc(x.copy||'')}</p><p><b>CTA:</b> ${calEsc(x.cta||'')}</p><p><b>Canais:</b> ${list(x.channels).map(calEsc).join(' · ')}</p><p><b>Timing:</b> ${list(x.timing).map(calEsc).join(' · ')}</p>${list(x.avoid).length?`<p><b>Evite:</b> ${list(x.avoid).map(calEsc).join(' · ')}</p>`:''}<button class="secondary" id="calSaveIdea">Salvar ideia na Minha Central</button></div>`;document.getElementById('calSaveIdea')?.addEventListener('click',()=>saveCalendarIdea(event,d,x))}catch(e){console.error(e);target.innerHTML=`<div class="calAiError">${calEsc(e.message||'Não foi possível gerar a campanha agora.')}</div>`}finally{btn.disabled=false;btn.textContent='✨ Gerar campanha com MARK.IA'}}
async function saveCalendarIdea(event,d,idea){if(!mivUser||!mivSupabase)return;const {error}=await mivSupabase.from('marketing_calendar_saved_ideas').upsert({user_id:mivUser.id,event_date:calEventDate(d),event_name:event.name,event_type:event.type||'base',idea},{onConflict:'user_id,event_date,event_name'});if(error){console.warn(error);toast('Não foi possível salvar agora.');return}toast('Ideia salva no seu calendário.');}
function bindCalendar(){document.getElementById('calClose')?.addEventListener('click',()=>document.getElementById('calendarModal').classList.remove('open'));document.getElementById('calPrev')?.addEventListener('click',()=>{calDate=new Date(calDate.getFullYear(),calDate.getMonth()-1,1);fillCalSelectors();renderCalendar();updateCalSavedStatus()});document.getElementById('calNext')?.addEventListener('click',()=>{calDate=new Date(calDate.getFullYear(),calDate.getMonth()+1,1);fillCalSelectors();renderCalendar();updateCalSavedStatus()});document.getElementById('calToday')?.addEventListener('click',()=>{calDate=new Date();fillCalSelectors();renderCalendar();updateCalSavedStatus()});document.getElementById('calMonth')?.addEventListener('change',e=>{calDate=new Date(calDate.getFullYear(),Number(e.target.value),1);renderCalendar();updateCalSavedStatus()});document.getElementById('calYear')?.addEventListener('change',e=>{calDate=new Date(Number(e.target.value),calDate.getMonth(),1);renderCalendar();updateCalSavedStatus()});document.getElementById('calSaveImportant')?.addEventListener('click',saveImportantCalendarDates);document.getElementById('calRefreshResearch')?.addEventListener('click',refreshCalendarResearch);bindNicheSelectWithOther('calNiche',renderCalendar);document.getElementById('calendarModal')?.addEventListener('click',e=>{if(e.target.id==='calendarModal')e.currentTarget.classList.remove('open')})}
bindCalendar();
bindMonthlyPlan();

// V13.4 — autenticação real via Supabase
const authModal=document.getElementById('authModal');
let mivSupabase=null;
let mivPasswordRecovery=false;
const MIV_PRODUCTION_ORIGIN='https://miv-ecosystem.vercel.app';
function authRedirectUrl(){
 const local=['localhost','127.0.0.1','0.0.0.0'].includes(location.hostname);
 const origin=local?MIV_PRODUCTION_ORIGIN:location.origin;
 return origin+location.pathname;
}
function hasProAccess(){const plan=currentPlanKey();return plan.includes('pro')||plan.includes('premium')}
function normalizeAccessItemId(id){const key=String(id||'').trim().toLowerCase();const aliases={'script-whatsapp':'whatsapp','whatsapp-script':'whatsapp','mark-ia':'mark'};return aliases[key]||key}
function hasItemAccess(item){if(!item)return false;if(item.id==='monthly-strategy-plan')return hasMonthlyPlanAccess();if(item.access==='Grátis')return true;if(item.access==='Premium')return hasPremiumAccess()||accessState.purchases.has(normalizeAccessItemId(item.id));if(hasProAccess())return true;return accessState.purchases.has(normalizeAccessItemId(item.id))}
function normalizePlanValue(plan){const key=String(plan||'').trim().toLowerCase();return key.includes('premium')?'premium':key.includes('pro')?'pro':key==='pending'?'pending':key==='past_due'?'past_due':'free'}
function planLabel(){const plan=currentPlanKey();return plan.includes('premium')?'Premium':plan.includes('pro')?'Pro':plan==='pending'?'Processando':plan==='past_due'?'Pagamento pendente':'Grátis'}
function openPlanPaywall(title){const fake={id:'plan-gate',title:title||'Conteúdo Pro',price:'Plano Pro'};state.current=fake;document.getElementById('payTitle').textContent=fake.title;document.getElementById('singlePrice').textContent='Plano Pro';document.getElementById('paywall').classList.add('show');document.getElementById('overlay').classList.add('show')}
async function loadAccessFromSupabase(){
 accessState.plan='free';accessState.subscription=null;accessState.purchases=new Set();accessState.ready=false;
 renderAccessUI();
 if(!mivUser||!mivSupabase){accessState.ready=true;renderAccessUI();return}
 const now=new Date().toISOString();
 const [{data:subs,error:se},{data:buys,error:be}]=await Promise.all([
  mivSupabase.from('user_subscriptions').select('id,plan,status,current_period_end,next_payment_date,created_at,cancel_at_period_end,scheduled_plan,scheduled_change_at,provider,provider_subscription_id').eq('user_id',mivUser.id).in('status',['active','pending','past_due']).order('created_at',{ascending:false}).limit(1),
  mivSupabase.from('user_purchases').select('item_id,status').eq('user_id',mivUser.id).eq('status','paid')
 ]);
 if(se)console.warn('[MIV access subscription]',se);if(be)console.warn('[MIV access purchases]',be);
 const sub=(subs||[])[0]||null;
 if(sub?.status==='active'&&['pro','premium'].includes(normalizePlanValue(sub.plan))){accessState.plan=normalizePlanValue(sub.plan);accessState.subscription=sub}
 else if(sub?.status==='pending'){accessState.plan='pending';accessState.subscription=sub}
 else if(sub?.status==='past_due'){accessState.plan='past_due';accessState.subscription=sub}
 accessState.purchases=new Set((buys||[]).map(x=>normalizeAccessItemId(x.item_id)));
 accessState.ready=true;
 renderAccessUI();renderTracks();try{renderAnalyses()}catch(e){}maybeRenderCentral();
}
let subscriptionConfirming=false;
async function syncMySubscription({showStatus=false}={}){
 if(subscriptionConfirming||!mivUser||!mivSupabase)return false;
 subscriptionConfirming=true;
 let box=null;
 try{
  if(showStatus){
   box=document.createElement('div');box.id='subscriptionConfirmBox';box.style.cssText='position:fixed;inset:0;background:rgba(10,18,20,.72);z-index:99999;display:grid;place-items:center;padding:24px';
   box.innerHTML='<div style="background:#fff;border-radius:22px;padding:28px;max-width:420px;width:100%;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.25)"><h2 style="margin:0 0 10px">Confirmando sua assinatura…</h2><p style="margin:0;color:#65706d">Estamos verificando a confirmação do Mercado Pago. Isso pode levar alguns segundos.</p></div>';
   document.body.appendChild(box);
  }
  const {data:{session}}=await mivSupabase.auth.getSession();
  const r=await fetch('/api/sync-my-subscription',{method:'POST',headers:{Authorization:`Bearer ${session?.access_token||''}`}});
  const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Falha ao confirmar assinatura');
  if(d?.subscription?.status==='active'&&['pro','premium'].includes(normalizePlanValue(d.subscription.plan))){accessState.plan=normalizePlanValue(d.subscription.plan);accessState.subscription=d.subscription;accessState.ready=true;renderAccessUI();renderTracks();maybeRenderCentral()}
  await loadAccessFromSupabase();
  maybeRenderCentral();
  if(showStatus&&box){
   const active=hasProAccess();
   box.querySelector('div').innerHTML=active?`<h2 style="margin:0 0 10px">${planLabel()} liberado ✓</h2><p style="margin:0 0 18px;color:#65706d">Sua assinatura foi confirmada e o acesso já está disponível.</p><button id="subscriptionConfirmClose" class="open">Ir para Minha Central</button>`:'<h2 style="margin:0 0 10px">Pagamento em processamento</h2><p style="margin:0 0 18px;color:#65706d">O Mercado Pago ainda está finalizando a confirmação. Sua Central verificará novamente automaticamente.</p><button id="subscriptionConfirmClose" class="open">Continuar</button>';
   box.querySelector('#subscriptionConfirmClose').onclick=()=>{box.remove();route('central')};
  }
  return hasProAccess();
 }catch(e){console.warn('[MIV subscription auto sync]',e);if(box)box.remove();return false}finally{subscriptionConfirming=false}
}
let purchaseConfirming=false;
function getPaymentReturnParams(){
 const params=new URLSearchParams(location.search);
 const hashParts=String(location.hash||'').split('&');
 if(hashParts.length>1){
  const hashParams=new URLSearchParams(hashParts.slice(1).join('&'));
  hashParams.forEach((value,key)=>{if(!params.has(key))params.set(key,value)});
 }
 return params;
}
async function syncSinglePurchaseReturn({showStatus=false}={}){
 if(purchaseConfirming||!mivUser||!mivSupabase)return false;
 const params=getPaymentReturnParams();
 const status=String(params.get('status')||params.get('collection_status')||params.get('payment')||'').toLowerCase();
 const paymentId=params.get('payment_id')||params.get('collection_id');
 if(!paymentId||!['success','approved'].includes(status))return false;
 purchaseConfirming=true;
 let box=null;
 try{
  if(showStatus){
   box=document.createElement('div');box.id='purchaseConfirmBox';box.style.cssText='position:fixed;inset:0;background:rgba(10,18,20,.72);z-index:99999;display:grid;place-items:center;padding:24px';
   box.innerHTML='<div style="background:#fff;border-radius:22px;padding:28px;max-width:420px;width:100%;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.25)"><h2 style="margin:0 0 10px">Confirmando sua compra…</h2><p style="margin:0;color:#65706d">Estamos verificando o pagamento aprovado no Mercado Pago.</p></div>';
   document.body.appendChild(box);
  }
  const {data:{session}}=await mivSupabase.auth.getSession();
  const r=await fetch('/api/create-mercadopago-preference',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session?.access_token||''}`},body:JSON.stringify({action:'sync_purchase',payment_id:paymentId,collection_id:params.get('collection_id')||''})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||'Falha ao confirmar compra');
  await loadAccessFromSupabase();
  maybeRenderCentral();
  if(showStatus&&box){
   box.querySelector('div').innerHTML=d.synced?`<h2 style="margin:0 0 10px">Item liberado ✓</h2><p style="margin:0 0 18px;color:#65706d">Sua compra foi confirmada e já está disponível na sua conta.</p><button id="purchaseConfirmClose" class="open">Ir para Minha Central</button>`:'<h2 style="margin:0 0 10px">Compra em processamento</h2><p style="margin:0 0 18px;color:#65706d">O Mercado Pago ainda está finalizando a confirmação. Atualize sua Central em alguns segundos.</p><button id="purchaseConfirmClose" class="open">Continuar</button>';
   box.querySelector('#purchaseConfirmClose').onclick=()=>{box.remove();route('central')};
  }
  return !!d.synced;
 }catch(e){console.warn('[MIV purchase auto sync]',e);if(box)box.remove();toast(e.message||'Não foi possível confirmar a compra agora.');return false}
 finally{
  purchaseConfirming=false;
  if(String(location.search||'').includes('payment='))history.replaceState(null,'',location.pathname+(location.hash?location.hash.split('&')[0]:''));
 }
}
async function autoConfirmSubscriptionReturn(){
 if(!mivUser||!mivSupabase)return;
 const qs=new URLSearchParams(location.search);const returning=qs.get('subscription')==='return';
 if(returning){
  history.replaceState(null,'',location.pathname+location.hash);
  for(let i=0;i<3;i++){const ok=await syncMySubscription({showStatus:i===0});if(ok)break;await new Promise(r=>setTimeout(r,2200))}
 }else{
  const {data}=await mivSupabase.from('user_subscriptions').select('id').eq('user_id',mivUser.id).eq('status','pending').limit(1);
  if(data?.length)await syncMySubscription();
 }
}
function formatSubscriptionDate(v){if(!v)return '—';try{return new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(v))}catch{return '—'}}
function subscriptionStatusLabel(sub){if(!sub)return 'Sem assinatura';if(sub.cancel_at_period_end)return 'Cancelamento programado';if(sub.scheduled_plan)return 'Mudança programada';return sub.status==='active'?'Ativa':sub.status==='pending'?'Processando':sub.status==='past_due'?'Pagamento pendente':sub.status==='canceled'?'Cancelada':sub.status}
function renderSubscriptionManager(){
 const box=document.getElementById('subscriptionManager');if(!box)return;
 const sub=accessState.subscription;
 const activePlan=normalizePlanValue(accessState.plan);
 if(!mivUser||!sub||!['pro','premium'].includes(activePlan)){box.hidden=true;return}
 box.hidden=false;
 const cfg=subscriptionPlans[activePlan]||{};
 document.getElementById('subscriptionPlanName').textContent=activePlan==='premium'?'Premium':'PRO';
 document.getElementById('subscriptionPlanPrice').textContent=Number(cfg.price_cents)>0?moneyCents(cfg.price_cents):'—';
 document.getElementById('subscriptionNextCharge').textContent=sub.cancel_at_period_end?'Não haverá nova cobrança':formatSubscriptionDate(sub.next_payment_date||sub.current_period_end);
 document.getElementById('subscriptionHumanStatus').textContent=subscriptionStatusLabel(sub);
 const status=document.getElementById('subscriptionStatusBadge');status.textContent=sub.cancel_at_period_end?'Encerrando':sub.status==='active'?'Ativa':'Processando';status.className='subscriptionStatus '+(sub.status==='pending'?'pending':sub.cancel_at_period_end?'canceled':'');
 const text=document.getElementById('subscriptionManagerText');text.textContent=sub.cancel_at_period_end?'Sua renovação foi cancelada. O acesso continua até o fim do período já pago.':'A cobrança e o acesso são sincronizados automaticamente com o Mercado Pago.';
 const notice=document.getElementById('subscriptionNotice');notice.hidden=true;notice.textContent='';
 if(sub.scheduled_plan==='pro'){
  notice.hidden=false;notice.textContent=`Downgrade para PRO programado para ${formatSubscriptionDate(sub.scheduled_change_at)}. Até lá, seu acesso Premium continua normal.`;
 }
 const up=document.getElementById('subscriptionUpgradeBtn'),down=document.getElementById('subscriptionDowngradeBtn'),undo=document.getElementById('subscriptionUndoDowngradeBtn'),cancel=document.getElementById('subscriptionCancelBtn');
 up.hidden=activePlan!=='pro'||!!sub.cancel_at_period_end;
 down.hidden=activePlan!=='premium'||!!sub.scheduled_plan||!!sub.cancel_at_period_end;
 undo.hidden=sub.scheduled_plan!=='pro'||!!sub.cancel_at_period_end;
 cancel.hidden=!!sub.cancel_at_period_end;
 if(up)up.onclick=()=>startSubscription('premium');
 if(down){down.onclick=()=>scheduleDowngrade();down.style.cssText='background:none;border:0;box-shadow:none;padding:4px 0;color:#75807d;text-decoration:underline;text-underline-offset:3px;font:inherit;font-size:13px;cursor:pointer'}
 if(undo)undo.onclick=()=>undoDowngrade();
 if(cancel){cancel.onclick=()=>cancelCurrentSubscription();cancel.style.cssText='background:none;border:0;box-shadow:none;padding:4px 0;color:#8a9290;text-decoration:underline;text-underline-offset:3px;font:inherit;font-size:13px;cursor:pointer'}
}
function renderAccessUI(){
 const activePlan=normalizePlanValue(accessState.plan);
 document.body.dataset.plan=activePlan;
 const badge=document.getElementById('centralPlanBadge'),desc=document.getElementById('centralPlanDesc');
 const checking=!!mivUser&&!accessState.ready;
 if(badge)badge.textContent=checking?'Verificando…':planLabel();
 if(desc)desc.textContent=checking?'Confirmando seu plano e seus acessos…':activePlan==='pending'?'Sua assinatura está em processamento. O acesso pago será liberado após confirmação do Mercado Pago.':activePlan==='past_due'?'Há uma pendência de pagamento na assinatura. Itens Pro ficam protegidos até regularização.':hasProAccess()?'Itens Pro estão liberados nesta conta.':accessState.purchases.size?`${accessState.purchases.size} item(ns) avulso(s) liberado(s).`:'Conteúdos gratuitos liberados. Itens Pro continuam protegidos.';
  const proBtns=[document.getElementById('planProBtn'),document.getElementById('centralPlanProBtn')].filter(Boolean),premiumBtns=[document.getElementById('planPremiumBtn'),document.getElementById('centralPlanPremiumBtn')].filter(Boolean);
  proBtns.forEach(proBtn=>{proBtn.textContent=activePlan==='pro'?'Plano atual':activePlan==='premium'?'Downgrade para PRO':'Quero acesso Pro';proBtn.disabled=activePlan==='pro'});
  premiumBtns.forEach(premiumBtn=>{premiumBtn.textContent=activePlan==='premium'?'Plano atual':activePlan==='pro'?'Fazer upgrade para Premium':'Quero acesso Premium';premiumBtn.disabled=activePlan==='premium'});
 try{renderSubscriptionManager()}catch(e){console.warn('[MIV subscription manager]',e)}
}
let mivUser=null;
let mivActiveCompanyId=null;
let mivCompanySyncing=false;
let mivHydratingAuth=false;
function authStatus(id,msg,type=''){const el=document.getElementById(id);if(!el)return;el.textContent=msg||'';el.className='authStatus '+type}
function friendlyAuthError(err){const m=(err?.message||'').toLowerCase();if(m.includes('invalid login'))return 'E-mail ou senha incorretos.';if(m.includes('already registered'))return 'Este e-mail já possui uma conta.';if(m.includes('password'))return 'A senha precisa atender aos requisitos de segurança.';if(m.includes('email'))return 'Verifique o endereço de e-mail informado.';return err?.message||'Não foi possível concluir. Tente novamente.'}
function maybeRenderCentral(){if(!mivHydratingAuth&&state.route==='central')renderCentral()}
function runPendingAuthAction(){
 const action=pendingAuthAction;if(!action)return false;pendingAuthAction=null;
 if(action.type==='journeyCentral'){route('central');return true;}
 if(action.type==='commerce'){window.MivCommerce?.open(action.itemId);return true;}
 if(action.type==='refreshTrends'){route('home');setTimeout(()=>{document.getElementById('tendencias')?.scrollIntoView({behavior:'smooth',block:'start'});refreshMarketTrends()},180);return true}
 if(action.type==='refreshCompetitors'){route('home');setTimeout(()=>{document.getElementById('concorrentes')?.scrollIntoView({behavior:'smooth',block:'start'});refreshCompetitors(!!action.suggest,action.channel||'',action.link||'')},180);return true}
 if(action.type==='diagnosis'){setTimeout(()=>window.MivEvolution?.openSolution(action.pointId,action.cardId),180);return true}
 if(action.type==='diagnosisCard'){setTimeout(()=>window.MivEvolution?.openCard(action.cardId),180);return true}
 if(action.type==='diagnosisComplete'){route('analises');setTimeout(()=>window.MivEvolution?.openComplete(action.step||0),180);return true}
 if(action.type==='paywall'&&action.itemId){route('home');setTimeout(()=>{const item=getItem(action.itemId),escaped=window.CSS&&CSS.escape?CSS.escape(action.itemId):String(action.itemId).replace(/"/g,'\\"');if(item){document.querySelector(`[data-open="${escaped}"]`)?.scrollIntoView({behavior:'smooth',block:'center'});openPaywall(item)}},180);return true}
 if(action.type==='openItem'&&action.itemId){route('home');setTimeout(()=>openItem(action.itemId),180);return true}
 return false;
}
let dynamicCatalogReady=false;
async function loadNicheHeros(){
 if(!mivSupabase)return;
 try{
  const {data,error}=await mivSupabase.from('niche_heros').select('*').eq('active',true).order('sort_order');
  if(error)throw error;
  nicheHeroRows=data||[];
  applyTheme(state.profile.niche,state.profile.theme);
 }catch(e){console.warn('[MIV niche heros] fallback local',e)}
}
async function loadDynamicCatalog(){
 if(!mivSupabase)return false;
 try{
  const {data:cats,error:ce}=await mivSupabase.from('ecosystem_categories').select('shelf_key,title,active,sort_order').order('sort_order');
  const {data:rows,error:re}=await mivSupabase.from('ecosystem_cards').select('*').order('sort_order');
  if(ce||re){console.warn('[MIV catalog] fallback local',ce||re);return false}
  if(!rows?.length)return false;
  const byId=new Map(items.map(x=>[x.id,x]));
  for(const r of rows){
   const target=byId.get(r.item_id);
   const data={id:r.item_id,cat:r.cat||'',format:r.format||'',access:r.access_level||'Grátis',price:Number.isInteger(r.price_cents)&&r.price_cents>=0?new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(r.price_cents/100):r.price_label||'',price_cents:r.price_cents,icon:r.icon||'◆',tag:r.tag||'',title:r.title||r.item_id,desc:r.description||'',img:r.image_url||'',special:r.special||null,_dbActive:r.active!==false,_shelf:r.shelf_key,_sort:Number(r.sort_order||0)};
   if(target)Object.assign(target,data);else{items.push(data);byId.set(data.id,data)}
  }
  Object.keys(bases).forEach(k=>bases[k].splice(0,bases[k].length));
  rows.filter(r=>r.active!==false).sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)).forEach(r=>{if(bases[r.shelf_key]&&!bases[r.shelf_key].includes(r.item_id))bases[r.shelf_key].push(r.item_id)});
  dynamicCatalogReady=true;
  try{renderTracks();maybeRenderCentral()}catch(e){console.warn('[MIV catalog render]',e)}
  if(window.MivCommerce)await window.MivCommerce.load();
  return true;
 }catch(e){console.warn('[MIV catalog]',e);return false}
}

let learningRows=[],learningTracksRows=[],centralExtras={ideas:[],purchases:[],progress:[]};
function youtubeIdFromUrl(url){const s=String(url||'');const m=s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,})/);return m?m[1]:''}
function openLearningVideo(item){
 const modal=document.getElementById('videoModal'),overlay=document.getElementById('videoOverlay'),wrap=document.getElementById('videoFrameWrap');if(!modal||!overlay||!wrap)return;
 document.getElementById('videoTitle').textContent=item.title||'Aula MivCast';
 document.getElementById('videoDesc').textContent=item.desc||'';
 document.getElementById('videoLabel').textContent=`APRENDA & APLIQUE · ${String(item.format||'VÍDEO').toUpperCase()}`;
 wrap.innerHTML=item.learningVideoId?`<iframe src="https://www.youtube.com/embed/${item.learningVideoId}?autoplay=1" title="${markEsc(item.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`:`<div class="videoFallback"><div><strong>Vídeo individual ainda não cadastrado.</strong><br><a href="${markEsc(item.learningExternal||'https://www.youtube.com/@mivcast')}" target="_blank" rel="noopener">Abrir canal MivCast</a></div></div>`;
 modal.classList.add('show');overlay.classList.add('show');
}
function closeLearningVideo(){document.getElementById('videoModal')?.classList.remove('show');document.getElementById('videoOverlay')?.classList.remove('show');const wrap=document.getElementById('videoFrameWrap');if(wrap)wrap.innerHTML=''}
async function loadLearningContent(){
 if(!mivSupabase)return;
 try{
  const cr=await mivSupabase.from('learning_content').select('*').eq('active',true).order('featured',{ascending:false}).order('sort_order');
  if(cr.error)throw cr.error;learningRows=cr.data||[];learningTracksRows=[];
  const existing=new Map(items.map(x=>[x.id,x]));
  learningRows.forEach(r=>{
   const data={id:'learn-'+r.slug,cat:r.area||'Aprenda & Aplique',format:r.format||'Conteúdo',access:r.access_level||'Grátis',price:r.price_label||'',icon:'◆',tag:r.area||'Aprendizado',title:r.title,desc:r.excerpt||'',img:r.image_url||imgs.learning,special:null,learningBody:r.body||'',learningExternal:r.external_url||'',learningVideoId:youtubeIdFromUrl(r.external_url),learningArea:r.area||'',learningLevel:r.level||'Todos',learningNiche:r.niche||'Todos',_learning:true};
   const target=existing.get(data.id);if(target)Object.assign(target,data);else{items.push(data);existing.set(data.id,data)}
  });
  const dynamicIds=learningRows.map(r=>'learn-'+r.slug);bases.learn.splice(0,bases.learn.length,...[...bases.learn.filter(id=>!String(id).startsWith('learn-')),...dynamicIds]);
  renderLearn();
 }catch(e){console.warn('[MIV learning]',e)}
}
function renderLearningTracks(){const el=document.getElementById('learningTracks');if(!el)return;el.innerHTML=learningTracksRows.slice(0,9).map(t=>`<article class="learningTrackCard"><small>TRILHA</small><h3>${t.title}</h3><p>${t.description||''}</p>${t.audience?`<p><b>Para:</b> ${t.audience}</p>`:''}</article>`).join('')}
function populateLearningAreas(){const sel=document.getElementById('learnArea');if(!sel)return;const current=sel.value;const areas=[...new Set(learningRows.map(x=>x.area).filter(Boolean))].sort();sel.innerHTML='<option value="Todos">Todas as áreas</option>'+areas.map(a=>`<option>${a}</option>`).join('');if([...sel.options].some(o=>o.value===current))sel.value=current}
async function loadCentralExtras(){
 if(!mivUser||!mivSupabase){centralExtras={ideas:[],purchases:[],progress:[]};return}
 try{const [a,b,c]=await Promise.all([
  mivSupabase.from('marketing_calendar_saved_ideas').select('*').eq('user_id',mivUser.id).order('created_at',{ascending:false}).limit(12),
  mivSupabase.from('user_purchases').select('item_id,item_type,status,amount_cents,provider,purchased_at').eq('user_id',mivUser.id).eq('status','paid').order('purchased_at',{ascending:false}).limit(30),
  mivSupabase.from('user_progress').select('progress_type,item_id,data,updated_at').eq('user_id',mivUser.id).order('updated_at',{ascending:false}).limit(50)
 ]);centralExtras={ideas:a.data||[],purchases:b.data||[],progress:c.data||[]}}catch(e){console.warn('[MIV central extras]',e)}
}
function renderCentralExtras(){
 const cont=document.getElementById('centralContinue'),rec=document.getElementById('centralRecommendations'),ideas=document.getElementById('centralCalendarIdeas'),purchasesEl=document.getElementById('centralPurchases');if(!cont)return;
 const progress=centralExtras.progress.filter(x=>x.progress_type==='analysis').slice(0,6);
 cont.innerHTML=progress.length?progress.map(x=>{const [id,sub='']=String(x.item_id||'').split(':');const a=analyses.find(z=>z[0]===id);return `<article class="centralMiniCard"><small>ANÁLISE EM ANDAMENTO</small><h3>${a?.[2]||id}${sub?' · '+sub:''}</h3><p>Última atualização: ${new Date(x.updated_at).toLocaleDateString('pt-BR')}</p><button class="outline" data-continue-analysis="${id}" data-continue-sub="${sub}">Continuar análise →</button></article>`}).join(''):'<div class="empty">Quando você iniciar uma análise, ela aparecerá aqui para continuar depois.</div>';
 cont.classList.toggle('centralCarousel',progress.length>0);
 cont.querySelectorAll('[data-continue-analysis]').forEach(b=>b.onclick=()=>startAnalysis(b.dataset.continueAnalysis,b.dataset.continueSub||''));
 const ids=recommended().slice(0,4),cards=ids.map(getItem).filter(Boolean);rec.innerHTML=cards.length?cards.map(card).join(''):'<div class="empty">Complete o Perfil da Empresa para melhorar as recomendações.</div>';rec.classList.toggle('centralCarousel',cards.length>0);bindCards();
 const calendarCard='<article class="centralMiniCard calendarEntryCard"><small>CALENDÁRIO INTELIGENTE</small><h3>Planejar próximas campanhas</h3><p>Abra o calendário para ver datas úteis, ideias sazonais e oportunidades de ação para o seu nicho.</p><button class="primary" data-open-calendar>Abrir calendário →</button></article>';
 ideas.innerHTML=calendarCard+(centralExtras.ideas.length?centralExtras.ideas.slice(0,6).map(x=>`<article class="centralMiniCard"><small>${new Date(x.event_date+'T12:00:00').toLocaleDateString('pt-BR')}</small><h3>${x.event_name}</h3><p>${String(x.idea?.summary||x.idea?.strategy||'Ideia de campanha salva no calendário.').slice(0,180)}</p><button class="outline" data-open-calendar>Ver calendário →</button></article>`).join(''):'');
 ideas.classList.add('centralCarousel');
 ideas.querySelectorAll('[data-open-calendar]').forEach(b=>b.onclick=openCalendar);
 purchasesEl.innerHTML=centralExtras.purchases.length?centralExtras.purchases.map(x=>{const it=getItem(normalizeAccessItemId(x.item_id));return `<article class="centralMiniCard"><small>LIBERADO</small><h3>${it?.title||x.item_id}</h3><p>${x.amount_cents!=null?'Compra de R$ '+(x.amount_cents/100).toFixed(2).replace('.',','):'Acesso liberado'} · ${new Date(x.purchased_at).toLocaleDateString('pt-BR')}</p>${it?`<button class="outline" data-open="${it.id}">Abrir →</button>`:''}</article>`}).join(''):'<div class="empty">Nenhuma compra avulsa registrada nesta conta.</div>';purchasesEl.classList.toggle('centralCarousel',centralExtras.purchases.length>0);bindCards();
}

async function initSupabase(){
 try{
  const r=await fetch('/api/config',{cache:'no-store'});if(!r.ok)throw new Error('Configuração indisponível.');
  const c=await r.json();if(!c.supabaseUrl||!c.supabasePublishableKey)throw new Error('Variáveis do Supabase não encontradas no Vercel.');
  if(!window.supabase?.createClient)throw new Error('Biblioteca Supabase não carregou.');
  mivSupabase=window.supabase.createClient(c.supabaseUrl,c.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  mivSupabase.auth.onAuthStateChange((event,session)=>{
   if(event==='PASSWORD_RECOVERY'){mivPasswordRecovery=true;setTimeout(()=>openAuth('reset'),0);}
   else if(session&&!mivPasswordRecovery)closeAuth();
   setTimeout(()=>applyAuthSession(session),0);
  });
  await loadDynamicCatalog();
  await loadSubscriptionPlans();
  await loadNicheHeros();
  await loadLearningContent();populateLearningAreas();
  const {data}=await mivSupabase.auth.getSession();await applyAuthSession(data.session);
 }catch(err){console.error('[MIV Supabase]',err);authStatus('loginStatus','Conexão com a conta indisponível. Recarregue a página.','error')}
}

function splitCityState(value=''){
 const raw=String(value||'').trim();
 if(!raw)return {city:null,state:null};
 const parts=raw.split('/').map(x=>x.trim()).filter(Boolean);
 if(parts.length>=2)return {city:parts.slice(0,-1).join(' / '),state:parts.at(-1).toUpperCase().slice(0,2)};
 return {city:raw,state:null};
}
function numericFromBR(value){
 let s=String(value||'').trim();if(!s)return null;
 s=s.replace(/[^0-9,.-]/g,'');
 if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');
 const n=Number(s);return Number.isFinite(n)?n:null;
}
function integerFromText(value){const m=String(value||'').match(/-?\d+/);return m?Number(m[0]):null}
function mirrorCompanyProfile(p){
 if(p&&Object.keys(p).length)localStorage.setItem('mivCompanyProfile',JSON.stringify(p));
 else localStorage.removeItem('mivCompanyProfile');
}
async function persistFavorite(type,itemId,adding){
 if(!mivUser||!mivSupabase)return;
 if(adding){const {error}=await mivSupabase.from('user_favorites').upsert({user_id:mivUser.id,company_id:mivActiveCompanyId||null,item_type:type,item_id:itemId},{onConflict:'user_id,item_type,item_id'});if(error)throw error}
 else{const {error}=await mivSupabase.from('user_favorites').delete().eq('user_id',mivUser.id).eq('item_type',type).eq('item_id',itemId);if(error)throw error}
}
async function loadFavoritesFromSupabase(){
 if(!mivUser||!mivSupabase)return;
 const localItems=[...state.favorites],localAnalyses=[...state.analysisFav];
 const {data,error}=await mivSupabase.from('user_favorites').select('item_type,item_id').eq('user_id',mivUser.id);
 if(error){console.warn('[MIV favorites load]',error);return}
 if((data||[]).length===0 && (localItems.length||localAnalyses.length)){
  const rows=[...localItems.map(item_id=>({user_id:mivUser.id,company_id:mivActiveCompanyId||null,item_type:'item',item_id})),...localAnalyses.map(item_id=>({user_id:mivUser.id,company_id:mivActiveCompanyId||null,item_type:'analysis',item_id}))];
  const {error:upErr}=await mivSupabase.from('user_favorites').upsert(rows,{onConflict:'user_id,item_type,item_id'});if(upErr){console.warn('[MIV favorites migrate]',upErr);return}
  return;
 }
 state.favorites=(data||[]).filter(x=>x.item_type==='item').map(x=>x.item_id);
 state.analysisFav=(data||[]).filter(x=>x.item_type==='analysis').map(x=>x.item_id);save();renderTracks();try{renderAnalyses()}catch(e){}maybeRenderCentral();
}

function newClientId(){try{return crypto.randomUUID()}catch(e){return 'miv-'+Date.now()+'-'+Math.random().toString(36).slice(2)}}
function addReport(report){const row={...report,client_id:report.client_id||newClientId(),created_at:report.created_at||new Date().toISOString()};state.reports.unshift(row);save();if(mivUser&&mivSupabase)persistReport(row).catch(err=>console.warn('[MIV report]',err));maybeRenderCentral();return row}
async function persistHistory(entry){if(!mivUser||!mivSupabase)return;const {error}=await mivSupabase.from('user_history').upsert({user_id:mivUser.id,company_id:mivActiveCompanyId||null,item_id:entry.id,title:entry.title||null,last_used_at:entry.ts||new Date().toISOString()},{onConflict:'user_id,item_id'});if(error)throw error}
async function persistReport(report){if(!mivUser||!mivSupabase)return;const {error}=await mivSupabase.from('user_reports').upsert({user_id:mivUser.id,company_id:mivActiveCompanyId||null,client_id:report.client_id||newClientId(),name:report.name,status:report.status||'Salvo',meta:report.meta||{},created_at:report.created_at||new Date().toISOString()},{onConflict:'user_id,client_id'});if(error)throw error}
async function persistProgress(progressType,itemId,data){if(!mivUser||!mivSupabase)return;try{const {error}=await mivSupabase.from('user_progress').upsert({user_id:mivUser.id,company_id:mivActiveCompanyId||null,progress_type:progressType,item_id:String(itemId||''),data:data||{},updated_at:new Date().toISOString()},{onConflict:'user_id,progress_type,item_id'});if(error)throw error}catch(err){console.warn('[MIV progress]',err)}}
function collectLocalProgress(){const rows=[];const push=(type,id,key)=>{try{const raw=localStorage.getItem(key);if(raw){const data=JSON.parse(raw);if(data&&Object.keys(data).length)rows.push({progress_type:type,item_id:id,data})}}catch(e){}};push('channels','canais','mivChannelChecklist');for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i)||'';if(k.startsWith('mivBusinessChecklist:'))push('business',k.slice('mivBusinessChecklist:'.length),k);else if(k.startsWith('mivMarketingChecklist:'))push('marketing',k.slice('mivMarketingChecklist:'.length),k);else if(k.startsWith('mivAnalysis:'))push('analysis',k.slice('mivAnalysis:'.length),k)}return rows}
function mirrorProgressRows(rows){for(const row of rows||[]){const d=JSON.stringify(row.data||{});if(row.progress_type==='channels')localStorage.setItem('mivChannelChecklist',d);else if(row.progress_type==='business')localStorage.setItem('mivBusinessChecklist:'+row.item_id,d);else if(row.progress_type==='marketing')localStorage.setItem('mivMarketingChecklist:'+row.item_id,d);else if(row.progress_type==='analysis')localStorage.setItem('mivAnalysis:'+row.item_id,d)}}
async function loadWorkspaceFromSupabase(){
 if(!mivUser||!mivSupabase)return;
 const localHistory=[...(state.history||[])].filter(Boolean),localReports=[...(state.reports||[])].filter(x=>x&&(!x.meta?.owner_id||x.meta.owner_id===mivUser.id)),localProgress=collectLocalProgress().filter(Boolean);
 const [{data:h,error:he},{data:r,error:re},{data:p,error:pe}]=await Promise.all([
  mivSupabase.from('user_history').select('item_id,title,last_used_at').eq('user_id',mivUser.id).order('last_used_at',{ascending:false}).limit(100),
  mivSupabase.from('user_reports').select('client_id,name,status,meta,created_at').eq('user_id',mivUser.id).order('created_at',{ascending:false}).limit(100),
  mivSupabase.from('user_progress').select('progress_type,item_id,data,updated_at').eq('user_id',mivUser.id)
 ]);
 if(he)throw he;if(re)throw re;if(pe)throw pe;
 let hist=h||[],reps=r||[],prog=p||[];
 if(!hist.length&&localHistory.length){const rows=localHistory.map(x=>({user_id:mivUser.id,company_id:mivActiveCompanyId||null,item_id:x.id,title:x.title||null,last_used_at:x.ts||new Date().toISOString()}));const {error}=await mivSupabase.from('user_history').upsert(rows,{onConflict:'user_id,item_id'});if(error)throw error;hist=rows.map(x=>({item_id:x.item_id,title:x.title,last_used_at:x.last_used_at}))}
 if(!reps.length&&localReports.length){const rows=localReports.map(x=>({user_id:mivUser.id,company_id:mivActiveCompanyId||null,client_id:x.client_id||newClientId(),name:x.name,status:x.status||'Salvo',meta:x.meta||{},created_at:x.created_at||new Date().toISOString()}));const {error}=await mivSupabase.from('user_reports').upsert(rows,{onConflict:'user_id,client_id'});if(error)throw error;reps=rows}
 if(!prog.length&&localProgress.length){const rows=localProgress.map(x=>({user_id:mivUser.id,company_id:mivActiveCompanyId||null,progress_type:x.progress_type,item_id:x.item_id,data:x.data,updated_at:new Date().toISOString()}));const {error}=await mivSupabase.from('user_progress').upsert(rows,{onConflict:'user_id,progress_type,item_id'});if(error)throw error;prog=rows}
 state.history=(hist||[]).filter(Boolean).map(x=>({id:x.item_id,title:x.title||getItem(x.item_id)?.title||x.item_id,ts:x.last_used_at}));
 state.reports=(reps||[]).filter(Boolean).map(x=>({client_id:x.client_id,name:x.name,status:x.status,date:new Date(x.created_at).toLocaleDateString('pt-BR'),created_at:x.created_at,meta:x.meta||{}}));
 mirrorProgressRows(prog);save();maybeRenderCentral();
}
async function getFirstCompanyLink(){
 const {data,error}=await mivSupabase.from('company_users').select('company_id,member_role,created_at').eq('user_id',mivUser.id).order('created_at',{ascending:true}).limit(1);
 if(error)throw error;return data?.[0]||null;
}
async function loadCompanyFromSupabase(){
 if(!mivSupabase||!mivUser)return null;
 mivCompanySyncing=true;
 try{
  let link=await getFirstCompanyLink();
  if(!link){
   const meta=mivUser.user_metadata||{};
   if(String(meta.business||'').trim()){
    const cs=splitCityState(meta.city||'');
    const {error:createError}=await mivSupabase.rpc('create_company',{p_name:String(meta.business).trim(),p_niche:String(meta.niche||'').trim()||null,p_subniche:null,p_city:cs.city,p_state:cs.state});
    if(createError)throw createError;
    link=await getFirstCompanyLink();
   }
  }
  if(!link){mivActiveCompanyId=null;mirrorCompanyProfile({});return null}
  mivActiveCompanyId=link.company_id;
  const [{data:company,error:ce},{data:detail,error:pe}]=await Promise.all([
   mivSupabase.from('companies').select('id,name,niche,subniche,city,state,updated_at').eq('id',mivActiveCompanyId).single(),
   mivSupabase.from('company_profiles').select('*').eq('company_id',mivActiveCompanyId).maybeSingle()
  ]);
  if(ce)throw ce;if(pe)throw pe;
  const cityUF=[company?.city,company?.state].filter(Boolean).join(' / ');
  const p={
   business:company?.name||'',owner:detail?.owner_name||'',niche:company?.niche||'',subniche:company?.subniche||'',city:cityUF,
   region:detail?.service_area||'',offers:detail?.products_services||'',audience:detail?.target_audience||'',ticket:detail?.average_ticket??'',team:detail?.team_size??'',
   differentials:detail?.differentials||'',goals:detail?.current_goals||'',problems:detail?.main_difficulties||'',channels:detail?.current_channels||'',notes:detail?.other_info||'',
   savedAt:detail?.updated_at||company?.updated_at||new Date().toISOString()
  };
  mirrorCompanyProfile(p);
  if(!window.MivNiche&&(p.subniche||p.niche)){state.profile.niche=p.subniche||p.niche;state.profile.theme=niches[state.profile.niche]?.theme||niches[p.niche]?.theme||state.profile.theme;save()}
  maybeRenderCentral();
  return p;
 }catch(err){console.error('[MIV company load]',err);toast('Não foi possível carregar os dados da empresa.');return null}
 finally{mivCompanySyncing=false}
}

async function applyAuthSession(session){
 const incomingOwner=session?.user?.id||'visitor',oldOwner=localStorage.getItem('mivWorkspaceOwner')||'visitor';
 if(incomingOwner!==oldOwner){
  window.dispatchEvent(new Event('miv-auth-session'));
  localStorage.setItem('mivAccountArchive:'+oldOwner,JSON.stringify({reports:state.reports,history:state.history}));
  let archive={};try{archive=JSON.parse(localStorage.getItem('mivAccountArchive:'+incomingOwner)||'{}')}catch{}
  state.reports=archive.reports||[];state.history=archive.history||[];save();window.MivEvolution?.close();window.MivDiagnosis?.reset();
 }
 localStorage.setItem('mivWorkspaceOwner',incomingOwner);
 mivUser=session?.user||null;
 window.MivNiche?.session();
 const btn=document.querySelector('.auth-header-btn');
 const centralBtn=document.querySelector('.central-btn');
 const logout=document.getElementById('logoutBtn');
 document.body.dataset.auth=mivUser?'logged':'guest';
 if(btn){btn.textContent=mivUser?'Minha Central':'Entrar';btn.classList.toggle('logged',!!mivUser)}
 if(centralBtn)centralBtn.hidden=true;
 if(logout)logout.hidden=!mivUser;
 if(!mivUser){window.MivDiagnosis?.reset();mivActiveCompanyId=null;accessState.plan='free';accessState.subscription=null;accessState.purchases=new Set();accessState.ready=true;renderAccessUI();mirrorCompanyProfile({});state.favorites=[];state.analysisFav=[];save();if(state.route==='central')route('home');window.dispatchEvent(new Event('miv-session-ready'));return}
 mivHydratingAuth=true;
 Promise.resolve().then(async()=>{
  try{await loadCompanyFromSupabase()}catch(e){console.warn('[MIV company hydrate]',e)}
  try{await window.MivNiche?.hydrate()}catch(e){console.warn('[MIV niche hydrate]',e)}
  try{await loadAccessFromSupabase()}catch(e){console.warn('[MIV access hydrate]',e)}
  try{await window.MivDiagnosis?.hydrate(true)}catch(e){console.warn('[MIV diagnosis hydrate]',e)}
  try{await syncSinglePurchaseReturn({showStatus:true})}catch(e){console.warn('[MIV purchase return]',e)}
  try{await autoConfirmSubscriptionReturn()}catch(e){console.warn('[MIV subscription return]',e)}
  try{await loadFavoritesFromSupabase()}catch(e){console.warn('[MIV favorites hydrate]',e)}
  try{await loadWorkspaceFromSupabase()}catch(e){console.warn('[MIV workspace hydrate]',e)}
  try{await loadCentralExtras()}catch(e){console.warn('[MIV central extras hydrate]',e)}
  mivHydratingAuth=false;
  window.dispatchEvent(new Event('miv-session-ready'));
  window.MivEvolution?.render();if(!mivPasswordRecovery&&runPendingAuthAction())return;
  maybeRenderCentral();
 }).catch(e=>{
  console.warn('[MIV auth hydrate]',e);
  mivHydratingAuth=false;
  maybeRenderCentral();
 });
}
function openAuth(mode='login'){if(!authModal)return;const notice=document.getElementById('analysisAuthNotice');if(notice)notice.hidden=!['diagnosis','diagnosisCard','diagnosisComplete'].includes(pendingAuthAction?.type);authModal.classList.add('show');document.querySelectorAll('.authPane').forEach(x=>x.classList.remove('active'));document.getElementById(mode==='register'?'authRegister':mode==='forgot'?'authForgot':mode==='reset'?'authReset':'authLogin')?.classList.add('active')}
function closeAuth(){authModal?.classList.remove('show')}
document.querySelectorAll('[data-open-auth]').forEach(b=>b.addEventListener('click',()=>{if(mivUser){route('central')}else openAuth(b.dataset.openAuth)}));
document.querySelectorAll('[data-auth-switch]').forEach(b=>b.addEventListener('click',()=>openAuth(b.dataset.authSwitch)));
document.getElementById('authClose')?.addEventListener('click',closeAuth);authModal?.addEventListener('click',e=>{if(e.target===authModal)closeAuth()});
document.getElementById('doLogin')?.addEventListener('click',async()=>{const email=document.getElementById('loginEmail').value.trim(),password=document.getElementById('loginPassword').value;if(!email||!password){authStatus('loginStatus','Informe e-mail e senha.','error');return}if(!mivSupabase){authStatus('loginStatus','A conexão ainda não está pronta. Recarregue a página.','error');return}authStatus('loginStatus','Entrando...');const {data,error}=await mivSupabase.auth.signInWithPassword({email,password});if(error){authStatus('loginStatus',friendlyAuthError(error),'error');return}if(data?.session){const hasPending=!!pendingAuthAction;mivUser=data.session.user;closeAuth();applyAuthSession(data.session);authStatus('loginStatus','Login realizado.','ok');toast('Bem-vindo à sua Central.');if(!hasPending)route('central')}});
document.getElementById('doRegister')?.addEventListener('click',async()=>{
 const email=document.getElementById('regEmail').value.trim(),password=document.getElementById('regPass').value,p2=document.getElementById('regPass2').value;
 if(!email||password.length<12){authStatus('registerStatus','Informe seu e-mail e uma senha com pelo menos 12 caracteres.','error');return;}
 if(password!==p2){authStatus('registerStatus','As senhas não coincidem.','error');return;}
 if(!window.MivPrivacy?.registration()){authStatus('registerStatus','Leia os documentos e marque o aceite dos Termos de Uso.','error');return;}
 if(!mivSupabase){authStatus('registerStatus','A conexão ainda não está pronta.','error');return;}
 const selectedNiche=selectedWithOther('regNiche');if(!selectedNiche){authStatus('registerStatus','Escolha um nicho ou marque Outra opção.','error');return;}
 const button=document.getElementById('doRegister');button.disabled=true;authStatus('registerStatus','Criando conta...');
 try{
  const meta={full_name:document.getElementById('regName').value.trim(),phone:document.getElementById('regPhone').value.trim(),business:document.getElementById('regBusiness').value.trim(),niche:selectedNiche,city:document.getElementById('regCity').value.trim(),terms_version:window.MIV_LEGAL.version,terms_acknowledged:true};
  const {data,error}=await mivSupabase.auth.signUp({email,password,options:{data:meta,emailRedirectTo:authRedirectUrl()}});if(error)throw error;
  document.getElementById('regPass').value='';document.getElementById('regPass2').value='';document.getElementById('regTerms').checked=false;
  if(data.session){authStatus('registerStatus','Conta criada.','ok');closeAuth();toast('Conta criada com sucesso.');route('central');}else authStatus('registerStatus','Verifique seu e-mail para confirmar o acesso ou recuperar uma conta já existente.','ok');
 }catch(error){authStatus('registerStatus',friendlyAuthError(error),'error');}finally{button.disabled=false;}
});
document.getElementById('doResetPassword')?.addEventListener('click',async()=>{
 const password=document.getElementById('resetPass').value,confirmation=document.getElementById('resetPass2').value,button=document.getElementById('doResetPassword');
 if(!mivPasswordRecovery||!mivSupabase){authStatus('resetStatus','Abra o link de recuperação enviado ao seu e-mail.','error');return;}
 if(password.length<12||password!==confirmation){authStatus('resetStatus','Use pelo menos 12 caracteres e repita a mesma senha.','error');return;}
 button.disabled=true;try{const {error}=await mivSupabase.auth.updateUser({password});if(error)throw error;mivPasswordRecovery=false;document.getElementById('resetPass').value='';document.getElementById('resetPass2').value='';authStatus('resetStatus','Senha atualizada.','ok');closeAuth();toast('Senha atualizada. Guarde-a em um local seguro.');}catch(e){authStatus('resetStatus',friendlyAuthError(e),'error');}finally{button.disabled=false;}
});
document.getElementById('doForgot')?.addEventListener('click',async()=>{const email=document.getElementById('forgotEmail').value.trim();if(!email){authStatus('forgotStatus','Informe seu e-mail.','error');return}if(!mivSupabase){authStatus('forgotStatus','A conexão ainda não está pronta.','error');return}const {error}=await mivSupabase.auth.resetPasswordForEmail(email,{redirectTo:authRedirectUrl()});authStatus('forgotStatus',error?friendlyAuthError(error):'Se o e-mail estiver cadastrado, você receberá as instruções.',error?'error':'ok')});
window.mivLogout=async function(){if(mivSupabase)await mivSupabase.auth.signOut();mivActiveCompanyId=null;mirrorCompanyProfile({});toast('Você saiu da sua conta.');route('home')};
document.getElementById('logoutBtn')?.addEventListener('click',()=>window.mivLogout());
// Navegação real do navegador (Voltar/Avançar)
if(location.hash==='#analises')route('analises',{fromPop:true,instant:true});
history.replaceState({mivRoute:state.route||'home'},'',location.href);
window.addEventListener('popstate',e=>{
 const fragment=location.hash.slice(1);
 const name=e.state?.mivRoute||(document.getElementById('view-'+fragment)?fragment:'home');
 if(name==='report'&&state.currentReport)renderFullSavedReport(state.currentReport);route(name,{fromPop:true,instant:true});
});
document.getElementById('learnSearch')?.addEventListener('input',renderLearn);document.getElementById('learnArea')?.addEventListener('change',renderLearn);document.getElementById('learnLevel')?.addEventListener('change',renderLearn);document.getElementById('centralAskMark')?.addEventListener('click',()=>{document.querySelector('.markFab')?.click();setTimeout(()=>{const ta=document.querySelector('#markForm textarea');if(ta){ta.value='Analise meu contexto, meu progresso e os itens desta Central. Quais devem ser meus 3 próximos passos prioritários e por quê?';ta.focus()}},150)});
initSupabase();

/* V13.3 ONLINE — camada resiliente de navegação.
   Usa delegação de eventos para que cards e rotas continuem funcionando
   mesmo após re-renderizações dinâmicas da vitrine. */
(function(){
  function safeRun(fn,label){
    try{ fn(); }
    catch(err){
      console.error('[MIV '+label+']',err);
      if(typeof toast==='function') toast('Não foi possível abrir esta área. Recarregue a página e tente novamente.');
    }
  }
  document.addEventListener('click',function(e){
    if(window.MivNiche?.offerForEvent(e))return;
    const routeBtn=e.target.closest('[data-route]');
    if(routeBtn){
      e.preventDefault();
      e.stopImmediatePropagation();
      safeRun(()=>route(routeBtn.dataset.route),'route');
      return;
    }

    const analysisBtn=e.target.closest('[data-analysis]');
    if(analysisBtn){
      e.preventDefault();
      e.stopImmediatePropagation();
      safeRun(()=>startAnalysis(analysisBtn.dataset.analysis),'analysis');
      return;
    }

    const subBtn=e.target.closest('[data-sub]');
    if(subBtn){
      e.preventDefault();
      e.stopImmediatePropagation();
      safeRun(()=>startAnalysis(...subBtn.dataset.sub.split('|')),'subanalysis');
      return;
    }

    const centralAnalysis=e.target.closest('[data-analysis-central]');
    if(centralAnalysis){
      e.preventDefault();
      e.stopImmediatePropagation();
      safeRun(()=>startAnalysis(centralAnalysis.dataset.analysisCentral),'central-analysis');
      return;
    }

    const openBtn=e.target.closest('[data-open]');
    if(openBtn){
      e.preventDefault();
      e.stopImmediatePropagation();
      safeRun(()=>openItem(openBtn.dataset.open),'card');
      return;
    }

    const scrollBtn=e.target.closest('[data-scroll]');
    if(scrollBtn){
      e.preventDefault();
      e.stopImmediatePropagation();
      safeRun(()=>{
        document.getElementById('calendarModal')?.classList.remove('open');
        route('home');
        setTimeout(()=>document.getElementById(scrollBtn.dataset.scroll)?.scrollIntoView({behavior:'smooth'}),60);
      },'scroll');
    }
  },true);
})();

// V13.12 saved report modal controls
document.getElementById('printFullReport')?.addEventListener('click',printCurrentReport);
document.getElementById('pdfFullReport')?.addEventListener('click',saveCurrentReportPdf);
document.getElementById('whatsappFullReport')?.addEventListener('click',shareCurrentReportWhatsApp);
document.getElementById('shareFullReport')?.addEventListener('click',shareCurrentReport);
document.getElementById('backToReportAnalysis')?.addEventListener('click',backToReportAnalysis);
bindNicheSelectWithOther('regNiche');

document.getElementById('planFreeBtn')?.addEventListener('click',()=>{if(mivUser)route('central');else openAuth('register')});
document.getElementById('planAvulsoBtn')?.addEventListener('click',()=>{route('home');setTimeout(()=>document.getElementById('marketing')?.scrollIntoView({behavior:'smooth'}),80)});

/* V13.28 — assinaturas recorrentes */
const defaultSubscriptionPlans={pro:{plan_key:'pro',name:'Pro',price_cents:4790,mark_monthly_limit:80,currency_id:'BRL',frequency:1,frequency_type:'months'},premium:{plan_key:'premium',name:'Premium',price_cents:9790,mark_monthly_limit:300,currency_id:'BRL',frequency:1,frequency_type:'months'}};
let subscriptionPlans={...defaultSubscriptionPlans};
function normalizeSubscriptionPlan(row,plan){const base=defaultSubscriptionPlans[plan];return {...base,...(row||{}),price_cents:Number(row?.price_cents)>0?Number(row.price_cents):base.price_cents,currency_id:row?.currency_id||base.currency_id,frequency:Number(row?.frequency)>0?Number(row.frequency):base.frequency,frequency_type:row?.frequency_type||base.frequency_type}}
function moneyCents(c){return new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Math.max(0,Number(c)||0)/100)+'/mês'}
function refreshSubscriptionPlanLabels(){const p=document.getElementById('planProPrice'),m=document.getElementById('planPremiumPrice'),cp=document.getElementById('centralProPrice'),cm=document.getElementById('centralPremiumPrice');if(p)p.textContent=moneyCents(subscriptionPlans.pro.price_cents);if(m)m.textContent=moneyCents(subscriptionPlans.premium.price_cents);if(cp)cp.textContent=moneyCents(subscriptionPlans.pro.price_cents);if(cm)cm.textContent=moneyCents(subscriptionPlans.premium.price_cents);document.querySelectorAll('[data-mark-limit]').forEach(el=>{const plan=subscriptionPlans[el.dataset.markLimit];if(plan)el.textContent=String(plan.mark_monthly_limit)});try{renderSubscriptionManager()}catch(_){}}
async function loadSubscriptionPlans(){subscriptionPlans={...defaultSubscriptionPlans};if(!mivSupabase){refreshSubscriptionPlanLabels();return}try{const {data,error}=await mivSupabase.from('subscription_plans').select('*').eq('active',true).order('sort_order');if(error)throw error;(data||[]).forEach(x=>{if(defaultSubscriptionPlans[x.plan_key])subscriptionPlans[x.plan_key]=normalizeSubscriptionPlan(x,x.plan_key)});}catch(e){console.warn('[MIV plans]',e)}refreshSubscriptionPlanLabels()}
function subscriptionCouponCode(plan){const inputs=[...document.querySelectorAll(`[data-plan-coupon-input="${plan}"]`)];return String(inputs.map(i=>i.value).find(Boolean)||'').trim().toUpperCase()}
async function startSubscription(plan){if(!mivUser){openAuth('login');return}const cfg=normalizeSubscriptionPlan(subscriptionPlans[plan],plan);if(accessState.plan===plan){toast(`Este já é o seu plano ${plan==='premium'?'Premium':'PRO'}.`);return}if(accessState.plan==='premium'&&plan==='pro'){await scheduleDowngrade();return}const upgrading=accessState.plan==='pro'&&plan==='premium';const couponCode=subscriptionCouponCode(plan);const couponPart=couponCode?` usando o cupom ${couponCode}`:'';const msg=upgrading?`Fazer upgrade do PRO para Premium por ${moneyCents(cfg.price_cents)}${couponPart}? Seu PRO permanece ativo durante o checkout e a troca para Premium acontece após a confirmação do pagamento.`:`Assinar ${cfg.name} por ${moneyCents(cfg.price_cents)}${couponPart}?`;if(!confirm(msg))return;try{const {data:{session}}=await mivSupabase.auth.getSession();const r=await fetch('/api/create-subscription',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session?.access_token||''}`},body:JSON.stringify({plan,coupon_code:couponCode,analytics_context:window.MivAnalytics?.context()})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Não foi possível iniciar a assinatura.');if(d.coupon)toast(`Cupom ${d.coupon} aplicado.`);if(d.init_point)location.href=d.init_point;else{toast('Assinatura criada. Atualizando status...');setTimeout(()=>loadAccessFromSupabase(),1200)}}catch(e){alert(e.message||'Erro ao iniciar assinatura.')}}
async function subscriptionAction(action){
 const {data:{session}}=await mivSupabase.auth.getSession();
 const r=await fetch('/api/manage-subscription',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session?.access_token||''}`},body:JSON.stringify({action})});
 const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Não foi possível alterar a assinatura.');
 await loadAccessFromSupabase();return d;
}
async function cancelCurrentSubscription(){
 if(!mivUser||!accessState.subscription)return;
 const when=formatSubscriptionDate(accessState.subscription.next_payment_date||accessState.subscription.current_period_end);
 if(!confirm(`Cancelar a renovação? Seu acesso continuará até ${when!=='—'?when:'o fim do período já pago'} e não haverá nova cobrança.`))return;
 try{await subscriptionAction('cancel_at_period_end');toast('Renovação cancelada. Seu acesso continua até o fim do período pago.')}catch(e){alert(e.message)}
}
async function scheduleDowngrade(){
 if(accessState.plan!=='premium')return;
 const cfg=normalizeSubscriptionPlan(subscriptionPlans.pro,'pro');
 const when=formatSubscriptionDate(accessState.subscription?.next_payment_date||accessState.subscription?.current_period_end);
 if(!confirm(`Programar mudança para PRO (${moneyCents(cfg.price_cents)}) a partir de ${when}? Seu Premium continua ativo até essa data.`))return;
 try{await subscriptionAction('schedule_downgrade');toast('Downgrade para PRO programado.')}catch(e){alert(e.message)}
}
async function undoDowngrade(){
 if(!confirm('Cancelar o downgrade e manter o Premium nas próximas cobranças?'))return;
 try{await subscriptionAction('undo_downgrade');toast('Downgrade cancelado. Premium mantido.')}catch(e){alert(e.message)}
}

setTimeout(()=>{loadSubscriptionPlans();['planProBtn','centralPlanProBtn'].forEach(id=>{const el=document.getElementById(id);if(el)el.onclick=()=>startSubscription('pro')});['planPremiumBtn','centralPlanPremiumBtn'].forEach(id=>{const el=document.getElementById(id);if(el)el.onclick=()=>startSubscription('premium')})},300);
