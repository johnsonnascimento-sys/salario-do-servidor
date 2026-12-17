# Auxílio-transporte

As regras comuns estão em [PROJECT_RULES.md](../../../PROJECT_RULES.md). O desconto sobre diárias é tratado em [Diárias](DIARIAS.md).

## Ministério Público da União

- A [Portaria PGR/MPU nº 350/2010 consolidada](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/96121978-2b52-44fb-8e61-8a562436db58/content), arts. 2º e 4º-A, disciplina o cálculo. A [Portaria PGR/MPU nº 151/2024](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/a178cffc-6996-4fe1-90be-8cea801fab26/content) foi publicada em 13/09/2024 e entrou em vigor em 28/10/2024.
- A cota-parte mensal equivale a 6% do vencimento do cargo efetivo proporcional a 22 dias. Para servidor sem cargo efetivo, aplica-se a retribuição do cargo em comissão. No perfil de vínculo externo, usa-se o vencimento básico de origem documentado.
- O modo mensal recebe a despesa total, preservando o cálculo dos holerites salvos. A opção por dias presenciais fica disponível nas competências completas cobertas por `org_capabilities.benefits.transportByAttendanceFrom`. Nesse modo o usuário informa o gasto diário de ida e volta e a quantidade de dias de deslocamento presencial, excluindo os dias sem direito ao auxílio. O motor multiplica o gasto diário pelos dias informados e aplica a cota-parte proporcional aos mesmos dias.
- Se o gasto for igual ou inferior à cota-parte, o auxílio e o desconto são zerados. A base mensal, a quantidade de dias de referência e a alíquota vêm de `payroll_rules`.
