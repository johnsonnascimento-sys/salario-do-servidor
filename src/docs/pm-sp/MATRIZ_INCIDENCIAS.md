<!-- ARQUIVO GERADO AUTOMATICAMENTE por scripts/generate-pm-sp-matrix.mjs. -->
<!-- NÃO EDITAR MANUALMENTE: altere src/docs/pm-sp/DICIONARIO_RUBRICAS.json e rode o gerador. -->

# Matriz Consolidada de Incidências — PMESP (Entrega 0)

**Gerado a partir de:** `src/docs/pm-sp/DICIONARIO_RUBRICAS.json` (schema `1.0.0`, commit base `e5748dd`).
**Validação:** `node scripts/generate-pm-sp-matrix.mjs --check`.

> **Governança:** Visualização de revisão gerada automaticamente. Não substitui `/admin/normas`, `*_config` nem o `AgencyCalculationEngine`.

**Legenda:** `Sim` = afirmativa · `Não` = negativa · `Cond.` = condicional (ver tabela de condições abaixo) · `NC` = não confirmado (**nunca** equivale a zero ou isenção).
**Evidência:** `[N]` norma · `[J]` jurisprudência · `[C]` cálculo derivado · `[P]` pendente.

## 1. Visão consolidada por rubrica e vigência

| ID | Rubrica | Código | Vigência | RETP | ATS | 6ª parte | 13º | 1/3 férias | IRRF | SPPREV | CBPM | Teto | Incorp. | Evid. (DOCX / Proj.) | Situação |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| `PADRAO_2025_07` | Padrão de vencimento (tabela Jul/2025–Mar/2026) | 001.001 | 2025-07-01 → 2026-03-31 | Sim | Sim | Sim | Sim | Sim | Sim | Sim | Cond. | Sim | Sim | [N] / [N][P] | Implementado |
| `PADRAO_2026_04` | Padrão de vencimento (+10%, tabela Abr/2026 em diante) | 001.001 | 2026-04-01 → aberta | Sim | Sim | Sim | Sim | Sim | Sim | Sim | Cond. | Sim | Sim | [N][P] / [N][P] | Implementado |
| `RETP` | Regime Especial de Trabalho Policial Militar (RETP) | 004.001 | 2025-07-01 → aberta | Não | Sim | Sim | Sim | Sim | Sim | Sim | Cond. | Sim | Sim | [N] / [N] | Implementado |
| `ATS_QUINQUENIO` | Adicional por Tempo de Serviço — Quinquênio | 009.001 (ind.: 009.001 (008.087 na ação judicial de vencimentos integrais)) | 2025-07-01 → aberta | Não | Não | Sim | Sim | Sim | Sim | Sim | Cond. | Sim | Sim | [N][J] / [N][J][P] | Implementado |
| `SEXTA_PARTE` | Sexta-parte dos vencimentos (aos 20 anos) | 010.001 (ind.: 010.001 (010.009 sobre a insalubridade)) | 2025-07-01 → aberta | Não | Não | Não | Sim | Sim | Sim | Sim | Cond. | Sim | Sim | [N][C] / [N][P] | Implementado |
| `INSALUBRIDADE` | Adicional de insalubridade (graus mínimo, médio e máximo) | 012.001 | 2025-07-01 → aberta | Não | Não | Cond. | Sim | Cond. | Sim | Sim | Cond. | Sim | Cond. | [N][J] / [N][P] | A conferir |
| `PRO_LABORE` | Gratificação pro labore de direção, chefia e comando | 011.036 | 2025-07-01 → aberta | Não | Sim | Sim | Sim | Sim | Sim | Cond. | Cond. | Sim | Cond. | [N][P] / [N][P] | A conferir |
| `GRAT_REPRESENTACAO_EXECUTIVO` | Gratificação de representação no Poder Executivo (UBV) | NC (ind.: 005.014 (se GRI)) | 2025-07-01 → aberta | Não | Cond. | Cond. | Sim | Cond. | Sim | Cond. | Não | Sim | Cond. | [N][J] / [N][P] | A conferir |
| `GRAT_REPRESENTACAO_MPSP` | Gratificação de representação na Assessoria Policial Militar do MPSP | NC | 2026-08-01 → aberta | Não | Cond. | Cond. | Sim | Cond. | Sim | Cond. | Não | Sim | Cond. | [C][P] / [P] | Implementado |
| `GAM_PMSP` | Gratificação por Assistência Militar (Prefeitura de São Paulo) | NC | 2026-05-01 → aberta | Não | NC | NC | NC | NC | Sim | NC | NC | NC | NC | [N][C][P] / [N][P] | A conferir |
| `COMPENSACAO_ORGANICA` | Gratificação de Compensação Orgânica (Aviação Policial — CAvPM) | 004.059 | 2025-07-01 → aberta | Não | Não | Não | Sim | Cond. | Sim | Sim | Cond. | Sim | Cond. | [N] / [N][P] | A conferir |
| `HORA_AULA_PM` | Honorários por hora-aula ministrada em cursos da PMESP | 014.040 a 014.044 | 2025-07-01 → aberta | Não | Não | Não | Sim | NC | Sim | Cond. | Cond. | Sim | Cond. | [N][J] / [N][J][P] | A conferir |
| `BANCAS_EXAMINADORAS` | Honorários por participação em bancas examinadoras | 014.048 a 014.052 | 2025-07-01 → aberta | Não | Não | Não | NC | NC | Sim | NC | NC | NC | Não | [P] / [P] | A conferir |
| `COMISSOES_EXAMINADORAS` | Honorários por atuação em comissões examinadoras | NC | 2025-07-01 → aberta | Não | Não | Não | NC | NC | Sim | NC | NC | NC | Não | [P] / [P] | A conferir |
| `BONIFICACAO_RESULTADOS` | Bonificação por Resultados (BR — exercício 2025 pago em 2026) | 004.239 (004.240 no adicional) | 2026-01-01 → 2026-12-31 | Não | Não | Não | Não | Não | Sim | Não | NC | NC | Não | [N][J] / [N][J][P] | A conferir |
| `DEJEM` | Diária Especial por Jornada Extraordinária (DEJEM) | NC (ind.: 012.090 ou 014.086) | 2026-01-01 → aberta | Não | Não | Não | Não | Não | Cond. | Não | Não | NC | Não | [N][J][P] / [N][J][P] | A conferir |
| `ATIVIDADE_DELEGADA` | Gratificação por Desempenho de Atividade Delegada (convênios municipais) | 004.193 | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Cond. | Não | NC | NC | Não | [N][J] / [N][J][P] | A conferir |
| `DIARIA_ALIMENTACAO` | Diária de alimentação PM (vigilância especial) | 012.022 | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N] / [N][P] | A conferir |
| `AUXILIO_ALIMENTACAO` | Auxílio-alimentação estadual (R$ 12,00/dia trabalhado) | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N] / [N][P] | A conferir |
| `DIARIA_VIAGEM_NACIONAL` | Diárias de viagem nacional (diligência) | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N][P] / [N][P] | A conferir |
| `SUBSTITUICAO_PM` | Diferença de vencimentos por substituição | NC | 2025-07-01 → aberta | Não | Não | Não | Sim | Não | Sim | Não | Sim | Sim | Não | [N] / [N][P] | A conferir |
| `AJUDA_CUSTO_PM` | Ajuda de custo por remoção ou serviço em estância | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Cond. | Não | Não | Não | Não | [N] / [N][P] | A conferir |
| `LICENCA_PREMIO_PECUNIA` | Licença-prêmio em dinheiro (30 dias) | 016.043 | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N] / [N][P] | A conferir |
| `JETON` | Jeton por sessão de órgão colegiado | NC (ind.: 004.030) | 2025-07-01 → aberta | Não | Não | Não | NC | NC | Sim | NC | NC | NC | Não | [N] / [N][P] | A conferir |
| `ABONO_PERMANENCIA` | Abono de permanência | NC (ind.: 015.042) | 2025-07-01 → aberta | Não | Não | Não | Cond. | Cond. | Sim | Não | NC | NC | Não | [N] / [N][P] | A conferir |
| `VIAGEM_INTERNACIONAL` | Viagem internacional a serviço | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N] / [N][P] | A conferir |
| `PROVENTOS_INATIVIDADE` | Proventos da reserva ou da reforma | NC | 2025-07-01 → aberta | Não | Não | Não | Sim | Não | Cond. | Sim | Sim | NC | Sim | [N] / [N][P] | A conferir |
| `PENSAO_MILITAR` | Quota da pensão por morte | NC | 2025-07-01 → aberta | Não | Não | Não | Sim | Não | Cond. | Sim | Sim | NC | Não | [N] / [N][P] | A conferir |
| `ADIANT_13_2026` | Adiantamento do 13º salário (1ª parte — 50% permanentes) | NC | 2026-01-01 → aberta | Não | Não | Não | Não | Não | Não | NC | NC | NC | Não | [N] / [N][P] | A conferir |
| `DECIMO_TERCEIRO_SALARIO` | 13º salário integral / quitação de dezembro | NC (ind.: 023.001) | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Sim | Sim | Cond. | NC | Não | [N] / [N][P] | A conferir |
| `TERCO_FERIAS` | Terço constitucional de férias | 016.005 | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Sim | Não | Cond. | NC | Não | [N] / [N][P] | A conferir |
| `SPPREV_ATIVA` | Contribuição previdenciária militar (SPPREV — ativa) | NC (ind.: 070.184) | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Cond. | Não | Não | Não | Não | [N][J] / [N][J][P] | A conferir |
| `CBPM_ATIVA` | Contribuição de assistência médico-hospitalar (CBPM / Cruz Azul) | 070.018 | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N][J] / [N][J][P] | Implementado |
| `SPPREV_INATIVOS_PENSIONISTAS` | Contribuição previdenciária de inativos e pensionistas | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Cond. | Não | Não | Não | Não | [N] / [N][P] | A conferir |
| `CBPM_INATIVOS_PENSIONISTAS` | Contribuição à CBPM de inativos e pensionistas | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N] / [N][P] | A conferir |
| `IRRF_MENSAL_2026` | Imposto de Renda Retido na Fonte (tabela e redutor 2026) | 070.012 | 2026-01-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N] / [N] | Implementado |
| `PENSAO_ALIMENTICIA` | Pensão alimentícia por percentual ou valor fixo | 078.006 | 2025-07-01 → aberta | Não | Não | Não | Cond. | Cond. | Cond. | Não | Não | Não | Não | [P] / [N] | Implementado |
| `ABATE_TETO_PMESP` | Abate-teto constitucional estadual (Executivo SP — desligado) | NC | 2025-07-01 → 2026-12-31 | Não | Não | Não | NC | NC | Cond. | Cond. | Cond. | Não | Não | [N][J] / [N][J][P] | A conferir |
| `RESERVA_DESIGNADA` | Diária do militar da reserva designado | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Sim | Sim | Não | Não | NC | Não | [N] / [N][P] | A conferir |
| `REDUTOR_ACUMULACAO_PENSAO` | Redutor da pensão de quem acumula benefícios | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N] / [N][P] | Implementado |
| `AUXILIO_FUNERAL` | Auxílio-funeral | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N] / [N][P] | Implementado |
| `INDENIZACAO_MORTE_INVALIDEZ` | Indenização por morte ou invalidez | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N] / [N][P] | Implementado |
| `SALARIO_FAMILIA` | Salário-família | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Não | Não | Não | Não | Não | [N] / [N][P] | Implementado |
| `RUBRICAS_AVULSAS_MILITARES` | Créditos e descontos avulsos militares (military.manualRubrics) | NC | 2025-07-01 → aberta | Não | Não | Não | Não | Não | Cond. | Cond. | Cond. | NC | NC | [P] / [C][P] | A conferir |

## 2. Incidências condicionais (dado decisório obrigatório)

| Rubrica | Campo | Dado decisório | Tratamento na ausência do dado |
| --- | --- | --- | --- |
| `PADRAO_2025_07` | CBPM | Situação de contribuinte da assistência médica (CBPM ativa ou afastada). | Preservar entrada e exibir aviso de premissa assistencial. |
| `PADRAO_2026_04` | CBPM | Situação de contribuinte da assistência médica (CBPM ativa ou afastada). | Preservar entrada e exibir aviso de premissa assistencial. |
| `RETP` | CBPM | Situação de contribuinte da assistência médica (CBPM ativa ou afastada). | Preservar entrada e exibir aviso de premissa assistencial. |
| `ATS_QUINQUENIO` | CBPM | Situação de contribuinte da assistência médica (CBPM ativa ou afastada). | Preservar entrada e exibir aviso de premissa assistencial. |
| `SEXTA_PARTE` | CBPM | Situação de contribuinte da assistência médica (CBPM ativa ou afastada). | Preservar entrada e exibir aviso de premissa assistencial. |
| `INSALUBRIDADE` | 6ª parte | Regra homologada em demonstrativo anonimizado ou título judicial individual. | Sinalizar regra adotada e manter divergência de R$ 82,34 documentada. |
| `INSALUBRIDADE` | 1/3 férias | Direito à percepção da insalubridade na data de início das férias. | Não incluir automaticamente sem confirmação da concessão. |
| `INSALUBRIDADE` | CBPM | Situação de contribuinte da assistência médica (CBPM ativa ou afastada). | Preservar entrada e exibir aviso de premissa assistencial. |
| `PRO_LABORE` | SPPREV | Regime contributivo, opção expressa e direito adquirido/incorporabilidade. | Exibir premissa adotada (sensibilidade do Coronel § 7.2.1: dif. líquida R$ 89,63). |
| `PRO_LABORE` | CBPM | Situação de contribuinte da assistência médica (CBPM ativa ou afastada). | Preservar entrada e exibir aviso de premissa assistencial. |
| `GRAT_REPRESENTACAO_EXECUTIVO` | ATS | Existência de décimos incorporados (GRI) com direito adquirido pré-EC 49/2020. | Tratar como não incorporada até comprovação do título. |
| `GRAT_REPRESENTACAO_EXECUTIVO` | 6ª parte | Existência de décimos incorporados (GRI) com direito adquirido pré-EC 49/2020. | Tratar como não incorporada até comprovação do título. |
| `GRAT_REPRESENTACAO_EXECUTIVO` | 1/3 férias | Manutenção da designação no início das férias ou incorporação. | Exigir confirmação da situação funcional. |
| `GRAT_REPRESENTACAO_EXECUTIVO` | SPPREV | Regime contributivo, opção e título de incorporação. | Manter resultado pendente até confirmação. |
| `GRAT_REPRESENTACAO_MPSP` | ATS | Existência de décimos incorporados. | Não incluir automaticamente. |
| `GRAT_REPRESENTACAO_MPSP` | 6ª parte | Existência de décimos incorporados. | Não incluir automaticamente. |
| `GRAT_REPRESENTACAO_MPSP` | 1/3 férias | Manutenção da designação no início das férias. | Confirmar situação individual. |
| `GRAT_REPRESENTACAO_MPSP` | SPPREV | Regime contributivo e opção expressa. | Não presumir incidência automática. |
| `COMPENSACAO_ORGANICA` | 1/3 férias | Manutenção da compensação orgânica na data de início das férias. | Confirmar status do ciclo anual na competência. |
| `COMPENSACAO_ORGANICA` | CBPM | Situação de contribuinte da assistência médica (CBPM ativa ou afastada). | Preservar entrada e exibir aviso de premissa assistencial. |
| `HORA_AULA_PM` | SPPREV | Regime, competência (pré/pós EC 103/2019) e eventual título individual. | Exibir alerta de controvérsia pós-2019. |
| `HORA_AULA_PM` | CBPM | Situação de contribuinte da CBPM. | Confirmar adesão assistencial. |
| `DEJEM` | IRRF | Orientação ordinária (PUIL 022) ou decisão judicial individual afastando o IR. | Exibir aviso sobre a controvérsia (PUIL 022 / ADI 7436 / TJSP 09/09/2026). |
| `ATIVIDADE_DELEGADA` | IRRF | Fonte pagadora e existência de retenção municipal comprovada. | Preservar valor informado e exibir aviso de conferência do convênio. |
| `AJUDA_CUSTO_PM` | IRRF | Motivo da ajuda de custo. | Sem motivo, não há cálculo. |
| `ABONO_PERMANENCIA` | 13º | Alcance da decisão ou do ato e escolha em Personalizar cálculo. | Integra a base, com aviso, e o líquido fica não definitivo. |
| `ABONO_PERMANENCIA` | 1/3 férias | Alcance da decisão ou do ato e escolha em Personalizar cálculo. | Integra a base, com aviso, e o líquido fica não definitivo. |
| `PROVENTOS_INATIVIDADE` | IRRF | Idade de 65 anos ou isenção reconhecida por doença grave. | Sem marcação, é toda tributável. |
| `PENSAO_MILITAR` | IRRF | Idade de 65 anos ou isenção reconhecida por doença grave. | Sem marcação, é toda tributável. |
| `DECIMO_TERCEIRO_SALARIO` | CBPM | Contribuinte da CBPM e opção em Personalizar cálculo. | Segue a opção de assistência médica da folha. |
| `TERCO_FERIAS` | CBPM | Opção de incluir a CBPM em Personalizar cálculo. | Não desconta e avisa. |
| `SPPREV_ATIVA` | IRRF | Comparação entre deduções legais (SPPREV + dependentes) e desconto simplificado mensal (R$ 607,20 em 2026). | Comparação entre deduções legais e desconto simplificado implementada na camada militar na Entrega 1 (sem alterar calculateCareerIncomeTax). |
| `SPPREV_INATIVOS_PENSIONISTAS` | IRRF | Comparação entre deduções legais (SPPREV + dependentes) e desconto simplificado mensal (R$ 607,20 em 2026). | Comparação entre deduções legais e desconto simplificado implementada na camada militar na Entrega 1 (sem alterar calculateCareerIncomeTax). |
| `PENSAO_ALIMENTICIA` | 13º | Modalidade e parcelas marcadas. | A folha avisa. |
| `PENSAO_ALIMENTICIA` | 1/3 férias | Modalidade e parcelas marcadas. | A folha avisa. |
| `PENSAO_ALIMENTICIA` | IRRF | Resposta sobre decisão judicial, acordo homologado ou escritura pública. | Não reduz o IRRF e marca o líquido como não definitivo. |
| `ABATE_TETO_PMESP` | IRRF | Homogeneidade das incidências das parcelas atingidas e critério de distribuição. | Exibir excesso e manter apuração definitiva pendente. |
| `ABATE_TETO_PMESP` | SPPREV | Homogeneidade das incidências e critério de distribuição. | Exibir excesso e manter apuração definitiva pendente. |
| `ABATE_TETO_PMESP` | CBPM | Homogeneidade das incidências (ex.: representação é fora da CBPM). | Exibir excesso e manter apuração definitiva pendente. |
| `RUBRICAS_AVULSAS_MILITARES` | IRRF | Flag incideIR do lançamento. | Exigir escolha explícita ao criar o crédito. |
| `RUBRICAS_AVULSAS_MILITARES` | SPPREV | Flag incidePrevidencia do lançamento. | Exigir escolha explícita ao criar o crédito. |
| `RUBRICAS_AVULSAS_MILITARES` | CBPM | Flag incideAssistenciaMedica do lançamento. | Exigir escolha explícita ao criar o crédito. |

## 3. Lacunas não confirmadas (`NC` — proibida conversão em zero ou isenção)

| Rubrica | Campo | Evidência faltante |
| --- | --- | --- |
| `GAM_PMSP` | ATS | Confirmar fundamento e código municipal (Pendência P-03). |
| `GAM_PMSP` | 6ª parte | Confirmar fundamento e código municipal (Pendência P-03). |
| `GAM_PMSP` | 13º | Confirmar incidência e fonte pagadora do 13º (Pendência P-03). |
| `GAM_PMSP` | 1/3 férias | Confirmar incidência no terço de férias (Pendência P-03). |
| `GAM_PMSP` | SPPREV | Confirmar incidência previdenciária estadual/municipal (Pendência P-03). |
| `GAM_PMSP` | CBPM | Confirmar natureza jurídica e código municipal (Pendência P-03). |
| `GAM_PMSP` | Teto | Confirmar submissão ao teto e fonte pagadora (Pendência P-03). |
| `GAM_PMSP` | Incorporação | Confirmar legislação municipal aplicável à incorporação (Pendência P-03). |
| `HORA_AULA_PM` | 1/3 férias | Confirmar norma específica aplicável ao terço de férias para docência. |
| `BANCAS_EXAMINADORAS` | 13º | Confirmar enquadramento específico para bancas (Pendência P-04). |
| `BANCAS_EXAMINADORAS` | 1/3 férias | Confirmar norma específica para bancas (Pendência P-04). |
| `BANCAS_EXAMINADORAS` | SPPREV | Confirmar incidência previdenciária de bancas (Pendência P-04). |
| `BANCAS_EXAMINADORAS` | CBPM | Confirmar incidência assistencial de bancas (Pendência P-04). |
| `BANCAS_EXAMINADORAS` | Teto | Confirmar enquadramento no abate-teto de bancas (Pendência P-04). |
| `COMISSOES_EXAMINADORAS` | 13º | Confirmar enquadramento específico para comissões (Pendência P-04). |
| `COMISSOES_EXAMINADORAS` | 1/3 férias | Confirmar norma específica para comissões (Pendência P-04). |
| `COMISSOES_EXAMINADORAS` | SPPREV | Confirmar incidência previdenciária de comissões (Pendência P-04). |
| `COMISSOES_EXAMINADORAS` | CBPM | Confirmar incidência assistencial de comissões (Pendência P-04). |
| `COMISSOES_EXAMINADORAS` | Teto | Confirmar enquadramento no abate-teto de comissões (Pendência P-04). |
| `BONIFICACAO_RESULTADOS` | CBPM | Confirmar enquadramento frente ao art. 31, § 3º da Lei nº 452/1974. |
| `BONIFICACAO_RESULTADOS` | Teto | Confirmar natureza remuneratória/exceção constitucional. |
| `DEJEM` | Teto | Confirmar natureza para fins de abate-teto estadual. |
| `ATIVIDADE_DELEGADA` | CBPM | Confirmar regra assistencial no convênio municipal. |
| `ATIVIDADE_DELEGADA` | Teto | Confirmar submissão ao teto conforme fonte pagadora. |
| `JETON` | 13º | Norma específica ou holerite de quem recebe a verba. |
| `JETON` | 1/3 férias | Norma específica ou holerite de quem recebe a verba. |
| `JETON` | SPPREV | Norma específica ou holerite de quem recebe a verba. |
| `JETON` | CBPM | Norma específica ou holerite de quem recebe a verba. |
| `JETON` | Teto | Norma específica ou holerite de quem recebe a verba. |
| `ABONO_PERMANENCIA` | CBPM | Norma específica ou holerite de quem recebe a verba. |
| `ABONO_PERMANENCIA` | Teto | Norma específica ou holerite de quem recebe a verba. |
| `PROVENTOS_INATIVIDADE` | Teto | Norma ou holerite de inativo ou pensionista acima do teto. |
| `PENSAO_MILITAR` | Teto | Norma ou holerite de inativo ou pensionista acima do teto. |
| `ADIANT_13_2026` | SPPREV | Demonstrativo de 1ª parte paga em 2026, com ou sem retenção. |
| `ADIANT_13_2026` | CBPM | Confirmar alíquota, base e momento da retenção (1ª parte vs dezembro). |
| `ADIANT_13_2026` | Teto | Confirmar regra de teto aplicada ao 13º. |
| `DECIMO_TERCEIRO_SALARIO` | Teto | Confirmar regra de teto aplicada ao 13º. |
| `TERCO_FERIAS` | Teto | Confirmar regra de teto aplicada ao terço. |
| `ABATE_TETO_PMESP` | 13º | Confirmar regra de teto aplicada ao 13º (Entrega 5). |
| `ABATE_TETO_PMESP` | 1/3 férias | Confirmar regra de teto aplicada ao terço (Entrega 5). |
| `RESERVA_DESIGNADA` | Teto | Norma ou holerite de militar designado. |
| `RUBRICAS_AVULSAS_MILITARES` | Teto | Examinar natureza jurídica antes de concluir abate-teto com avulsas positivas. |
| `RUBRICAS_AVULSAS_MILITARES` | Incorporação | Ato específico da rubrica avulsa. |
