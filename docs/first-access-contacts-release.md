# Identificação inicial e autorização de WhatsApp

O primeiro uso dos ambientes/recursos por visitantes solicita nome, telefone com DDD e nicho. O envio registra a identificação em first_access_contacts, mesmo sem autorização comercial. A opção de WhatsApp começa desmarcada e não é necessária para continuar. Um aceite explícito grava texto e versão definidos pelo servidor em marketing_leads; não marcar preserva eventuais cancelamentos.

O admin mostra todos os contatos, com filtros para autorizados, sem autorização e cancelados. A lista continua protegida pela verificação existente de administrador e segundo fator. As tabelas e a RPC de captura não têm permissões para anon/authenticated; acesso apenas pelo backend. O frontend guarda somente nome/nicho e conclusão no navegador, sem armazenar telefone nessa identificação nova. Isso não cria sessão autenticada nem concede compra, plano ou conteúdo pago.

Validação: 101 testes Node passaram; build público concluído. Teste transacional com rollback verificou captura sem aceite, aceite explícito e preservação de cancelamento. RLS e ausência de grants públicos foram conferidos. Navegador local com API simulada conferiu entrada sem aceite e envio com aceite, incluindo largura de celular.

Advisors: tabela com RLS sem policies é intencional, pois só o backend a acessa. Avisos anteriores de funções de empresas/admin e configuração de senhas permanecem fora deste escopo.

Rollback: voltar o código ao commit 13c229ae01fb7ed4ed2e9c03b4137fb043d99464. A migração é aditiva e pode permanecer sem excluir contatos ou autorizações. Não apagar registros de consentimento para reverter a interface.

Esta entrega não altera o preço avulso, as cotas gratuitas nem implementa a futura regra de um novo card por semana.

Menu principal simplificado para Início, Departamentos (mapa), Consultoria (apoio especializado), Planos e Contato (rodapé com canais de atendimento). Controles de conta preservados.
