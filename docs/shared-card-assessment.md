# Autoavaliação compartilhada nos ambientes

Abrir uma análise apresenta o card completo com as perguntas, resumo, respostas Ok/Mediano/Ruim e ações de informação/solução. O renderizador das perguntas é compartilhado com a consulta principal e utiliza EVOLUTION_DATA, incluindo as alterações do catálogo publicado. Não existe uma segunda cópia de perguntas ou respostas.

O modal usa o mesmo armazenamento por usuário/empresa/nicho e a mesma fila de sincronização já usada pela consultoria. Observações são opcionais, salvas como note do ponto existente, incluídas no relatório e levadas ao MARK junto com pergunta e resposta. O indicador real de sincronização aparece no modal, incluindo falha e tentativa novamente. A autoavaliação do usuário não muda por consultar uma solução.

Abrir o card não consome uma solução. A entrega de orientações continua atrás de MivDiagnosis.unlock e das regras do servidor. O modal de orientação mostra a explicação, motivo, estratégias/passos e exemplo já cadastrados; oferece contato com consultoria e mantém o MARK condicionado às permissões existentes. O relatório opcional reúne as respostas da consultoria, pode ser salvo na Central e impresso em PDF. Fechar solução ou relatório permite voltar à análise.

Validação: 105 testes Node aprovados, incluindo retomada após login pelo card e armazenamento/fila compartilhados. Build público concluído. Navegador em fixture isolada demonstrou resposta Ok refletida na consulta principal, observação no relatório, exportação PDF disponível, solução consultada sem alterar resposta, retorno ao card e layout de celular. A fixture usa sessão e entrega simuladas; não é uma compra nem uma gravação real de conta.

Rollback: código anterior e7360a9e7932279ce99ac1b12f91843f83e16bff. Sem migração de banco ou alteração de preços e limites.
