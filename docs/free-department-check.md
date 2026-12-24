# Termômetros gratuitos dos oito departamentos

Cada departamento tem um card fixo no começo do ambiente e no começo da sua faixa na Central. Todos os oito cards são gratuitos para contas autenticadas, independentemente de assinatura. Não usam IA, franquia MARK nem cortesias de soluções pagas. A navegação após o cadastro retorna ao departamento escolhido.

## O que a porcentagem significa

É uma autoavaliação declarada de conhecimento e aplicação dos assuntos presentes naquele departamento, não uma auditoria ou certificação de saúde financeira. Os passos de aplicação e seus percentuais anteriores permanecem separados.

- Não sei ou ainda não aplico: zero.
- Entendo em parte / preciso melhorar: um ponto.
- Entendo e aplico bem: dois pontos.
- Não se aplica: exige justificativa e sai do denominador.

Os assuntos repetidos são reunidos. Autoavaliação e compra avulsa do mesmo assunto não criam peso adicional. Serviços relacionados a identidade visual, por exemplo, medem a competência de manter uma identidade adequada; contratar cada serviço não é condição para a nota.

Pontuação = pontos declarados / máximo dos assuntos aplicáveis. Perguntas pendentes ficam explícitas e não permitem chegar a cem por cento. O arredondamento nunca transforma uma resposta parcial em cem. Sem pontos aplicáveis, não há nota. Todos os assuntos aplicáveis precisam estar no nível máximo para chegar a cem.

## Fonte das perguntas

As perguntas são competências definidas em `department-check-data.js`, vinculadas aos recursos ativos e à configuração administrativa dos departamentos. O serviço inclui os recursos publicados por assunto e deduplica os temas. Novos recursos sem uma competência curada recebem uma pergunta explícita sobre o objetivo daquele recurso, em vez de serem ignorados.

Respostas de uma competência compartilhada são reutilizadas nos departamentos relacionados da mesma conta, empresa e nicho. A interface informa essa reutilização. Se a configuração mudar enquanto a pessoa responde, o servidor exige recarregar a versão antes de salvar.

## Resultado e dados

O resultado separa pontos declarados como dominados, dificuldades indicadas, pendências e justificativas de não aplicação. As dificuldades levam aos cards relacionados, conservando as regras de acesso desses conteúdos. A autoavaliação não libera material pago nem compra serviços automaticamente.

As respostas ficam em `user_progress`, tipo `department-competency-v1`, separadas por usuário, empresa e nicho. O servidor calcula os resultados; não aceita uma porcentagem enviada pelo navegador. Não há migração nem substituição de dados anteriores. Exemplos de empresas usam respostas fictícias e não escrevem na conta do visitante.

É possível rever respostas e imprimir o resultado/PDF. O Admin informa que os termômetros são gratuitos e fixos; sua presença não depende da ordem dos recursos comerciais.

## Validação e rollback

Testes cobrem os oito departamentos, deduplicação, disponibilidade gratuita, exemplos, pesos, pendências, cem por cento, arredondamento, não aplicação, competência compartilhada, isolamento de conta/empresa/nicho, versão do questionário e tentativa de salvar IDs ou valores falsos. A prévia visual local continua bloqueada pela rede do ambiente; não se deve confundi-la com uma validação visual realizada.

Rollback: restaurar o deployment ou árvore de `cebb607cb61b3c2f2c6cc9c71bf1111c8e0aedaa`. Os novos registros de competência podem permanecer: versões anteriores os ignoram.

Validation result: 152 automated tests passed. Production public metadata and authentication boundaries should be verified after deployment; no authenticated visual or personal-response save is claimed from simulated tests.
