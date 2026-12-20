(() => {
  const config = window.MivHomeHubConfig;
  const esc = markEsc;

  const levels = {high: 'Alta', medium: 'Média', low: 'Baixa'};
  const rank = {high: 3, medium: 2, low: 1};
  const categoryGrid = document.getElementById('home-category-grid');
  const filters = document.getElementById('home-filters');
  const track = document.getElementById('v14-rec-track');
  const status = document.getElementById('home-result-status');
  let renderers;
  let currentGoal = 'featured';
  let selectedNeeds = new Set();
  let priorityOwner = '';
  let priorities = {};

  function renderCategories() { categoryGrid.innerHTML = config.categories.map(category => `
    <button class="home-category" type="button" data-v14-goal="${category.id}" aria-pressed="false" aria-controls="home-results">
      <span class="home-category-icon" aria-hidden="true">${category.icon}</span>
      <strong>${esc(category.title)}</strong>
      <span>${esc(category.summary)}</span>
      <small>Conhecer soluções <span aria-hidden="true">↗</span></small>
    </button>`).join(''); }
  renderCategories();

  function storageRead(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }

  function priorityKey() {
    return ['mivHomeExperiment:priorities:v1', mivUser?.id || 'visitor', mivActiveCompanyId || 'personal'].join(':');
  }

  function priorityMap() {
    const key = priorityKey();
    if (priorityOwner === key) return priorities;
    priorityOwner = key;
    const stored = storageRead(key, {});
    priorities = Object.fromEntries(Object.entries(stored || {}).filter(([id, level]) =>
      /^[a-z0-9:._-]{1,160}$/i.test(id) && Object.hasOwn(levels, level)));
    return priorities;
  }

  function priorityControls(id, title) {
    const selected = priorityMap()[id];
    return `<div class="home-priorities" data-home-priority-id="${esc(id)}" role="group" aria-label="Prioridade de ${esc(title)}">
      ${Object.entries(levels).map(([level, label]) => `<button type="button" class="home-star ${level}" data-home-priority="${level}" aria-pressed="${selected === level}" aria-label="Prioridade ${label.toLowerCase()} para ${esc(title)}" title="${label}">${selected === level ? '★' : '☆'}</button>`).join('')}
    </div>`;
  }

  function decorate(html, id, title) {
    return html.replace(/(<div class="cardImg[^\"]*"[^>]*>)/, '$1' + priorityControls(id, title));
  }

  // This homepage replaces the tools shelf with a dedicated monthly-plan section.
  // Other tools remain available through the category hub.
  renderTools = () => {};

  // Keep shared hero copy stable when niche personalization updates the background.
  const nativeHeroContent = activeHeroContent;
  const localHeroCopy = {
    title: 'Tudo o que seu negócio precisa para construir uma marca forte, vender mais e evoluir.',
    text: 'Descubra o que melhorar, encontre soluções para suas necessidades e conte com especialistas para colocar suas estratégias em prática.'
  };
  activeHeroContent = niche => ({...nativeHeroContent(niche), ...localHeroCopy});
  document.getElementById('heroTitle').textContent = localHeroCopy.title;
  document.getElementById('heroText').textContent = localHeroCopy.text;
  const nativePlanLabels = refreshSubscriptionPlanLabels;
  refreshSubscriptionPlanLabels = () => {
    nativePlanLabels();
    for (const id of ['planProPrice', 'planPremiumPrice']) {
      const label = document.getElementById(id);
      label.textContent = label.textContent.replace(/\/mês$/, '');
    }
  };
  refreshSubscriptionPlanLabels();
  document.addEventListener('click', event => {
    if (event.target.closest('[data-home-mark]')) document.getElementById('markFab').click();
  });

  const originalCard = card;
  card = item => decorate(originalCard(item), item.id, item.title);
  const originalServiceCard = mivcastCard;
  mivcastCard = item => decorate(originalServiceCard(item), item.id, item.title);

  function catalog() {
    const nativeIds = ['marketing', 'sales', 'brand', 'tools', 'learn', 'consult', 'mivcast']
      .flatMap(key => ['marketing', 'sales', 'brand'].includes(key) ? libraryVisibleIds(key) : bases[key]);
    nativeIds.push('monthly-strategy-plan');
    const entries = new Map();
    for (const id of new Set(nativeIds)) {
      const item = getItem(id);
      if (!item || item._dbActive === false) continue;
      const kind = bases.consult.includes(id) || bases.mivcast.includes(id) ? 'specialist' : bases.learn.includes(id) ? 'content' : 'resource';
      entries.set(id, {id, title: item.title, item, kind});
    }
    for (const stage of EVOLUTION_DATA) {
      for (const item of stage.cards) entries.set('assessment:' + item.id, {
        id: 'assessment:' + item.id, title: item.title, assessment: item.id, kind: 'assessment', item
      });
    }
    for (const item of items.filter(item => item._commerce)) {
      const product = item.commerce;
      if (!product?.active || product.price_cents > 0 && !product.available_for_sale && !hasItemAccess(item)) continue;
      entries.set(item.id, {id: item.id, title: item.title, kind: 'resource', item: {
        ...item, img: item.img || cardImageMap[product.need === 'brand' ? 'identidade' : product.need === 'whatsapp' ? 'whatsapp' : 'oferta']
      }, commercialNeed: product.need});
    }
    return entries;
  }

  function featuredIds() { return config.featured; }

  function currentCategory() {
    return config.categories.find(category => category.id === currentGoal);
  }

  function categoryNeeds(entries) {
    const category = currentCategory();
    if (!category) return [];
    const extras = [...entries.values()].filter(entry => category.commercialNeeds.includes(entry.commercialNeed)).map(entry => entry.id);
    return [...category.needs, ...(extras.length ? [{id: 'specific', title: 'Orientações pontuais', ids: extras}] : [])];
  }

  function matchesAccess(entry, filter) {
    if (filter === 'all') return true;
    const free = !!entry.assessment || entry.item.access === 'Grátis';
    if (filter === 'free') return free;
    if (filter === 'paid') return !free;
    return free || hasItemAccess(entry.item);
  }

  function renderNeedFilters(needs) {
    const target = document.getElementById('home-needs-options');
    target.innerHTML = needs.map(need => `<label><input type="checkbox" value="${need.id}" ${selectedNeeds.has(need.id) ? 'checked' : ''}>${esc(need.title)}</label>`).join('');
    document.getElementById('home-needs-filter').hidden = !needs.length;
    document.getElementById('home-needs-label').textContent = selectedNeeds.size ? `${selectedNeeds.size} necessidade(s)` : 'Todas as necessidades';
  }

  function renderGrid() {
    if (!renderers) return;
    const entries = catalog();
    const needs = categoryNeeds(entries);
    renderNeedFilters(needs);
    const relevantNeeds = selectedNeeds.size ? needs.filter(need => selectedNeeds.has(need.id)) : needs;
    const ids = currentGoal === 'featured' ? featuredIds() : [...new Set(relevantNeeds.flatMap(need => need.ids))];
    const kind = document.getElementById('home-kind').value;
    const access = document.getElementById('home-access').value;
    const priority = document.getElementById('home-priority').value;
    const order = document.getElementById('home-order').value;
    const map = priorityMap();
    let visible = ids.map(id => entries.get(id)).filter(Boolean).filter(entry =>
      (kind === 'all' || entry.kind === kind) && matchesAccess(entry, access) &&
      (priority === 'all' || (priority === 'none' ? !map[entry.id] : map[entry.id] === priority)));
    if (order === 'priority') visible.sort((a, b) => (rank[map[b.id]] || 0) - (rank[map[a.id]] || 0));
    if (order === 'name') visible.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
    const renderEntry = entry => entry.assessment ?
      decorate(renderers.analysisCard(entry.assessment), entry.id, entry.title) : renderers.resourceCard(entry.item);
    const groupFor = entry => entry.kind === 'resource' ?
      (bases.tools.includes(entry.id) || entry.id === 'monthly-strategy-plan' ? 'tools' : 'strategy') : entry.kind;
    const groups = [
      ['assessment', 'Primeiro, avalie sua empresa', 'Faça as análises relacionadas a este objetivo e descubra o que merece atenção.'],
      ['strategy', 'Depois, aplique estratégias', 'Encontre orientações práticas para melhorar os pontos identificados.'],
      ['tools', 'Organize a execução com ferramentas', 'Use recursos práticos para transformar ideias em ações na sua rotina.'],
      ['specialist', 'Conte com os especialistas da MivCast', 'Contrate orientação, criação ou execução para avançar com apoio profissional.'],
      ['content', 'Aprenda e aprofunde', 'Explore conteúdos relacionados para aplicar com mais segurança.']
    ];
    track.innerHTML = currentGoal === 'featured' ? visible.map(renderEntry).join('') : groups.map(([id, title, description]) => {
      const matches = visible.filter(entry => groupFor(entry) === id);
      return matches.length ? `<div class="home-resource-heading" data-resource-group="${id}"><h4>${title}</h4><p>${description}</p></div>${matches.map(renderEntry).join('')}` : '';
    }).join('');
    if (!visible.length) track.innerHTML = '<div class="home-empty"><h4>Nenhum recurso com esses filtros.</h4><p>Experimente outras necessidades ou limpe os filtros para ver todas as opções da categoria.</p><button type="button" class="outline" data-home-clear>Limpar filtros</button></div>';
    status.textContent = `${visible.length} recurso${visible.length === 1 ? '' : 's'} ${currentGoal === 'featured' ? 'em destaque' : 'nesta seleção'}.`;
    bindCards();
    syncPriorities();
  }

  function syncPriorities() {
    queueMicrotask(() => window.dispatchEvent(new Event('miv:local-catalog-update')));
    const map = priorityMap();
    document.querySelectorAll('[data-home-priority-id]').forEach(group => {
      group.querySelectorAll('[data-home-priority]').forEach(button => {
        const selected = map[group.dataset.homePriorityId] === button.dataset.homePriority;
        button.setAttribute('aria-pressed', String(selected));
        button.textContent = selected ? '★' : '☆';
      });
    });
  }

  function clearFilters() {
    selectedNeeds.clear();
    for (const id of ['home-kind', 'home-access', 'home-priority']) document.getElementById(id).value = 'all';
    document.getElementById('home-order').value = 'logical';
    renderGrid();
  }

  filters.addEventListener('change', event => {
    const selectedInput = event.target.closest('#home-needs-options input');
    const selectedValue = selectedInput?.value;
    if (event.target.closest('#home-needs-options')) {
      if (event.target.checked) selectedNeeds.add(event.target.value);
      else selectedNeeds.delete(event.target.value);
    }
    renderGrid();
    if (selectedValue) {
      document.querySelector(`#home-needs-options input[value="${selectedValue}"]`)?.focus({preventScroll: true});
    }
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-home-priority]');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const id = button.closest('[data-home-priority-id]').dataset.homePriorityId;
    const level = button.dataset.homePriority;
    const map = {...priorityMap()};
    if (map[id] === level) delete map[id];
    else map[id] = level;
    try { localStorage.setItem(priorityKey(), JSON.stringify(map)); }
    catch { toast('Não foi possível salvar a prioridade neste navegador.'); return; }
    priorities = map;
    syncPriorities();
    if (document.getElementById('home-order').value === 'priority' || document.getElementById('home-priority').value !== 'all') {
      renderGrid();
      const same = [...track.querySelectorAll('[data-home-priority-id]')].find(group => group.dataset.homePriorityId === id);
      const next = same?.querySelector(`[data-home-priority="${level}"]`) || document.getElementById('home-priority');
      next.focus({preventScroll: true});
    }
    document.getElementById('home-priority-status').textContent = map[id] ? `Prioridade ${levels[level].toLowerCase()} marcada.` : 'Prioridade removida.';
  }, true);
  document.addEventListener('click', event => {
    if (event.target.closest('[data-home-clear]')) clearFilters();
    const categoryButton = event.target.closest('[data-v14-goal]');
    const backButton = event.target.closest('[data-home-categories]');
    if (categoryButton || backButton) {
      const destination = document.getElementById(categoryButton ? 'home-results' : 'home-category-grid');
      destination.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    }
  });

  window.MivHomeHub = {
    localCatalog: catalog,
    localPriorities: priorityMap,
    localMatchesAccess: matchesAccess,
    localCard(entry) { return entry.assessment ? decorate(renderers.analysisCard(entry.assessment), entry.id, entry.title) : renderers.resourceCard(entry.item); },

    render(context) {
      renderers = context;
      if (currentGoal !== context.goal) selectedNeeds.clear();
      currentGoal = context.goal;
      const category = currentCategory();
      document.getElementById('home-results-title').textContent = category?.heading || 'Soluções em destaque para começar';
      document.getElementById('home-results-description').textContent = category?.description || 'Explore estas sugestões ou escolha uma das oito categorias para encontrar os recursos mais próximos do seu momento.';
      document.querySelectorAll('[data-v14-goal]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.v14Goal === currentGoal)));
      renderGrid();
    },
    refresh: renderGrid
  };
  window.addEventListener('storage', event => {
    if (event.key === priorityKey()) { priorityOwner = ''; renderGrid(); }
  });

  // Only server-published configuration controls the shared homepage.
  function applyPublished(published) {
    if (!published || !Array.isArray(published.categories) || published.categories.length !== 8 || !Array.isArray(published.featured)) return;
    for (let i=0;i<8;i++) if(published.categories[i].id !== config.categories[i].id) return;
    Object.assign(config, published);
    Object.assign(localHeroCopy, config.hero);
    document.getElementById('heroTitle').textContent = config.hero.title;
    document.getElementById('heroText').textContent = config.hero.text;
    for (const [index, plan] of ['pro','premium'].entries()) {
      const article = document.querySelectorAll('#planos .home-outcome-plan')[index];
      article.querySelector('h3').textContent = config.plans[plan].title;
      article.querySelector(':scope > ul').innerHTML = config.plans[plan].benefits.map(text=>'<li>'+esc(text)+'</li>').join('');
    }
    for (const category of config.categories) {
      const button = categoryGrid.querySelector('[data-v14-goal="'+category.id+'"]');
      if (!button) continue;
      button.querySelector('strong').textContent = category.title;
      button.querySelector(':scope > span:not(.home-category-icon)').textContent = category.summary;
    }
    window.MivHomepage?.refreshCatalog();
  }
  fetch('/api/diagnoses?action=home-config', {cache:'no-store'}).then(async response=>{
    if(response.ok) applyPublished((await response.json()).document);
  }).catch(()=>{});

  const offers = document.querySelector('#solucoes-acessiveis .commerce-featured');
  if (offers) new MutationObserver(renderGrid).observe(offers, {childList: true});
  setTimeout(() => {
    renderTracks();

  }, 0);
})();

// Presentation of the existing monthly report and market research flow.
(() => {
  const example = document.getElementById('monthlyExampleDialog');
  const exampleButton = document.getElementById('viewMonthlyExample');
  exampleButton.onclick = () => example.showModal();
  document.getElementById('closeMonthlyExample').onclick = () => { example.close(); exampleButton.focus(); };

  const icons = [
    '<rect x="4" y="4" width="24" height="24" rx="7"/><circle cx="16" cy="16" r="6"/><circle cx="24" cy="8" r="1" fill="currentColor"/>',
    '<path d="M19 29V18h4l1-5h-5V9c0-2 1-3 4-3h2V2h-4c-5 0-8 3-8 8v3H9v5h4v11"/>',
    '<path d="M19 3v18a6 6 0 1 1-5-6M19 3c1 6 4 8 9 8V6c-3 0-5-1-5-3"/>',
    '<path d="M27 16H16v5h6c-2 4-8 5-12 1S6 12 10 9c3-2 7-2 10 0l4-4C17-1 4 3 3 14s13 20 21 12c3-3 4-6 3-10Z"/>',
    '<rect x="2" y="6" width="28" height="20" rx="6"/><path d="m13 11 9 5-9 5Z" fill="currentColor" stroke="none"/>',
    '<rect x="2" y="4" width="28" height="24" rx="3"/><path d="M2 11h28M7 8h1m3 0h1M8 17l-3 3 3 3m16-6 3 3-3 3m-6-8-4 10"/>',
    '<path d="M3 12h26l-3-8H6l-3 8ZM5 12v16h22V12M11 28V18h10v10M3 12c0 5 6 5 6 0 0 5 7 5 7 0 0 5 7 5 7 0 0 5 6 5 6 0"/>'
  ];
  const picker = document.getElementById('competitorChannels');
  const selected = new Set();
  const button = document.getElementById('refreshCompetitors');
  let researching = false;
  picker.innerHTML = COMPETITOR_CHANNELS.map((channel, index) => `<button type="button" data-home-channel="${markEsc(channel)}" aria-pressed="false"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[index]}</svg><span>${markEsc(channel)}</span><small>Selecionar</small></button>`).join('');
  picker.addEventListener('click', event => {
    const choice = event.target.closest('[data-home-channel]');
    if (!choice || researching) return;
    const channel = choice.dataset.homeChannel;
    if (selected.has(channel)) selected.delete(channel); else selected.add(channel);
    choice.setAttribute('aria-pressed', String(selected.has(channel)));
    choice.querySelector('small').textContent = selected.has(channel) ? 'Selecionado ✓' : 'Selecionar';
    button.textContent = selected.size ? `Pesquisar ${selected.size} ${selected.size === 1 ? 'canal' : 'canais'}` : 'Pesquisar canais selecionados';
    renderCompetitorInsights();
  });
  renderCompetitorInsights = () => {
    const host = document.getElementById('competitorTrack');
    const results = competitorInsightItems.filter(item => item.special === 'competitor-insight' && isLiveMarketItem(item) && selected.has(item.channel || item.title));
    host.innerHTML = results.map((item, index) => marketCard(item, index, competitorCardLimit(), 'Radar de concorrentes')).join('');
    host.hidden = !results.length;
    bindCards(); bindPlanScrolls();
  };
  const research = refreshCompetitors;
  refreshCompetitors = async (suggest = false, channel = '', link = '') => {
    if (suggest || channel) return research(suggest, channel, link);
    if (researching) return;
    if (!selected.size) { setCompetitorStatus('Selecione pelo menos um meio de comunicação acima.'); picker.querySelector('button').focus(); return; }
    if (!mivUser) {
      await research(false, '', link);
      renderCompetitorInsights();
      return;
    }
    if (!accessState.ready) await loadAccessFromSupabase();
    if (!hasProAccess()) return research(false, [...selected][0], link);
    const niche = state.profile.niche;
    researching = true;
    picker.querySelectorAll('button').forEach(choice => choice.disabled = true);
    try {
      for (const choice of selected) {
        if (state.profile.niche !== niche) break;
        button.disabled = true;
        await research(false, choice, link);
      }
    } finally {
      researching = false;
      picker.querySelectorAll('button').forEach(choice => choice.disabled = false);
      button.disabled = false;
      button.textContent = `Pesquisar ${selected.size} ${selected.size === 1 ? 'canal' : 'canais'}`;
      renderCompetitorInsights();
    }
  };
  renderCompetitorInsights();
})();
