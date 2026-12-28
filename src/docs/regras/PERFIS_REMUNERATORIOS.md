# Perfis remuneratórios

As regras comuns estão em [PROJECT_RULES.md](../../../PROJECT_RULES.md). O motor oficial resolve o perfil da configuração efetiva do órgão. Os lançamentos, a memória e as exportações usam seus rótulos.

- **Gratificação de atividade** é o padrão. Na ausência de rótulos personalizados, mantém a apresentação de vencimento e GAJ da JMU e do CJF.
- **Subsídio** identifica a parcela básica como Subsídio por padrão e omite a gratificação secundária dos campos de composição e dos resultados.
- **Pontos de desempenho** apresenta o nome configurado para a gratificação e permite informar a pontuação. O campo em branco aplica o padrão cadastrado. A faixa vem da configuração e o motor aplica os limites e o valor do ponto.

Os holerites salvos guardam a entrada de pontos, o perfil resolvido e as linhas exibidas. Ao reabrir no simulador, os pontos informados são preservados e uma nova apuração usa a configuração aplicável. Holerites antigos continuam exibindo as linhas gravadas.

Em **Regras por Poder**, o painel permite cadastrar as chaves declarativas ausentes e versionar as existentes. Em **Órgãos**, o editor permite declarar substituições locais; a omissão preserva a herança. A gravação passa pela validação administrativa e pela confirmação de impacto. Consulte [Teto remuneratório](TETO_REMUNERATORIO.md) para as regras de subteto.

**Parâmetros obrigatórios:** antes de calcular a folha federal, `requiredParameters.ts` confere os parâmetros que ela usa. Se faltar algum no cadastro, o cálculo fica pendente e o aviso diz qual é. O código não presume valores.
