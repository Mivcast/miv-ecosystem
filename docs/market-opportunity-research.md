# Mercado e oportunidade: pesquisa do setor

O card abre um panorama pesquisado, em vez da autoavaliação de três pontos. A autoavaliação histórica da consultoria completa e suas respostas são preservadas, sem alterar automaticamente pontuações ou passos aplicados.

## Experiência

- Confirma o nicho canônico já selecionado. A correção usa o seletor existente do início, evitando criar um segundo perfil silenciosamente.
- Permite um subsegmento opcional e a região, com identificação explícita do recorte de cada indicador.
- Mostra fatos com fontes, estatísticas com período e publicação, oportunidades, riscos, interpretação prudente para decisões, projeções publicadas e cenários qualitativos separados.
- Mostra ausência de dados quando o recorte não tem suporte. Pesquisa atualizada não significa que todos os dados tenham sido publicados hoje.
- Salva o último relatório por conta, empresa, nicho, região e segmento. A Central permite reabertura e impressão/PDF. Reabertura não consome nova interação.
- A confirmação de nicho também aparece nas entrevistas dos demais cards; não muda seu conteúdo nesta revisão.

## Acesso e consumo

A pesquisa exige a liberação integral de `diagnosis:mercado`, pelas regras existentes. Uma cortesia de um ponto não libera as três soluções ou o panorama inteiro. Compra do card, PRO e Premium conservam seus direitos existentes. A pesquisa utiliza uma interação da franquia MARK.IA vigente da conta. O aprofundamento em conversa dentro das análises mantém a regra própria do MARK contextual.

O contador compartilhado utiliza comparação e atualização condicional para evitar ultrapassar a franquia com pedidos simultâneos. Há trava temporária por usuário e intervalo técnico de um minuto entre pesquisas concluídas. Em erro, a reserva de interação é devolvida; indisponibilidade do banco nessa devolução é registrada, sem fingir sucesso. Não foram alterados preços nem regras de pagamento.

## Evidência e implementação

Usa o provedor Gemini já conectado, com Google Search. Primeiro pesquisa em texto com citações; depois organiza somente as evidências recebidas em um relatório estruturado, sem uma segunda busca. As duas etapas fazem parte de uma interação de pesquisa na franquia do usuário. Envia somente atividade, recorte e região; não envia nome, telefone ou e-mail para essa pesquisa. Reconhece fontes primárias por domínios institucionais e setoriais, aceita links fornecidos nos metadados de grounding, e confere o vínculo de cada estatística/projeção com os trechos de suporte e a publicação. Essa conferência estrutural não substitui uma auditoria humana do estudo nem garante ausência de erros da IA. URLs desconhecidas, números sem suporte e períodos futuros apresentados como dados observados são descartados. Não há fallback que invente um panorama em caso de falha.

As sugestões de pesquisa fornecidas pelo Google são exibidas em iframe isolado, sem scripts ou acesso à origem da aplicação. As fontes aparecem junto aos dados e ao final. Conteúdo e instruções privadas permanecem fora do diretório público.

Referências técnicas consultadas:

- https://firebase.google.com/docs/ai-logic/grounding-google-search
- https://docs.cloud.google.com/gemini/platform/models/tools/grounding/grounding-with-google-search
- https://vercel.com/docs/functions/configuring-functions/duration

## Validação e rollback

Testes automatizados cobrem confirmação, recorte, fontes primárias, números sem suporte, períodos/publicações inválidos, projeções versus cenários, escape de HTML, autenticação, empresa, liberação do card, consumo e devolução da franquia, trava de concorrência, salvamento e leitura sem regeneração. A prévia visual local não ficou acessível ao navegador nesta sessão por restrição de rede do ambiente; não deve ser reportada como validada. A pesquisa real com uma conta autenticada deve ser distinguida dos testes com respostas simuladas.

Não há migração. Os dados usam novos tipos de `user_progress`, isolados dos registros existentes. Rollback: restaurar a árvore/deployment de `68008f923276b18455ea66229ac721f8cbeabbfa`. Os novos registros podem permanecer: a versão anterior os ignora.

Validation result: 137 automated tests passed. Local visual access was blocked by the environment network, so no local visual success is claimed. Real provider results must not be confused with the simulated fixtures used in automated tests.
