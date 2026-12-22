# Abertura direta de análises

Os cards de análises dos ambientes e da Central agora usam o modal específico já existente, em vez de rolar até a consultoria geral. O botão foi renomeado para Abrir análise. O login retoma o ponto selecionado sem mudar de ambiente. Os acessos, cortesias e paywalls continuam sendo verificados pelo fluxo existente.

Verificação: Mercado → Mercado e oportunidade abre o modal correspondente e mantém #environments; fechar mantém o ambiente. Navegador com identidade e conteúdo demonstrativos, sem chamadas reais de conta/pagamento. Teste de regressão verifica a retomada após login sem trocar a rota. Build público e suíte Node executados.

Rollback: voltar o código ao commit 9b622fb075794619306556720c7c66fe5776813f. Sem migração de banco.
