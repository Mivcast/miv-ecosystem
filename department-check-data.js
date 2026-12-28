(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.MivDepartmentCheckData=factory();})(typeof window!=='undefined'?window:this,function(){
 const topics={
  market:['Mercado e oportunidade','Você acompanha procura, concorrência e mudanças do seu setor e consegue reconhecer oportunidades relevantes com base em informações confiáveis?'],
  audience:['Público ideal','Você sabe quem são os clientes mais adequados para sua oferta, quais necessidades eles têm e como alcançá-los?'],
  model:['Modelo de negócio','Você entende como seu negócio entrega valor, gera receitas e cobre os custos necessários para funcionar?'],
  value:['Proposta de valor','Você consegue explicar com clareza qual problema resolve, que benefício entrega e por que o cliente deveria escolher sua empresa?'],
  difference:['Diferenciação','Você conhece os diferenciais relevantes da sua empresa e consegue demonstrá-los ao cliente, além de competir pelo preço?'],
  identity:['Identidade visual','Você sabe manter uma identidade visual coerente e legível nas aplicações da marca, com arquivos e orientações adequados?'],
  presence:['Presença e confiança','Você sabe conferir se sua empresa é encontrada e apresentada com informações corretas e uma experiência coerente nos pontos de contato?'],
  product:['Produtos e serviços','Você conhece os benefícios, limitações e padrões de qualidade do que vende e usa o retorno dos clientes para aperfeiçoar a entrega?'],
  price:['Preço e margem','Você sabe formar e revisar preços considerando custos, despesas, condições de venda e a margem necessária para o negócio?'],
  offer:['Oferta comercial','Você sabe apresentar uma oferta com benefícios, entregas, preço, condições e próximo passo compreensíveis para o cliente?'],
  attraction:['Atração de clientes','Você sabe escolher formas de atrair pessoas com perfil adequado e acompanhar se elas se tornam oportunidades reais de venda?'],
  content:['Conteúdo e campanhas','Você sabe planejar conteúdos e campanhas ligados às dúvidas do público, à sua oferta e a uma ação que deseja estimular?'],
  service:['Atendimento e WhatsApp','Você sabe organizar respostas, esclarecer dúvidas, combinar próximos passos e acompanhar o atendimento sem deixar contatos se perderem?'],
  sales:['Processo comercial','Você entende e acompanha as etapas da venda, da primeira conversa à decisão, incluindo propostas, objeções e motivos de perda?'],
  retention:['Pós-venda e relacionamento','Você sabe acompanhar a experiência após a compra, resolver problemas e estimular recompra ou indicação quando isso faz sentido para seu negócio?'],
  metrics:['Indicadores e desempenho','Você sabe quais indicadores acompanhar, de onde vêm os dados e que decisões tomar a partir deles?'],
  bottlenecks:['Gargalos e operação','Você consegue identificar onde há espera, desperdício ou retrabalho e organizar uma melhoria com responsável e acompanhamento?'],
  ticket:['Ticket e margem','Você sabe criar complementos, versões ou pacotes úteis ao cliente e avaliar seu efeito sobre ticket e margem, sem vender algo desnecessário?'],
  expansion:['Expansão','Você sabe avaliar procura, capacidade, custos e riscos antes de ampliar canais, território ou estrutura do negócio?'],
  innovation:['Inovação','Você sabe escolher e testar melhorias ou tecnologias a partir de um problema real, antes de ampliar o investimento?'],
  channels:['Canais de comunicação','Você sabe escolher e estruturar os canais adequados ao seu público, mantendo informações, contato e caminhos de atendimento funcionando?'],
  digitalbrand:['Marca no digital','Você sabe manter linguagem, apresentação, provas e reputação digital coerentes com o posicionamento da sua marca?'],
  physical:['Experiência física','Você sabe organizar identificação, fachada, materiais, circulação e apresentação do espaço físico para orientar e atender melhor?'],
  local:['Visibilidade local','Você sabe tornar sua empresa encontrável na região atendida, com localização, informações públicas e divulgação local coerentes?'],
  partnerships:['Parcerias','Você sabe avaliar a afinidade de uma parceria com seu público, combinar entregas e verificar o resultado da ação?'],
  team:['Equipe e responsabilidades','Você sabe definir responsabilidades, orientar a equipe e organizar uma rotina viável de marketing, atendimento e vendas?'],
  cash:['Organização financeira','Você sabe acompanhar entradas, saídas e compromissos, separar gastos da empresa e identificar necessidades de caixa?'],
  proposals:['Orçamentos e propostas','Você sabe preparar propostas com escopo, preço, prazo, responsabilidades e critérios de conclusão claros?'],
  schedule:['Agendamentos','Você sabe organizar capacidade, horários, confirmações e remarcações para reduzir conflitos e desencontros de agenda?'],
  planning:['Planejamento e execução','Você sabe transformar objetivos e oportunidades do mês em ações possíveis, com prioridades, responsáveis e revisão?'],
  web:['Sites e páginas','Você sabe definir o papel do site ou página e conferir se o visitante entende a oferta e consegue realizar a ação desejada?'],
  ecommerce:['Operação de vendas digitais','Você sabe organizar catálogo, estoque, pedidos, pagamentos, taxas, entrega e suporte dos canais digitais de venda que utiliza?'],
  presentation:['Apresentação profissional','Você sabe apresentar empresa, produtos ou serviços com materiais claros, informações atualizadas e provas que pode comprovar?'],
  support:['Decisão e apoio','Você sabe reconhecer o que precisa melhorar, priorizar um próximo passo e identificar quando uma ferramenta ou apoio especializado pode ajudar?']
 };
 const core={mercado:'market',publico:'audience',modelo:'model',proposta:'value',diferencial:'difference',identidade:'identity',presenca:'presence',produto:'product',preco:'price',oferta:'offer',atracao:'attraction',conteudo:'content',atendimento:'service',processo:'sales',retencao:'retention',indicadores:'metrics',gargalos:'bottlenecks',ticket:'ticket',expansao:'expansion',inovacao:'innovation'};
 const resources={diferenciacao:'difference',identidade:'identity','identidade-marketing':'identity','branding-digital':'digitalbrand','branding-fisico':'physical',canais:'channels',local:'local',parcerias:'partnerships','equipe-marketing':'team',whatsapp:'service','vendas-tecnicas':'sales',followup:'retention',fidelizacao:'retention',brindes:'retention','clientes-marketing':'retention',ticket:'ticket',oferta:'offer',financeiro:'cash',orcamentos:'proposals',agendamentos:'schedule',calendario:'planning','tool-calendario':'planning','monthly-strategy-plan':'planning','markia-app':'support','mentoria-area':'support','consult-markia':'support','consult-setor':'support','consult-completa':'support','consult-acomp':'support','svc-logo':'identity','svc-vetor':'identity','svc-manual':'identity','svc-impressos':'physical','svc-midiakit':'presentation','svc-institucional':'presentation','svc-site':'web','svc-lp':'web','svc-link':'web','svc-instagram':'channels','svc-facebook':'channels','svc-linkedin':'channels','svc-google':'local','svc-whatsapp':'service','svc-loja':'ecommerce','svc-market':'ecommerce','svc-market40':'ecommerce','svc-15artes':'content','svc-arte':'content','svc-video':'content','livro-admin-sabedoria':'planning','livro-branding-marketing':'planning','livro-digital-influencer':'content','livro-youtuber':'content','video-marketing-base':'attraction','video-branding-base':'identity','video-vendas-base':'sales','video-conteudo-base':'content','guia-conteudo':'content','guia-google':'local','curso-vendas':'sales','ia-negocios':'innovation','livro-marketing':'attraction','video-oferta':'offer','video-trafego':'attraction','quick:marca-checklist':'presentation','quick:precos-checklist':'price','quick:whatsapp-checklist':'service'};
 function topicFor(id){if(id.startsWith('assessment:')||id.startsWith('diagnosis:'))return core[id.split(':')[1]];if(id.startsWith('solution:'))return core[id.split('.')[1]];return resources[id];}
 function compute(questions,answers={}){
  let points=0,answered=0,applicable=0,na=0,maximum=0;const gaps=[],pending=[],strengths=[];
  for(const q of questions){const row=answers[q.id],validNA=row?.answer==='na'&&String(row.naReason||'').trim().length>=8;
   if(validNA){na++;answered++;continue;}applicable++;maximum+=2;
   if(![0,1,2].includes(row?.answer)){pending.push(q.id);continue;}
   answered++;points+=row.answer;if(row.answer===2)strengths.push(q.id);else gaps.push({id:q.id,value:row.answer});
  }
  gaps.sort((a,b)=>a.value-b.value);const complete=answered===questions.length;
  const rated=answered-na,raw=maximum?points/maximum*100:null;
  const percent=!rated?null:raw===100?100:Math.min(99,Math.round(raw));
  return {percent,complete,answered,total:questions.length,applicable,notApplicable:na,points,maximum,pending,strengths,gaps:gaps.map(g=>g.id),label:complete&&na===questions.length?'Sem pontos aplicáveis':percent===null?'Ainda não avaliado':!complete?'Em preenchimento':percent===100?'Domínio declarado completo':percent>=80?'Base bem desenvolvida':percent>=50?'Oportunidades de aperfeiçoamento':'Fundamentos para priorizar'};
 }
 function checklist(questions,answers={}){return questions.map(q=>{const value=answers[q.id],na=value?.answer==='na'&&String(value.naReason||'').trim().length>=8,answer=value?.answer;const state=na?'na':answer===2?'ok':[0,1].includes(answer)?'improve':'investigate';return {...q,state,status:{ok:'Está OK',improve:'Precisa melhorar',investigate:'Investigar / ainda não avaliado',na:'Não se aplica'}[state],progress:state==='ok'?'done':answer===1?'doing':answer===0?'todo':'untracked',note:na?value.naReason:''};});}
 return {version:1,topics,core,resources,topicFor,compute,checklist};
});
