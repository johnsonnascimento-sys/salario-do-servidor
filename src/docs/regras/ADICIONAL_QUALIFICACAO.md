# Adicional de qualificação

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e os módulos relacionados quando a mudança os afetar.

## AQ de treinamento em percentual

1. No Judiciário, até 12/2025, cada conjunto de ações de treinamento de pelo menos 120 horas vale 1% do vencimento básico, até 3% ([Lei nº 11.416/2006, art. 15, V e § 2º, redação original](https://www2.camara.leg.br/legin/fed/lei/2006/lei-11416-15-dezembro-2006-548306-publicacaooriginal-63468-pl.html)).
2. Cada conjunto fecha em centavos antes da soma. É o que a folha paga: holerite da JMU de 10/2025, com três conjuntos sobre R$ 5.663,47, traz R$ 169,89 (3 × R$ 56,63), e não R$ 169,90. CJF e PJU seguem a mesma lei, ainda sem holerite que confirme.
3. A fração por conjunto vem de `power_config.aq_rules.treinamento_coef`. Sem ela, o percentual é aplicado de uma vez: é o caso do MPU, até haver holerite que mostre como a folha arredonda.
4. `calculateTrainingAq` é a única fonte dessa conta para a folha mensal e para as bases que incluem o AQ.
5. Desde 2026, o AQ do Judiciário é um múltiplo do valor de referência, sem esta regra. As opções e os múltiplos vêm de `power_config.aq_rules.vr_multiples` (Lei nº 15.292/2025). Sem o cadastro, o card avisa e não oferece opções.

**Graduação (5%):** só para Técnico. O cadastro limita a opção com `careers: ["tecnico"]`; opção sem essa lista vale para todos os cargos. O motor zera a parcela quando o cargo não pode receber, inclusive em simulação salva que seja recalculada.

- **Judiciário, até 12/2025:** [Lei nº 13.317/2016](https://www2.camara.leg.br/legin/fed/lei/2016/lei-13317-20-julho-2016-783390-publicacaooriginal-150815-pl.html), que incluiu o inciso VI no art. 15 da Lei nº 11.416/2006. Desde 22/12/2023, a parcela é paga como VPNI de mesmo percentual, absorvida pelo AQ de pós-graduação ([Lei nº 14.687/2023](https://www2.camara.leg.br/legin/fed/lei/2023/lei-14687-20-setembro-2023-794727-promulgacaodevetos-170575-pl.html)). O simulador mostra o valor como AQ.
- **MPU:** art. 6º da Portaria PGR/MPU nº 52/2024.

**Múltiplos do VR (Judiciário, desde 2026):** [Lei nº 15.292/2025](https://www2.camara.leg.br/legin/fed/lei/2025/lei-15292-19-dezembro-2025-798504-publicacaooriginal-177463-pl.html), que alterou o art. 15 da Lei nº 11.416/2006.

- **VR:** 6,5% do valor integral da CJ-1 (Anexo X), em `payroll_rules.vr_rate_on_cj1` do poder. Nenhum órgão do Judiciário tem taxa própria: a lei é uma só.
- **Títulos:** doutorado 5 VR e mestrado 3,5 VR, sem somar entre si nem com os menores. Especialização 1 VR (até duas), graduação 1 VR (uma) e certificação profissional 0,5 VR (até duas), com soma máxima de 2 VR. O card oferece a soma pronta.
- **Graduação:** vale a segunda. Para o Técnico nomeado com exigência de nível médio, vale também a primeira, que substitui a VPNI de 5% (§§ 5º e 6º).
- **Capacitação:** 0,2 VR a cada 120 horas, até três conjuntos. Soma com qualquer título.

**Opções em percentual:** no Judiciário, vêm de `power_config.aq_rules.percent_options`. No MPU, de `org_capabilities.aq`. Sem elas, a tela avisa que as opções não estão cadastradas. Sem a base do VR, o motor avisa que o adicional está pendente.
