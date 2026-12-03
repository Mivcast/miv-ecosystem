/* Shared public homepage defaults. Prices and permissions stay in their existing sources. */
(function(root){const config={
  "featured": [
    "canais",
    "local",
    "whatsapp",
    "oferta"
  ],
  "categories": [
    {
      "id": "foundation",
      "icon": "◇",
      "title": "Criar ou estruturar minha marca",
      "summary": "Fundação, identidade e estratégia.",
      "heading": "Construa uma marca com fundamento, identidade e direção.",
      "description": "Comece entendendo o mercado e seu público. Depois, defina o valor da marca, organize sua identidade e prepare uma apresentação consistente para o negócio.",
      "commercialNeeds": [
        "brand",
        "organization"
      ],
      "needs": [
        {
          "id": "strategy",
          "title": "Fundamentos e estratégia",
          "ids": [
            "assessment:mercado",
            "assessment:publico",
            "assessment:modelo",
            "assessment:proposta"
          ]
        },
        {
          "id": "identity",
          "title": "Identidade visual",
          "ids": [
            "assessment:identidade",
            "identidade",
            "svc-logo",
            "svc-vetor",
            "svc-manual"
          ]
        },
        {
          "id": "presentation",
          "title": "Apresentação da marca",
          "ids": [
            "diferenciacao",
            "branding-digital",
            "svc-midiakit",
            "livro-branding-marketing",
            "video-branding-base"
          ]
        }
      ]
    },
    {
      "id": "positioning",
      "icon": "◎",
      "title": "Posicionar e valorizar minha marca",
      "summary": "Diferenciação, autoridade e valor.",
      "heading": "Mostre por que sua marca merece ser escolhida.",
      "description": "Identifique diferenciais, fortaleça sua proposta de valor e alinhe a comunicação para transmitir confiança e aumentar o valor percebido pelos clientes.",
      "commercialNeeds": [
        "brand"
      ],
      "needs": [
        {
          "id": "difference",
          "title": "Diferenciação e posicionamento",
          "ids": [
            "assessment:diferencial",
            "assessment:proposta",
            "diferenciacao"
          ]
        },
        {
          "id": "trust",
          "title": "Autoridade e confiança",
          "ids": [
            "assessment:presenca",
            "branding-digital",
            "branding-fisico",
            "svc-institucional",
            "svc-midiakit"
          ]
        },
        {
          "id": "consistency",
          "title": "Consistência e apresentação",
          "ids": [
            "identidade",
            "svc-manual",
            "svc-arte",
            "video-branding-base",
            "livro-branding-marketing",
            "livro-digital-influencer"
          ]
        }
      ]
    },
    {
      "id": "products",
      "icon": "◆",
      "title": "Melhorar meus produtos e serviços",
      "summary": "Ofertas, preços e competitividade.",
      "heading": "Torne o que você vende mais desejado e rentável.",
      "description": "Analise suas ofertas, reveja preços e margens e encontre formas de apresentar benefícios, criar pacotes e melhorar a competitividade dos seus produtos e serviços.",
      "commercialNeeds": [
        "profit",
        "sales"
      ],
      "needs": [
        {
          "id": "product",
          "title": "Produto e proposta de valor",
          "ids": [
            "assessment:produto",
            "assessment:proposta",
            "diferenciacao"
          ]
        },
        {
          "id": "pricing",
          "title": "Preços e lucratividade",
          "ids": [
            "assessment:preco",
            "assessment:ticket",
            "financeiro",
            "orcamentos"
          ]
        },
        {
          "id": "offers",
          "title": "Ofertas, pacotes e apresentação",
          "ids": [
            "assessment:oferta",
            "oferta",
            "ticket",
            "svc-arte",
            "svc-midiakit",
            "video-vendas-base"
          ]
        }
      ]
    },
    {
      "id": "physical",
      "icon": "▥",
      "title": "Profissionalizar minha presença física",
      "summary": "Ambientes, fachadas e experiência.",
      "heading": "Transforme seu espaço em uma experiência que valoriza a marca.",
      "description": "Veja como fachada, ambiente, materiais e atendimento presencial podem transmitir profissionalismo, facilitar a escolha do cliente e fortalecer sua presença local.",
      "commercialNeeds": [
        "brand",
        "attraction"
      ],
      "needs": [
        {
          "id": "experience",
          "title": "Ambiente e experiência",
          "ids": [
            "assessment:presenca",
            "branding-fisico",
            "assessment:atendimento"
          ]
        },
        {
          "id": "materials",
          "title": "Identidade e materiais físicos",
          "ids": [
            "identidade",
            "svc-logo",
            "svc-manual",
            "svc-impressos",
            "svc-arte"
          ]
        },
        {
          "id": "local",
          "title": "Visibilidade local",
          "ids": [
            "local",
            "svc-google",
            "parcerias",
            "equipe-marketing"
          ]
        }
      ]
    },
    {
      "id": "digital",
      "icon": "◫",
      "title": "Profissionalizar minha presença digital",
      "summary": "Sites, redes sociais e canais digitais.",
      "heading": "Prepare seus canais digitais para apresentar, conectar e vender.",
      "description": "Organize os canais que fazem sentido para seu negócio, melhore a apresentação da marca e facilite o caminho de quem encontra sua empresa até o primeiro contato.",
      "commercialNeeds": [
        "brand",
        "attraction",
        "whatsapp"
      ],
      "needs": [
        {
          "id": "channels",
          "title": "Estrutura e apresentação dos canais",
          "ids": [
            "assessment:presenca",
            "canais",
            "branding-digital",
            "svc-site",
            "svc-lp",
            "svc-link"
          ]
        },
        {
          "id": "social",
          "title": "Redes sociais e conteúdo",
          "ids": [
            "svc-instagram",
            "svc-facebook",
            "svc-linkedin",
            "svc-15artes",
            "svc-video",
            "video-conteudo-base",
            "livro-digital-influencer",
            "livro-youtuber"
          ]
        },
        {
          "id": "digital-sales",
          "title": "Busca, atendimento e venda online",
          "ids": [
            "svc-google",
            "svc-whatsapp",
            "svc-loja",
            "svc-market",
            "svc-market40",
            "whatsapp"
          ]
        }
      ]
    },
    {
      "id": "attraction",
      "icon": "↗",
      "title": "Atrair mais clientes",
      "summary": "Visibilidade, divulgação e aquisição.",
      "heading": "Faça sua empresa chegar às pessoas com maior potencial de compra.",
      "description": "Entenda quem deseja conquistar, escolha onde divulgar e organize conteúdos, campanhas e parcerias para gerar interesse pelos seus produtos ou serviços.",
      "commercialNeeds": [
        "attraction"
      ],
      "needs": [
        {
          "id": "audience",
          "title": "Público e canais de aquisição",
          "ids": [
            "assessment:publico",
            "assessment:atracao",
            "canais",
            "local",
            "svc-google"
          ]
        },
        {
          "id": "campaigns",
          "title": "Conteúdo e campanhas",
          "ids": [
            "assessment:conteudo",
            "calendario",
            "svc-15artes",
            "svc-video",
            "video-marketing-base",
            "video-conteudo-base"
          ]
        },
        {
          "id": "partnerships",
          "title": "Parcerias e participação da equipe",
          "ids": [
            "parcerias",
            "equipe-marketing",
            "svc-instagram",
            "svc-facebook",
            "svc-lp"
          ]
        }
      ]
    },
    {
      "id": "sales",
      "icon": "↺",
      "title": "Vender mais e fidelizar clientes",
      "summary": "Conversão, relacionamento e receita.",
      "heading": "Converta mais oportunidades e fortaleça cada relacionamento.",
      "description": "Melhore suas ofertas e seu atendimento, acompanhe os interessados e crie uma rotina de pós-venda para estimular novas compras e indicações.",
      "commercialNeeds": [
        "sales",
        "whatsapp",
        "profit"
      ],
      "needs": [
        {
          "id": "conversion",
          "title": "Atendimento e conversão",
          "ids": [
            "assessment:atendimento",
            "assessment:processo",
            "whatsapp",
            "vendas-tecnicas",
            "orcamentos",
            "svc-whatsapp"
          ]
        },
        {
          "id": "value",
          "title": "Oferta e valor de cada venda",
          "ids": [
            "assessment:oferta",
            "assessment:ticket",
            "oferta",
            "ticket"
          ]
        },
        {
          "id": "loyalty",
          "title": "Pós-venda e fidelização",
          "ids": [
            "assessment:retencao",
            "followup",
            "agendamentos",
            "video-vendas-base"
          ]
        }
      ]
    },
    {
      "id": "organization",
      "icon": "▦",
      "title": "Organizar e evoluir meu negócio",
      "summary": "Planejamento, resultados e crescimento.",
      "heading": "Organize as decisões e acompanhe a evolução do seu negócio.",
      "description": "Estruture a operação, identifique gargalos e acompanhe os números que orientam suas decisões. Use planejamento e ferramentas para transformar prioridades em ações.",
      "commercialNeeds": [
        "organization",
        "profit"
      ],
      "needs": [
        {
          "id": "planning",
          "title": "Planejamento e operação",
          "ids": [
            "assessment:modelo",
            "monthly-strategy-plan",
            "tool-calendario",
            "agendamentos",
            "equipe-marketing"
          ]
        },
        {
          "id": "results",
          "title": "Finanças e resultados",
          "ids": [
            "assessment:indicadores",
            "assessment:gargalos",
            "financeiro",
            "orcamentos",
            "livro-admin-sabedoria"
          ]
        },
        {
          "id": "growth",
          "title": "Crescimento e orientação",
          "ids": [
            "assessment:expansao",
            "assessment:inovacao",
            "markia-app",
            "consult-markia",
            "mentoria-area",
            "consult-setor",
            "consult-completa",
            "consult-acomp"
          ]
        }
      ]
    }
  ],
  "hero": {
    "title": "Tudo o que seu negócio precisa para construir uma marca forte, vender mais e evoluir.",
    "text": "Descubra o que melhorar, encontre soluções para suas necessidades e conte com especialistas para colocar suas estratégias em prática."
  },
  "plans": {
    "pro": {
      "title": "Resolva suas necessidades",
      "benefits": [
        "Diagnósticos completos",
        "Estratégias para seu nicho",
        "Ferramentas de execução",
        "Calendário inteligente",
        "MARK.IA para apoiar suas decisões"
      ]
    },
    "premium": {
      "title": "Evolua todos os meses",
      "benefits": [
        "Tudo do Pro",
        "Plano estratégico mensal",
        "Inteligência de mercado",
        "Recomendações para revisar seus próximos passos",
        "MARK.IA avançado nas análises"
      ]
    }
  }
};if(typeof module!=="undefined"&&module.exports)module.exports=config;else root.MivHomeHubConfig=config;})(typeof window!=="undefined"?window:globalThis);
