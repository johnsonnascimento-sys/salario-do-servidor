# Plano: Polícia Militar do Estado de São Paulo (PM-SP)

Data: 24/12/2026. Estado: planejamento, sem código alterado. Regras comuns em [PROJECT_RULES.md](../../PROJECT_RULES.md).

## 1. Fontes

Os valores vêm de texto oficial. O [simuladorcontracheque.com.br/pm-sp](https://simuladorcontracheque.com.br/pm-sp) serve de conferência: ele cobre só praças e usa a folha pública do Estado onde a lei silencia.

| Norma | Conteúdo | Lida no texto oficial nesta etapa |
| --- | --- | --- |
| [Lei 18.441/2026](https://www.al.sp.gov.br/repositorio/legislacao/lei/2026/lei-18441-02.04.2026.html) | Padrões de oficiais e praças desde 01/04/2026 | Sim |
| [Lei 18.442/2026](https://www.al.sp.gov.br/repositorio/legislacao/lei/2026/lei-18442-02.04.2026.html) | Carreira e promoções | Sim |
| [LC 731/1993](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/lei.complementar-731-26.10.1993.html) | RETP, quinquênio, sexta-parte, pro labore | Art. 3º |
| [Constituição do Estado](https://www.al.sp.gov.br/repositorio/legislacao/constituicao/1989/compilacao-constituicao-0-05.10.1989.html) | Arts. 115 (XII, XVI), 129 e 138 | Sim |
| [Lei 18.152/2025](https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/compilacao-lei-18152-02.06.2025.html) e [18.385/2025](https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/lei-18385-23.12.2025.html) | Subsídio do Governador (teto) | Sim |
| [LC 432/1985](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1985/compilacao-lei.complementar-432-18.12.1985.html) | Insalubridade | Sim |
| Lei 13.954/2019, LC 1.013/2007, Lei 452/1974 | Previdência militar e CBPM | Não, via simulador |
| LC 644/1989, Decreto 70.310/2025 | 13º salário | Não, via simulador |
| LC 1.227/2013, Decreto 64.744/2020, comunicados DICAR | DEJEM, diária de alimentação, UFESP | Não, via simulador |

## 2. Enquadramento global, poder e órgão

| Camada | Conteúdo |
| --- | --- |
| `global_config` (já existe) | IRRF, redutor mensal, dependente, teto federal. As tabelas de PSS e RGPS herdadas não se aplicam ao militar. |
| `power_config`, poder novo `MILITAR_SP` | Subteto, padrões, RETP, quinquênio, sexta-parte, previdência militar, CBPM, insalubridade, UFESP, DEJEM, diária de alimentação, regras de 13º, férias e abate-teto. |
| `org_config`, órgão `pm-sp` | Só `org_capabilities`. |

Ficha em `supabase/catalogs/estadual/pm-sp.json`, com `sphere` e `branch` iguais a `estadual`, `status` `coming_soon` até a homologação. As tabelas ficam no poder porque a ficha do órgão proíbe `salary_tables` e `benefits`. Se a Polícia Civil ou o TJ-SP entrarem, as regras estaduais repetidas (teto, UFESP) pedirão revisão, já que a hierarquia tem só três níveis.

## 3. Teto estadual

- Art. 115, XII, da Constituição do Estado: no Executivo, o limite é o subsídio do Governador. A EC 46/2018, que fixava teto único pelo subsídio de desembargador, consta na ficha oficial como declarada inconstitucional pelo TJ-SP (ADI 2116917-44.2018.8.26.0000), com efeitos desde a origem.
- Valor: **R$ 36.301,53** desde 01/07/2025, prorrogado para 2026 pela Lei 18.385/2025. Não há lei lida para 2027.
- Cadastro: `constitutional_ceiling_subcap` com `sphere: "estadual"`, `power_scope: "executivo"` e versão com `amount`, `label` e `source`. O motor já resolve esse gancho.
- Abate-teto: exige `abate_teto_rules` e `abate_teto_activation` próprios, desativados até a homologação. Hoje o piloto vale só para JMU e CJF.
- Alcance prático: o maior padrão é o do Comandante-Geral (R$ 11.524,04, ou R$ 23.048,08 com RETP). O teto só é atingido com muito acréscimo pessoal.

## 4. Tabelas de padrão desde 01/04/2026

Anexo III da Lei 18.441/2026. O RETP é 100% do padrão.

| Posto ou graduação | Padrão (R$) |
| --- | ---: |
| Comandante-Geral (em comissão) | 11.524,04 |
| Coronel | 9.495,92 |
| Tenente-Coronel | 8.892,20 |
| Major | 8.370,88 |
| Capitão | 7.911,55 |
| 1º Tenente | 7.332,73 |
| 2º Tenente | 4.975,71 |
| Aspirante a Oficial | 4.766,58 |
| Subtenente | 4.050,13 |
| 1º Sargento | 3.507,49 |
| 2º Sargento | 3.158,78 |
| 3º Sargento | 2.772,19 |
| Cabo | 2.686,30 |
| Soldado (na lei, Soldado 1ª classe) | 2.486,11 |
| Aluno-Soldado (na lei, Soldado 2ª classe) | 2.348,42 |
| Cadete CFO 4º / 3º / 2º / 1º ano | 2.757,47 / 2.662,21 / 2.452,34 / 2.337,49 |

Vigência anterior (LC 1.425/2025, desde 01/07/2025), só praças, segundo o simulador: Aluno-Soldado 2.134,93, Soldado 2.260,10, Cabo 2.442,09, 3º Sgt 2.520,17, 2º Sgt 2.871,62, 1º Sgt 3.188,63, Subtenente 3.681,94. Falta ler a LC no texto oficial, inclusive os oficiais.

## 5. Rubricas e incidências

| Rubrica | Regra | Previdência | IRRF |
| --- | --- | --- | --- |
| Padrão e RETP | Tabela; RETP = 100% | Sim | Sim |
| Insalubridade | R$ 785,67 fixos (grau máximo) | Sim | Sim |
| Quinquênio | 5% por quinquênio sobre padrão + RETP + pro labore (LC 731, art. 3º, II) | Sim | Sim |
| Sexta-parte | 1/6, aos 20 anos, sobre padrão + quinquênio + RETP + pro labore (art. 3º, III) | Sim | Sim |
| Pro labore | Percentual do padrão por função (art. 6º) | A conferir | Sim |
| Previdência militar | 10,5% sobre a remuneração, sem teto | — | Deduz |
| CBPM | 2% da remuneração | — | Não deduz |
| 13º | 1ª parte: metade, sem insalubridade, só previdência. 2ª: dezembro, IR em separado | Sim | Exclusivo |
| 1/3 de férias | Sobre a remuneração com insalubridade | Não, nem CBPM | Em separado |
| DEJEM | 8 UFESPs por turno de 8 h, até 10 por mês | Não | Não (em disputa) |
| Atividade Delegada | Valor informado pelo usuário | Não (não verificado) | Não (não verificado) |
| Diária de alimentação | 1, 2 ou 3 UFESPs por turno, até 30, 15 ou 10 | Não | Não |

UFESP: R$ 38,42 em 2026 (fonte secundária) e R$ 40,07 em 2027. O IRRF do PM não usa o desconto simplificado, segundo a folha pública.

Caso de conferência (Aluno-Soldado, 12/2026, sem dependentes, com CBPM), reproduzido no simulador e recalculado: rendimentos 5.482,51; previdência 575,66; CBPM 109,65; IRRF 192,00; líquido **4.605,20**.

## 6. Decisões a confirmar

| Tema | Conflito | Proposta |
| --- | --- | --- |
| Alíquota | A LC 1.013/2007 fala em 11%. A folha desconta os 10,5% da Lei 13.954/2019, mas o STF (Tema 1177) decidiu que a União não fixa alíquota de militar estadual, com modulação até 01/01/2023. | 10,5%, marcada como "A conferir" no catálogo de normas, até validar com holerite real. |
| Insalubridade no quinquênio | A lei não a inclui e o TJ-SP (IRDR 0026477-31.2021.8.26.0000) a excluiu. Cerca de 40% das praças a recebem na base. | Excluir por padrão, com opção para quem a recebe no holerite. |
| Insalubridade na sexta-parte | A lei não a cita; a folha pública a inclui. | Seguir a folha, com aviso. |
| Valor da insalubridade | R$ 785,67 não aparece no texto da LC 432; resulta de reajustes anteriores a 11/2021. | Usar, com fonte "folha pública" até achar o ato. |
| CBPM | Obrigatória em lei; perto de metade das praças não tem o desconto. | Marcada por padrão, com opção de desmarcar. |
| Escopo | O simulador de referência omite oficiais e cadetes. | Incluir todos, ativos. Inativos, pensionistas e Bombeiros com regras próprias ficam para depois. |
| Início da cobertura | — | 01/2026, com as vigências de 07/2025 e 04/2026. |

## 7. Implementação

O motor já atende padrão + RETP com `remuneration_model` `activity_gratification`, `baseLabel` "Padrão", `gratificationLabel` "RETP" e `activityGratificationRate` 1. Também atende o subteto e a aba Estadual.

Falta criar, sempre por configuração e sem condicional por `org_slug`:

1. **Previdência militar:** regra declarativa de alíquota única sem teto, que substitui PSS, RGPS e Funpresp.
2. **Tempo de serviço:** quinquênio com base configurável (o ATS atual só usa o vencimento básico) e sexta-parte. Módulo novo.
3. **Insalubridade de valor fixo:** a atual é percentual federal.
4. **CBPM**, **DEJEM** e **diária de alimentação**, com referência de UFESP versionada.
5. **13º e férias:** composição e incidências por configuração.
6. **IRRF:** indicador para não aplicar o desconto simplificado.
7. **UI:** novas seções em `org_capabilities` e em `scripts/catalog/catalogSchema.mjs`; ocultar AQ, FC/CJ, GAE/GAS, Funpresp e benefícios federais.

Cada módulo novo precisa de registro em `src/docs/modulos`, página de regra indexada no `PROJECT_RULES.md` e arquivos de até 450 linhas.

## 8. Etapas

| Etapa | Entrega | Aceite |
| --- | --- | --- |
| 0. Fontes | Ler as normas pendentes da seção 1; cadastrar em **Normas e vigências**; obter ao menos um holerite real anonimizado | Decisões da seção 6 fechadas |
| 1. Catálogo e configuração | Ficha, migration do poder `MILITAR_SP`, padrões e subteto | `catalog:validate`, `test:org-catalog` |
| 2. Remuneração básica | Padrão, RETP, insalubridade, previdência, CBPM, IRRF | Caso de 4.605,20 e um por graduação |
| 3. Tempo de serviço | Quinquênio, sexta-parte, pro labore | Testes de base e de 20 anos |
| 4. 13º e férias | Parcelas e incidências | Testes das duas parcelas e do terço |
| 5. Extras | DEJEM, Atividade Delegada, diária | Limites mensais e não incidência |
| 6. Abate-teto | Matriz de rubricas, ativação desligada | `test:abate-teto` sem mudança em JMU e CJF |
| 7. Publicação | `beta`, depois `active` | `typecheck`, `build`, `validate:calculator-modules` e conferência com holerite |

Cada etapa em um PR. Aplicar migrations em produção depende de aprovação.
