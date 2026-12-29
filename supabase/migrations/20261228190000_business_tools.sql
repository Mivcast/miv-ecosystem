create table if not exists public.business_public_pages (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 company_id uuid references public.companies(id) on delete cascade,
 company_scope text not null,
 tool_id text not null check (tool_id in ('tool:catalogo','tool:pagina-links')),
 token text not null unique check (token ~ '^[a-f0-9]{48}$'),
 published boolean not null default false,
 payload jsonb not null check (octet_length(payload::text) <= 250000),
 updated_at timestamptz not null default now(),
 unique(owner_id,company_scope,tool_id),
 check (company_scope=coalesce(company_id::text,'personal'))
);
alter table public.business_public_pages enable row level security;
revoke all on public.business_public_pages from public,anon,authenticated;
grant all on public.business_public_pages to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('miv-business-private','miv-business-private',false,2000000,array['image/png','image/jpeg','image/webp','application/pdf','text/plain']) on conflict(id) do nothing;

insert into public.ecosystem_cards(item_id,shelf_key,cat,format,access_level,price_label,price_cents,icon,tag,title,description,image_url,special,active,sort_order) values
('tool:radar-concorrentes','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','MARKET','Radar de Concorrentes','Cadastre referências e compare preços, ofertas, diferenciais, canais, atendimento e presença digital.','assets/cards/consult-completa.jpg','business-tool',true,2000),
('tool:mapa-oportunidades','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','MARKET','Mapa de Oportunidades','Priorize necessidades com sinais de procura, recursos disponíveis e espaço para diferenciação.','assets/cards/consult-completa.jpg','business-tool',true,2001),
('tool:manual-marca','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','BRAND','Construtor de Manual da Marca','Organize regras aprovadas de logo, cores, tipografia, tom de voz e aplicações em um guia exportável.','assets/cards/consult-completa.jpg','business-tool',true,2002),
('tool:auditoria-visual','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','BRAND','Auditor de Marketing Visual','Envie imagens de posts, fachada e materiais para comparar identidade e comunicação.','assets/cards/consult-completa.jpg','business-tool',true,2003),
('tool:biblioteca-identidade','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','BRAND','Biblioteca de Identidade da Empresa','Guarde logos, imagens, PDFs e textos aprovados em categorias, com acesso privado pela conta.','assets/cards/consult-completa.jpg','business-tool',true,2004),
('tool:precos','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','PRODUCTS','Calculadora Inteligente de Preços','Calcule preço para a margem desejada, contribuição por venda e resultado estimado com os custos informados.','assets/cards/consult-completa.jpg','business-tool',true,2005),
('tool:catalogo','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','PRODUCTS','Gerador de Catálogo Comercial','Monte um catálogo com imagens, descrições e preços para imprimir em PDF ou compartilhar por link.','assets/cards/consult-completa.jpg','business-tool',true,2006),
('tool:clientes','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','CUSTOMERS','Organizador de Clientes','Organize novos, ativos e inativos, aniversários e próximos retornos. Abra mensagens prontas no WhatsApp.','assets/cards/consult-completa.jpg','business-tool',true,2007),
('tool:acoes-locais','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','PHYSICAL','Planejador de Ações Locais','Organize campanhas de bairro, eventos, degustações e distribuição de materiais com responsáveis e resultados.','assets/cards/consult-completa.jpg','business-tool',true,2008),
('tool:parcerias','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','PHYSICAL','Gestor de Parcerias Comerciais','Registre parceiros, propostas, ações conjuntas, contatos gerados e resultados.','assets/cards/consult-completa.jpg','business-tool',true,2009),
('tool:experiencia-presencial','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','PHYSICAL','Checklist de Experiência Presencial','Revise recepção, sinalização, atendimento, acessibilidade, ambiente e apresentação da equipe.','assets/cards/consult-completa.jpg','business-tool',true,2010),
('tool:presenca-digital','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','DIGITAL','Auditor de Presença Digital','Revise informações, contato, identidade e próximos passos em cada canal da empresa.','assets/cards/consult-completa.jpg','business-tool',true,2011),
('tool:analisador-sites','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','DIGITAL','Analisador de Sites e Lojas Virtuais','Confira uma URL pública: estrutura HTML, sinais de SEO, imagens e verificações estáticas de acessibilidade.','assets/cards/consult-completa.jpg','business-tool',true,2012),
('tool:pagina-links','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','DIGITAL','Criador de Página de Links','Monte uma página com apresentação, WhatsApp e links da empresa. Revise antes de publicar.','assets/cards/consult-completa.jpg','business-tool',true,2013),
('tool:marketplace','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','DIGITAL','Otimizador de Anúncios de Marketplace','Revise título, descrição, imagens, atributos e palavras-chave de um anúncio.','assets/cards/consult-completa.jpg','business-tool',true,2014),
('tool:campanhas','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','MARKETING','Gerador de Campanhas Completas','Prepare oferta, canais, mensagens, ideias de criativos e cronograma a partir do seu objetivo e orçamento.','assets/cards/consult-completa.jpg','business-tool',true,2015),
('tool:investimento-ads','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','MARKETING','Planejador de Investimento Publicitário','Distribua o orçamento por canal e período e simule resultados usando suas próprias hipóteses de CPC e conversão.','assets/cards/consult-completa.jpg','business-tool',true,2016),
('tool:conteudo-30-dias','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','MARKETING','Criador de Conteúdo para 30 Dias','Monte 30 sugestões com tema, formato, objetivo, legenda e chamada para ação, para revisar antes de publicar.','assets/cards/consult-completa.jpg','business-tool',true,2017),
('tool:funil','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','MARKETING','Construtor de Funil de Vendas','Defina etapas comerciais e acompanhe quantos contatos avançam e quais taxas merecem atenção.','assets/cards/consult-completa.jpg','business-tool',true,2018),
('tool:roteiros','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','MARKETING','Gerador de Roteiros Comerciais','Prepare vídeo, demonstração, abordagem, áudio ou apresentação com abertura, perguntas e próximo passo.','assets/cards/consult-completa.jpg','business-tool',true,2019),
('tool:indicadores','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','MANAGEMENT','Painel de Indicadores Empresariais','Acompanhe faturamento, despesas, contribuição, vendas, clientes e metas por mês com os dados cadastrados.','assets/cards/consult-completa.jpg','business-tool',true,2020),
('tool:fluxo-caixa','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','MANAGEMENT','Projeção de Fluxo de Caixa','Projete o saldo das contas previstas e identifique datas com possível insuficiência de caixa.','assets/cards/consult-completa.jpg','business-tool',true,2021),
('tool:processos','tools','Ferramentas','Ferramenta prática','Pro','Incluído no Pro',null,'▦','MANAGEMENT','Organizador de Processos Internos','Documente rotinas, responsáveis, etapas e checklists de atendimento, vendas, produção, entrega e administração.','assets/cards/consult-completa.jpg','business-tool',true,2022)
on conflict(item_id) do nothing;
