# Ferramentas empresariais e calendário integrado — validação

Entrega: 23 novas ferramentas, calendário integrado, correção da navegação do calendário e documento de contexto para ChatGPT. Acesso padrão Pro/Premium ou direitos adquiridos/cortesia, sem alteração de preço dos planos. Recursos locais de cálculo/cadastro/exportação não usam franquia de IA. Botões de geração indicam uma interação.

## Validação automatizada

264 testes passaram, incluindo a base anterior de 212 testes. As novas verificações cobrem:

- Registro dos 23 recursos nos oito departamentos e validação de cada conjunto de campos.
- Renderização de prévias para os 23 recursos e escape de textos fornecidos pelo usuário.
- Preço, contribuição, ponto de equilíbrio, resultado estimado e percentuais impossíveis.
- Distribuição publicitária que soma 100%, hipóteses ausentes de CPC e conversões inválidas.
- Funil de uma mesma base, divisões por zero e aumento impossível entre etapas.
- Caixa em ordem cronológica, saldo negativo inicial e insuficiência projetada.
- Indicadores mensais, meses duplicados, metas e falta de comparação anterior.
- Ranking explícito de oportunidades.
- Datas de aniversário, anos bissextos, retorno, ações, campanhas, conteúdos e registros arquivados.
- Montagem e codificação do WhatsApp, números internacionais e bloqueio do botão sem autorização registrada. Nenhuma mensagem é enviada pelos testes.
- Cadastro por empresa, comparação de revisões, conflito de gravação e troca de empresa durante a recuperação da sessão.
- Direitos Pro e cortesia semanal verificados no servidor.
- Publicação comercial por allowlist e exclusão de campos de clientes, notas e finanças.
- Retirada de página do ar sem depender de um plano ativo.
- Arquivos por conteúdo detectado, limites e rejeição de documentos ativos não suportados.
- Domínios públicos HTTPS, bloqueio de destinos privados e verificação estática de HTML sem fabricar nota de Lighthouse.
- Conteúdos de exatamente 30 dias completos.
- Uso do modelo configurado, snapshot de resultado, devolução de interação quando geração ou gravação falha e encerramento do trabalho em andamento.
- Abertura do calendário inline no departamento, integração por empresa e os caminhos legados de calendário/plano mensal/recursos anunciados.

Os testes de IA, banco e DOM usam fixtures controladas. Eles validam contratos e comportamento do código, sem comprovar uma resposta real de todos os serviços externos.

## Banco

A migração `20261228190000_business_tools.sql` foi aplicada apenas ao projeto MIV Ecosystem `wgqdpzsqxicvaafktwnp`.

- 23 registros ativos de ferramentas criados no catálogo, sem sobrescrever registros existentes.
- Bucket privado de arquivos com limite de 2 MB e formatos permitidos.
- Estrutura de páginas publicadas com RLS e acesso direto negado a anon/authenticated; a API publica apenas o snapshot confirmado.
- Teste transacional de cadastro/publicação inicial, permissões e bucket passou e foi revertido integralmente. Zero linhas de teste de publicação permaneceram.

Não foram apagados usuários, assinaturas ou registros de empresas reais.

## Interface e limites da verificação

O servidor de teste isolado pode ser executado com `node scripts/qa-business-tools.cjs`. Ele usa somente dados fictícios e não faz chamadas reais ao provedor ou ao banco. Não é incluído no build público e não é um modo de autenticação do produto.

Nesta sessão, o navegador integrado retornou erro de conexão ao endereço local. Portanto, não se deve declarar que todos os formulários foram operados visualmente no ambiente local. A navegação pública após publicação e os testes automatizados têm evidências separadas. Geração real, upload real de arquivos pela conta e impressão/PDF no dispositivo do usuário ainda precisam de uma conferência logada. Não foi realizada compra, envio de WhatsApp ou postagem.

## Recursos antigos

Calendário e plano mensal mantêm seus próprios fluxos. Foi retirada a montagem indevida de uma análise adicional ao abrir essas ferramentas. Os dois IDs de calendário existentes seguem para o mesmo controlador inline.

Os cards antigos `markia-app`, `agendamentos`, `financeiro` e `orcamentos` usam o estado `notify`/em desenvolvimento. Os testes verificam essa rota; não comprovam execução de um aplicativo independente, agenda de reservas, financeiro completo ou propostas. Não foram convertidos silenciosamente em sistemas concluídos.

## Rollback

Código anterior: commit remoto `218d3c08439bb9843a60b48adde32c5941f35aca`, deploy `dpl_9Rveitu25JvCT6anCAZh7xhM2i3E`.

Se for preciso reverter a interface, manter os dados e o bucket; não executar reversão destrutiva do banco. Os novos itens de catálogo podem ser desativados de forma reversível. Páginas efetivamente publicadas por usuários exigem tratamento explícito, sem apagar o histórico ou deixar o endpoint indisponível sem comunicação.
