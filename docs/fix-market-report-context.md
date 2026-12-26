# Correção pontual — relatório de mercado e atividade

## Problema confirmado

Em 26/12/2026, as chamadas do card retornavam erro genérico. Logs do Postgres confirmaram `permission denied for table user_progress`; a função Vercel retornava 503. A role do backend não tinha SELECT/INSERT/UPDATE/DELETE nessa tabela. A verificação anterior de RLS não cobria esses privilégios de objeto.

O formulário também permitia juntar livremente uma atividade confirmada com um segmento de outro setor.

## Correção

- Migração `20261226095413_restore_user_progress_backend_privileges.sql`: restaura somente os privilégios necessários de `service_role` em `user_progress`. Não altera políticas RLS, privilégios do navegador, dados, planos ou contas.
- Formulário passa a usar a atividade canônica, com correção pelo seletor existente; remove o segundo campo livre de segmento para novas pesquisas.
- Backend rejeita segmento independente e atividade desatualizada antes de reservar quota ou pesquisar.
- Relatórios antigos conservam seu recorte e podem ser reabertos pelas entradas existentes. Uma atualização usa a atividade canônica atual.
- Falhas de pesquisa exibem mensagens públicas específicas, sem alegar preservação de respostas locais que esse fluxo não coleta.
- Versão do recurso público atualizada para evitar manter o formulário antigo em cache.

## Verificação

Consulta ao banco confirmou os quatro privilégios de backend, RLS ativa e ausência de SELECT para `anon`. Testes cobrem recorte incompatível, mudança de atividade, histórico antigo, ausência do segundo campo e mensagem de falha com devolução da quota. A geração real com fontes deve ser distinguida dos fixtures de teste; não se deve declarar sucesso de pesquisa apenas por passar nesses testes.

Não inicia a reformulação estrutural descrita em `auditoria-inteligencia-empresarial.md`, que permanece aguardando aprovação.
