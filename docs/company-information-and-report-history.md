# Informações compartilhadas, histórico e relatório de Mercado

Esta entrega implementa as alterações solicitadas após a auditoria, preservando os oito departamentos, a experiência por nicho, preços, acesso, Termômetro e Meu Andamento.

## Comportamento

- Cada departamento tem Informações da Empresa. As visões reutilizam `companies` e `company_profiles`, com extensão JSON tipada e metadados para campos adicionais. Campos existentes continuam em suas colunas originais.
- Quem ainda só tem uma ideia pode usar um rascunho pessoal no armazenamento existente, sem criar empresa formal. O rascunho tem escopo pessoal e não substitui os dados de uma empresa já vinculada.
- Há configuração de entradas relevantes para as 20 análises. Campos condicionais mudam com modelo e estágio; preenchimento é opcional, com estados distintos para desconhecido, indisponível, não iniciado, não aplicável, aproximado e não informado por preferência.
- Cards relacionados reutilizam os dados pertinentes. Cenários temporários não gravam dados reais. Alterações de dados conhecidos pedem confirmação, e versões concorrentes são rejeitadas.
- O seletor de atividade funciona dentro dos modais e grava pelo mesmo serviço canônico usado no início do site. A paleta do nicho acompanha a alteração.
- O card Mercado começa oferecendo as análises já salvas. Somente uma escolha explícita de nova análise inicia pesquisa/consumo. Abertura de resultado salvo não chama o provedor de pesquisa.
- Cada nova orientação/relatório mantém uma versão em `analysis_runs` e uma entrada em `user_reports`, em transação com a atualização do resultado mais recente. O navegador não pode gravar ou consultar diretamente essa tabela de resultados.
- Os resultados legados que ainda existiam foram preservados e ligados ao histórico. Não são reconstruídas versões já sobrescritas antes desta atualização.
- O carregamento de Mercado mostra movimento e etapas efetivas reportadas pelo servidor, sem porcentagem inventada. A busca aprofunda estatísticas e projeções em recortes mais amplos, preservando a abrangência de cada dado.
- Estatísticas com período confirmado podem ser exibidas sem inventar dia/mês de publicação. Uma projeção publicada continua exigindo fonte e data conhecida. Não há garantia de encontrar todo dado municipal ou contratual privado.
- O relatório usa resumo objetivo, oportunidades em verde, riscos em vermelho, cuidados em amarelo, checklists e exemplos/cenários descritos em linguagem simples. A orientação MivCast é identificada como geração automática; não alega revisão humana individual.
- Os cálculos usam números declarados, validados e suficientemente atuais. A interpretação recebe esses cálculos sem poder substituir a fórmula ou os valores.
- No mapa inicial, a porcentagem aparece ao lado do nome de cada departamento. O significado continua sendo aplicação dos passos existentes.

## Compatibilidade e limites

A profundidade da pesquisa de Mercado foi melhorada; os demais roteiros não foram convertidos integralmente em novas metodologias investigativas. Eles recebem a camada compartilhada de informações e o histórico versionado. Ferramentas e relatórios nativos anteriores continuam com seus fluxos existentes.

Relatórios antigos conservam seu conteúdo. A nova pesquisa e os novos textos de interpretação se aplicam a execuções novas; reabrir um resultado não altera retroativamente sua conclusão.

O esquema foi alterado de forma aditiva pela migração `20261226103803_shared_company_information_and_analysis_history.sql`. Não há alteração de preços, cobrança, assinaturas ou permissões comerciais.

## Verificação

- Suíte Node e testes específicos de seleção contextual, estados desconhecidos, conflitos, simulações, histórico, acesso e reabertura sem nova pesquisa.
- Teste funcional SQL com usuário/empresa fictícios: gravação, manutenção de zero, rejeição de revisão antiga, isolamento empresarial, imutabilidade por ID, índice na Central e ideia sem empresa. Todas as linhas de teste são revertidas na mesma transação.
- Build público preserva a lista de arquivos permitidos e o orçamento de funções existente.
- Os testes com provedor simulado não equivalem à medição de cobertura de fontes de todos os setores. As lacunas permanecem explícitas; não há preenchimento de estatísticas ou projeções inventadas.
