# Remuneração de servidor civil estadual

Regras comuns em [PROJECT_RULES.md](../../../PROJECT_RULES.md). Fontes, decisões e fases no [plano do TJSP](../PLANO_TJSP_2026-12-26.md). Incidências na [matriz](../tjsp/MATRIZ_INCIDENCIAS.md) e pontos em aberto nas [pendências](../tjsp/PENDENCIAS_HOMOLOGACAO.md).

## Ativação

A folha é usada quando a configuração efetiva tem `state_civil_payroll_rules` (camada `power_config`). Nenhuma regra depende do `org_slug`. As regras federais (GAJ, FC/CJ, PSS, Funpresp) e as militares (RETP, CBPM) não entram.

O TJSP, primeiro órgão desta folha, está em `coming_soon`: o simulador não abre.

## O que o motor calcula hoje

| Situação | Estado |
| --- | --- |
| Servidor efetivo, lotação geral ou gabinete | Parcelas da tabela |
| Só cargo em comissão, níveis 1 e 2 | Parcelas da tabela |
| Efetivo em cargo em comissão | Recusado até a fase 6 |
| Previdência, IAMSPE e IRRF | Ainda não entram. O líquido devolvido é o bruto, e a memória diz `definitive: false` |

AQ, rubricas manuais, 13º, férias e outros descontos são **recusados com erro**, nunca ignorados.

## Entradas

`stateCivil` nos parâmetros do motor: situação, cargo (`id` de `state_civil_positions`), lotação e grau (A a R) ou nível (1 ou 2). A competência vai de `first_competence` em diante. A tabela de padrões sai da competência, e não de um período enviado por quem chama.

## Composição

| Rubrica | Conta | Natureza |
| --- | --- | --- |
| Padrão | `salary_bases`, por referência e grau ou nível | Permanente |
| Gratificação Judiciária | Percentual da lotação geral sobre o padrão 1-A | Permanente |
| Outras parcelas da tabela | Percentual sobre o 1-A, ou valor em reais na área da saúde | Permanente (T-08) |
| RETEJ | Percentual do padrão, só para o cargo que o tem | Permanente |
| Diferença de gabinete | GJ e parcela fixa do gabinete menos as da lotação geral | Não incorporada (T-08) |

- Nome, códigos, natureza e incidências de cada parcela vêm de `rubrics`. Parcela sem cadastro gera erro.
- Cada rubrica fecha em centavos uma vez, pelo modo de `cents_rounding`: a GJ e a parcela fixa são truncadas; as demais, arredondadas.
- `official_total_a` não entra na conta. É conferência de teste.
- Na área da saúde, a parcela fixa tem o mesmo valor da insalubridade média. Não some insalubridade a esses cargos sem confirmação.

## Vigência

Cada bloco exige uma única versão, com fonte, que cubra o mês inteiro. Mês sem versão, com versão parcial ou com duas versões gera erro. Falta de regra nunca vira zero.

## Pendências

- O padrão adotado e o aviso ficam na configuração (`pending` na parcela e `pending_id` na regra). Resolver uma pendência é mudar a configuração.
- A memória traz um aviso por código, com as parcelas envolvidas e se a confirmação pode mudar o líquido (`affectsNet`).
- Pendência de uma base só aparece quando essa base é usada. A dúvida sobre a RETEJ no AQ, por exemplo, não aparece em quem não tem AQ.

## Módulos

| Arquivo em `engine/modules/` | Papel |
| --- | --- |
| `stateCivilPayroll.ts` | Valida as entradas e monta o resultado |
| `stateCivilFixedRemuneration.ts` | Parcelas da tabela |
| `stateCivilPendencies.ts` | Avisos |
| `stateRounding.ts`, `stateRuleVersions.ts` | Comuns à folha militar |

## Testes

`npm run test:tjsp`. O teste `tests/tjspFolhaBasica.test.ts` recompõe pelo motor os 702 totais do Anexo 03a e os 50 do Anexo 03b, parcela por parcela.
