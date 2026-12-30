# Revisão de departamentos e piloto de estratégia

- Listagem dos oito departamentos e da Central remove aliases comerciais de análises já presentes, sem apagar produtos, compras ou históricos.
- A estratégia `diferenciacao` usa um painel expansível com contagens por situação, filtros, próximos passos e orientação personalizada separada. Outros checklists mantêm seu formato.
- Contagem de pontos revisados não é nota de desempenho. Sem resposta e fora do foco não são falhas.
- O mapa inicial mantém título, chamada e um parágrafo curto.
- Administrador identifica tipos e vínculos agrupados, disponibiliza as 23 ferramentas e informa o piloto. Os vínculos são preservados na configuração e nos produtos.
- Validação: 275 testes passaram; sintaxe JavaScript e build público passaram. Filtros, contagens, abertura do piloto e painel de orientação conferidos no site publicado. Login administrativo necessário para conferir dados privados pela interface.
- Reversão: restaurar os arquivos desta alteração a partir do commit de produção `ba529b4adfc05fc42edc1f4122b553d8721a41cf` e remover os três novos módulos públicos. Nenhuma migração ou alteração de registros de produção foi executada.

## Conferência autenticada do administrador

- Sessão administrativa conferida pela interface: oito departamentos e editor compartilhado de análises carregaram.
- Removido o rótulo antigo de autoavaliação das análises nas opções administrativas. O Termômetro continua sendo a autoavaliação do departamento.
- Financeiro, Orçamentos, Agendamentos, Calendário e MARK identificados como ferramentas; mentorias e consultorias como apoio especializado.
- A lista administrativa inclui recursos ativos adicionados por necessidade comercial, preservando seus vínculos e agrupando os diagnósticos na análise correspondente.
- Ordenação administrativa respeita o tipo do recurso e ignora vínculos comerciais agrupados.
- Validação adicional: 276 testes passaram e build público aprovado. Nenhuma edição foi publicada nos registros administrativos durante a conferência.
