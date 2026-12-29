# Diagnóstico prático e páginas do site

- Página Sobre a MivCast: `/#sobre`. Seções originais de apresentação de Matheus, consultoria e execução, perguntas frequentes e consultoria guiada transferidas por movimentação dos nós existentes, mantendo IDs e listeners.
- Página de Planos: `/#planos`. Mesmos cards, preços, IDs de checkout e cupons. Links de planos existentes passam a navegar para essa página, inclusive na Central e no calendário.
- Âncoras da página institucional: `/#sobre/apoio-especializado`, `/#sobre/mivcast`, `/#sobre/duvidas`, `/#sobre/metodologia`.
- Início: resumo de consultoria com botão para a seção completa; retirada a linha de seleção da empresa junto ao mapa.
- Departamentos: sem prioridades de cenário fictício e sem o botão de personalizar identificação nesse cabeçalho. Identificação e nicho continuam editáveis nas informações compartilhadas. Blocos de Informações da Empresa e Termômetro com espaçamento menor; especialistas em resumo com link. Cinco cards por linha a partir de 1400 px, mantendo adaptação em telas menores.
- Visual: botão Tema claro/Tema escuro no menu e no rodapé. O visual atual continua como padrão. Preferência local do navegador (`miv:appearance:v1`), independente do nicho e sem alteração dos dados da empresa.

## Recomendações do diagnóstico

As mesmas oito perguntas são preservadas. Para os pontos com resposta negativa ou parcial, a prioridade apresenta o problema sinalizado, motivo para olhar para ele, primeiro teste prático e links para uma análise, uma estratégia e uma ferramenta registradas no catálogo. Até duas outras prioridades aparecem como próximas análises.

Respostas “Não sei avaliar” não entram na nota e geram investigação, não diagnóstico negativo. Se todas as respostas forem positivas, a indicação é de manutenção e validação, sem afirmar que a empresa inteira está saudável. Nenhuma abertura gera análise paga automaticamente ou ignora as permissões existentes.

## Medição

Usa os contadores agregados existentes, sem nova base ou migração:
- `section_open / quick:started`: início das oito perguntas.
- `section_open / quick:completed`: conclusão, uma vez por execução.
- `card_click / quick:click:<recurso>`: clique no recurso recomendado. Não implica acesso liberado, pagamento nem geração concluída.
- `section_open / quick:applied:<recurso>`: usuário declarou “Já aplico bem” em um passo que contém esse recurso, após clicar na recomendação nesta execução e após confirmação do salvamento. Não equivale a comprovação externa de resultado.

Não são enviados nome, telefone, e-mail, respostas ou pontuação. As contagens não representam usuários únicos nem uma jornada individual entre sessões. DNT e GPC continuam respeitados. O painel Interesse agregado identifica os destinos de diagnóstico. Métricas individuais com consentimento mantêm o fluxo anterior.

## Validação e reversão

270 testes automatizados aprovados, incluindo os oito caminhos de recomendação, respostas desconhecidas e positivas, destinos permitidos de métricas, movimentação das seções, navegação com âncoras e preferência visual independente do nicho. Build público aprovado. Navegação e contraste devem ser conferidos no site publicado nos dois temas.

Checkpoint local anterior: `checkpoint/practical-diagnosis-f825d87`. Produção anterior: commit `c36c29ca2877f8fcfb34a8cf03fa26de8a39d5ef`. Não há migração de banco nem mudança comercial nesta atualização.
