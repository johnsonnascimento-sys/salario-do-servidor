# Adicional de qualificação

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e os módulos relacionados quando a mudança os afetar.

## AQ de treinamento em percentual

1. No Judiciário, até 12/2025, cada conjunto de ações de treinamento de pelo menos 120 horas vale 1% do vencimento básico, até 3% ([Lei nº 11.416/2006, art. 15, V e § 2º, redação original](https://www2.camara.leg.br/legin/fed/lei/2006/lei-11416-15-dezembro-2006-548306-publicacaooriginal-63468-pl.html)).
2. Cada conjunto fecha em centavos antes da soma. É o que a folha paga: holerite da JMU de 10/2025, com três conjuntos sobre R$ 5.663,47, traz R$ 169,89 (3 × R$ 56,63), e não R$ 169,90. CJF e PJU seguem a mesma lei, ainda sem holerite que confirme.
3. A fração por conjunto vem de `power_config.aq_rules.treinamento_coef`. Sem ela, o percentual é aplicado de uma vez: é o caso do MPU, até haver holerite que mostre como a folha arredonda.
4. `calculateTrainingAq` é a única fonte dessa conta para a folha mensal e para as bases que incluem o AQ.
5. Desde 2026, o AQ do Judiciário é uma fração do valor de referência, sem esta regra.

## AQ em múltiplos do valor de referência (Judiciário)

1. Os múltiplos vêm de `power_config.aq_rules.vr_title_options` e `vr_training_options`, comuns a todo o PJU, e servem ao simulador e ao comparador. O código não guarda cópia: sem o cadastro, só aparece “Nenhum”.
2. Valores: especialização 1, duas especializações 2, mestrado 3,5, doutorado 5 e treinamento 0,2 por conjunto de 120 horas, até três ([Lei nº 11.416/2006, art. 15, I a III e V, com a redação da Lei nº 15.292/2025](https://www2.camara.leg.br/legin/fed/lei/2006/lei-11416-15-dezembro-2006-548306-normaatualizada-pl.html)).
3. Ainda sem opção no simulador: segunda graduação (inciso VII, 1 VR) e certificação profissional (inciso VIII, 0,5 VR cada, até duas). Com a especialização, somam no máximo 2 VR (§ 1º-C); mestrado e doutorado absorvem os títulos menores (§ 1º-B).
