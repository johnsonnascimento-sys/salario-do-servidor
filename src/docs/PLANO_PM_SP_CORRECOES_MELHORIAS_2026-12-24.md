# Plano de Correções e Melhorias — Calculadora da PMESP

Data: 24/12/2026 (revisado em 24/12/2026 contra o documento de referência).  
Estado: **Planejado — aguardando aprovação para iniciar a Fase 1.**  
Fonte de referência: [Mapa Completo das Rubricas Remuneratórias e Indenizatórias da PMESP](https://docs.google.com/document/d/1swx3l2IVnTmlHTngGGyOzfypTQ5VC1nIBTgEKDjv-b4/edit?tab=t.0).  
Regras comuns em [PROJECT_RULES.md](../../PROJECT_RULES.md). Plano inicial em [PLANO_PM_SP_2026-12-24.md](./PLANO_PM_SP_2026-12-24.md). Regras do módulo em [REMUNERACAO_MILITAR.md](./regras/REMUNERACAO_MILITAR.md).

## Objetivo e Contexto

Este plano consolida o cruzamento rigoroso entre o documento de referência da PMESP (incluindo seus 4 gráficos embutidos e a Matriz Mestre da Seção 7.1) e a implementação atual do simulador militar estadual (`pm-sp` / `MILITAR_SP`), incorporando todas as decisões acordadas na entrevista técnica (`/grill-me`).

O trabalho está estruturado em **3 fases incrementais** (cada uma apta a entrega e PR próprios), preservando rigorosamente:

- Arquitetura **100% data-driven** (`global_config` < `power_config` < `org_config`), sem qualquer condicional por `org_slug` e sem alterar o comportamento das folhas federais (JMU, CJF, PJU, MPU).
- **Compatibilidade integral** com holerites já salvos (chaves de `salary_bases` e campos legados preservados).
- **Guardrail de manutenibilidade** (`PROJECT_RULES.md`, § 6.7): nenhum arquivo `.ts`/`.tsx` em `src/` acima de 450 linhas, com registro atualizado em `src/docs/modulos/remuneracao_militar.json`.
- Status `pm-sp` mantido em **`beta`** com aviso atualizado até conferência final com holerite real.

---

## 1. Decisões Consolidadas (`/grill-me`)

| Tema | Decisão aprovada | Impacto técnico |
| --- | --- | --- |
| **Escopo** | Correções de cálculo + pacote prioritário para militares da ativa (7 novas rubricas) | Ficam fora deste ciclo: inativos/pensionistas (Tema 1177/STF), Reserva Designada, Substituição ≥Cap, Ajuda de Custo, Licença-Prêmio em pecúnia, Abono de Permanência e JETON |
| **Sexta-parte e Insalubridade** | Excluir insalubridade da sexta-parte por padrão (**Tema 47/IRDR TJSP**, trânsito em julgado 18/05/2026); manter checkbox opcional para quinquênio e/ou sexta-parte; oferecer os **3 graus** (Máximo R$ 785,67 padrão, Médio R$ 392,81, Mínimo R$ 196,38) | `sixth_includes_hazard: false` + `sixth_hazard_selectable: true`, `hazard_pay.versions[].degrees`, `militaryHazardDegree`, `militaryServiceSixthOnHazard` |
| **IRRF — Desconto Simplificado** | Aplicar automaticamente `global_config.ir_deduction[year].payroll.simplifiedDeduction` (R$ 607,20) quando maior que `SPPREV + dependentes`, na folha mensal, 13º e 1/3 de férias | Flag declarativa `income_tax.apply_simplified_deduction: true` em `military_payroll_rules` (sem alterar JMU/CJF) |
| **IRRF — DEJEM e Atividade Delegada** | **DEJEM:** incide IRRF na base mensal por padrão (desmarcável). **Atividade Delegada:** calcula IRRF **em separado** por fonte pagadora municipal (com aviso de ajuste na DAA e opção de somar na base mensal ou sem retenção) | `dutyTaxableIr` (padrão `true`) e `delegatedTaxMode` (`'separate' \| 'monthly' \| 'exempt'`, padrão `'separate'`) |
| ***Pro Labore*** | Manter liberado para todos os Oficiais como hoje, reforçando aviso informativo na ajuda sobre o alcance legal do art. 6º da LC nº 731/1993 | Melhoria textual na ajuda de `src/components/Calculator/MilitaryBasicSection.tsx` |
| **Abate-Teto Constitucional** | Atualizar `abate_teto_rules` com todas as novas rubricas e **ativar** `abate_teto_activation` (`enabled: true`) na `pm-sp`, imputando o excesso primeiro às parcelas sem SPPREV para preservar a base previdenciária (Tema 639/STF) | Evolução em `src/services/agency/engine/modules/militaryCeiling.ts` e `src/services/agency/engine/modules/militaryPayroll.ts` + migration |
| **13º Salário e 1/3 de Férias** | Incluir Compensação Orgânica e Representação na base; aplicar **CBPM (2%)** na 2ª parte do 13º (flag configurável quando CBPM ativa); permitir escolher dias de férias (**30 padrão, 20, 15 ou 10 dias**) | `medical_assistance_on_settlement: true`, `vacationDays` em `MilitaryInputs` |
| **Organização na UI e Cadetes** | Distribuir novas rubricas nas 11 etapas existentes; exibir **Cadete 1º–4º CFO** via rótulo em `career_catalog.padrao_labels`, preservando chaves internas compatíveis com holerites salvos | `padrao_labels` em `MILITAR_SP.career_catalog` + extração de subcomponentes (< 450 linhas) |
| **Entrega e Status** | 3 fases incrementais (3 PRs/migrations) + atualização de `/admin/normas`; manter `pm-sp` em `beta` com aviso atualizado até conferência com holerite real | Rastreabilidade em `normative_acts` e `CHANGELOG.md` |

---

## 2. Arquitetura do Fluxo de Cálculo Alvo

```mermaid
flowchart TD
    A["Núcleo Permanente<br/>Padrão + RETP (100%) + Pro Labore"] --> B["Cascata Temporal<br/>Quinquênios (5% x n) -> Sexta-Parte (1/6 se n >= 4)"]
    H["Insalubridade (Máx/Méd/Mín)<br/>ou Compensação Orgânica (40%/20% s/ Padrão+RETP)<br/>(excludentes — art. 9º LC 745/93)"] --> C["Soma Mensal Sujeita ao Teto (R$ 36.301,53)"]
    R["Gratificação de Representação (UBV)<br/>Executivo / APMMPSP / Outro<br/>(se GRI incorporada -> entra em B, sem RETP)"] --> C
    E["Hora-Aula / Bancas (s/ PM-13)"] --> C
    B --> C
    A --> C

    C --> T["Abate-Teto Constitucional (Ativo)<br/>IRRF e CBPM reduzem abate total;<br/>SPPREV reduz max(0, abate - parcelas sem SPPREV)"]

    T --> P["SPPREV (10,5%)<br/>Base após abate + Créditos avulsos prev."]
    T --> M["CBPM (2% opcional)<br/>Base após abate + Créditos avulsos CBPM"]

    BR["Bonificação por Resultados (BR)"] --> IR["IRRF Mensal (Lei 15.270/2025)<br/>Deduz maior entre (SPPREV + Dep.) e<br/>Desconto Simplificado (R$ 607,20)"]
    DJ["DEJEM (IRRF padrão, desmarcável)"] --> IR
    T --> IR

    AD["Atividade Delegada (Capital SP / Manual)"] --> IR_AD["IRRF Separado (Fonte Municipal)<br/>ou somado à base mensal (opção)"]
    IND["Indenizações Isentas (Benefícios)<br/>Auxílio-Alimentação (teto 240 UFESPs)<br/>Diária de Alimentação · Diárias de Viagem"] --> NET["Líquido do Holerite"]
    EX["13º Salário (c/ CBPM na 2ª parte)<br/>ou 1/3 de Férias (30/20/15/10 dias)"] --> NET
    P --> NET
    M --> NET
    IR --> NET
    IR_AD --> NET
```

---

## 3. Detalhamento das 3 Fases

### Fase 1 — Correções de Núcleo, IRRF, 13º/Férias, Abate-Teto e Catálogo Normativo

**Objetivo:** Corrigir todas as divergências normativas e de cálculo do núcleo já existente, ativar o abate-teto na `pm-sp`, atualizar o catálogo normativo (`/admin/normas`) e validar os **5 perfis completos de simulação** da Seção 7.2 do documento.

#### 1.1 Catálogo Normativo (`supabase/migrations/<timestamp>_pm_sp_normative_catalog_update.sql` — NOVO)
- Atualizar `normative_acts` (seguindo `PROJECT_RULES.md`, § 6.1):
  - Cadastrar novos atos citados no documento: **Comunicado DICAR nº 89/2026** (UFESP 2027 = R$ 40,07), **LC nº 1.425/2025, arts. 7º e 9º, II** (UBV R$ 126,71 e teto 240 UFESPs do Auxílio-Alimentação), **Lei nº 7.524/1991 + LC nº 1.226/2013 + Dec. nº 63.139/2018** (Auxílio-Alimentação), **LC nº 745/1993 + LC nº 776/1994 + Dec. nº 38.541/1994** (Compensação Orgânica), **Dec. nº 53.966/2009 + Res. nº 2.351/2026-PGJ + LC nº 813/1996 + EC Estadual nº 49/2020** (Representação e GRI), **LC nº 1.249/2014 + Dec. nº 38.542/1994 + Dec. nº 50.083/2005** (Hora-Aula e Bancas), **LC nº 1.245/2014 + Dec. nº 70.482/2026** (BR), **Dec. nº 48.292/2003** (Diárias de Viagem), **Leis Mun. SP nº 14.977/2009 e nº 18.038/2023** (Atividade Delegada), **IRDR Tema 47/TJSP**, **Tema 25/IRDR TJSP**, **PUIL 022/TJSP**, **Súmulas 35 e 36/TJSP** e **ADPF 860/STF**.
  - Marcar vínculos confirmados e implementados com evidência (`status: 'implemented'`) e manter em `review` o que ainda depende de conferência em holerite real (alíquota SPPREV 10,5% vs. LC 1.013/2007, base da SPPREV sobre a totalidade, CBPM no 13º e elegibilidade de Cadetes/Praças Especiais na DEJEM).

#### 1.2 Configuração (`supabase/migrations/<timestamp>_pm_sp_phase1_core_fixes_and_ceiling.sql` — NOVO)
- Atualizar `power_config` (`MILITAR_SP`):
  1. `career_catalog`: adicionar `padrao_labels` mapeando `"Aluno-Oficial 1º ano"`..`"Aluno-Oficial 4º ano"` para `"Cadete 1º CFO"`..`"Cadete 4º CFO"` (sem renomear chaves de `salary_bases`).
  2. `military_payroll_rules.hazard_pay`: adicionar `default_degree: "maximo"` e `degrees` em cada versão: `maximo` (`785.67`), `medio` (`392.81`), `minimo` (`196.38`), mantendo `amount: 785.67` para retrocompatibilidade.
  3. `military_payroll_rules.service_time`: alterar `sixth_includes_hazard: false` (Tema 47/IRDR TJSP) e adicionar `sixth_hazard_selectable: true` para opt-in explícito no formulário.
  4. `military_payroll_rules.income_tax`: adicionar `{ "apply_simplified_deduction": true }`.
  5. `military_payroll_rules.reference_unit`:
     - Atualizar versão de 2027 (`40.07`) removendo `pending_check: true` e registrando fonte oficial do **Comunicado DICAR nº 89/2026**.
     - **Competências 07/2025–12/2025:** conferir o ato oficial da UFESP 2025 (Comunicado DICAR da Fazenda SP) e cadastrá-la em `reference_unit` (`valid_from: "2025-07-01"`, `valid_to: "2025-12-31"`) ou, caso não confirmada na fonte oficial, exibir bloqueio informativo amigável na UI para rubricas indexadas à UFESP antes de 01/2026.
  6. `military_payroll_rules.ubv_unit`: cadastrar UBV vigente `126.71` (`valid_from: "2025-07-01"`, LC nº 1.425/2025, art. 7º) preparando as Fases 2 e 3.
  7. `military_payroll_rules.duty_shift`: adicionar `ir_taxable_default: true` e atualizar nota normativa (**PUIL 022/TJSP**).
  8. `military_payroll_rules.delegated_activity`: adicionar `ir_tax_mode_default: "separate"`.
  9. `military_payroll_rules.thirteenth`: adicionar `medical_assistance_on_settlement: true` (CBPM na 2ª parte do 13º quando ativa; manter `A conferir` no catálogo normativo) e flags `advance_excludes_organic_compensation: true` e `advance_excludes_non_incorporated_representation: true`.
  10. `military_payroll_rules.vacation`: adicionar `day_options: [30, 20, 15, 10]` e `default_days: 30`.
- Atualizar `org_config` (`pm-sp`):
  - Ativar `abate_teto_activation` (`enabled: true`, `valid_from: "2025-07-01"`).

#### 1.3 Motor e Tipos
- `src/types/config.ts` e `src/services/config/mapEffectiveConfig.ts`: expor `careerCatalog.padraoLabels?: Record<string, string>`.
- `src/types/militaryPayroll.ts` e `src/services/agency/engine/types.ts`: novos campos opcionais retrocompatíveis (`hazardDegree`, `serviceSixthOnHazard`, `vacationDays`, `dutyTaxableIr`, `delegatedTaxMode`, `income_tax`, `ubv_unit`) e memória de IRRF separado da Atividade Delegada (`delegatedIncomeTax`) e CBPM do 13º (`extra.medicalAssistance`).
- `src/services/agency/engine/modules/militaryPayroll.ts`, `militaryExtraPay.ts`, `militaryExtraDuty.ts` e `militaryCeiling.ts`:
  - **Desconto simplificado mensal (`calculateMilitaryIncomeTax`):** lê `simplified = config.historico_ir_metadata?.[params.tabelaIR]?.payroll?.simplifiedDeduction ?? 0`. Quando `rules.income_tax?.apply_simplified_deduction` está ativo e `simplified > legalDeductions`, usa `simplified` na chamada a `calculateCareerIncomeTax` e grava `deducoes: { total: simplified, descontoSimplificado: true }` na memória (já renderizado por `taxBreakdownContent.tsx`). Aplicado na folha mensal, 2ª parte do 13º e 1/3 de férias (inclusive preservando isenção até `exemptIncome = R$ 5.000,00` e desoneração parcial até `R$ 7.350,00`).
  - **Sexta-parte e Insalubridade:** `hazardInSixth = sixth && hazardCents > 0 && (params.militaryServiceSixthOnHazard ?? rule.sixth_includes_hazard)`. Insalubridade resolve o valor pelo grau selecionado (`degrees[degree]` com fallback para `amount`).
  - **DEJEM e Atividade Delegada no IRRF:**
    - DEJEM: quando `dutyTaxableIr` (default `true`), entra em `irBase` mensal (sem SPPREV, CBPM ou abate-teto).
    - Atividade Delegada: `separate` (padrão) calcula IRRF isolado sobre o valor da Atividade Delegada usando `calculateMilitaryIncomeTax` (com desconto simplificado e redutor 2026), emitindo linha `"IRRF da Atividade Delegada (fonte municipal)"` quando > 0 e nota sobre ajuste na DAA; `monthly` soma à base do IRRF mensal; `exempt` sem retenção na fonte.
  - **13º Salário e Férias:**
    - 1ª parte do 13º: metade da remuneração permanente (padrão + RETP + quinquênios + sexta-parte + GRI incorporada; exclui insalubridade, *pro labore*, compensação orgânica e representação não incorporada, conforme art. 1º, § 2º, LC nº 644/1989). Desconta apenas SPPREV (sem IRRF e sem CBPM).
    - 2ª parte do 13º: credita 13º inteiro (limitado ao teto estadual), desconta 1ª parte, saldo da SPPREV, CBPM (2% sobre o 13º inteiro quando `medicalOn && rule.medical_assistance_on_settlement`) e IRRF exclusivo do 13º.
    - 1/3 de férias: calcula `Math.round(base.grossCents * (days / 30) / rule.divisor) / 100` (validado contra `rule.day_options`), sem SPPREV nem CBPM e com IRRF à parte.
  - **Abate-Teto Constitucional (`militaryCeiling.ts` + `militaryPayroll.ts`):**
    - Recebe `nonPensionMonthlyCents` (parcelas sujeitas ao teto que não sofrem SPPREV — caso da Representação não incorporada sem opt-in na Fase 2).
    - Fórmulas exatas das 3 bases após o abate (Tema 639/STF):
      - **IRRF:** reduz pelo excesso integral (`abateCents`).
      - **CBPM:** reduz pelo excesso integral (`abateCents`), pois todas as parcelas sujeitas ao teto sofrem CBPM.
      - **SPPREV:** imputa o excesso primeiro às parcelas não previdenciárias (`pensionReductionCents = Math.max(0, abateCents - nonPensionMonthlyCents)`), preservando integralmente a base previdenciária quando o excesso vier de verba fora da SPPREV.

#### 1.4 UI, Adapters e Demonstrativo
- `src/services/agency/adapters/militaryStateToParams.ts`: aplicar `padraoLabels` no rótulo de exibição mantendo `padrao` interno intacto; mapear novos campos com defaults retrocompatíveis.
- `src/components/Calculator/MilitaryBasicSection.tsx`: exibir `Cadete 1º–4º CFO` no select; reforçar texto de ajuda do *Pro Labore* (art. 6º LC nº 731/1993 — comandos de Batalhão ou superiores) e incluir notas concisas na ajuda dos Dados Principais sobre QOS (ingresso como 2º Tenente Estagiário PM 11), cursos internos CHOE/CHO-MUS/CFS (mantêm padrão da graduação anterior — art. 4º, § 2º, Lei nº 18.442/2026) e uso de Créditos Avulsos para apostilamentos judiciais (ALE 100%, URV, GAP).
- `src/components/Calculator/MilitaryStepFields.tsx`: checkboxes opcionais separados para insalubridade na base do quinquênio e na base da sexta-parte (ambos desmarcados por padrão, citando Tema 47/IRDR TJSP); seletor de grau da insalubridade (`Não recebo` / `Máximo` / `Médio` / `Mínimo`).
- `src/components/Calculator/MilitaryEventsSection.tsx`: seletor de dias de férias (`30`, `20`, `15`, `10`); checkbox `"Incide IRRF mensal (PUIL 022/TJSP)"` na DEJEM (marcada por padrão); seletor de regime de IRRF na Atividade Delegada (`separate`, `monthly`, `exempt`) com aviso sobre DAA.
- `src/components/Calculator/MilitaryCalculator.tsx`, `MilitaryTaxSummaries.tsx` e `src/utils/militaryPayslip.ts`: atualizar banner `beta`, incluir CBPM do 13º, IRRF separado da Atividade Delegada e selo de desconto simplificado.

---

### Fase 2 — Benefícios e Gratificações Permanentes

**Objetivo:** Implementar as 3 rubricas estruturais/mensais de maior impacto (**Auxílio-Alimentação**, **Compensação Orgânica** e **Gratificação de Representação**), respeitando incompatibilidades legais e o limite de 450 linhas por arquivo.

#### 2.1 Pré-requisito Normativo Obrigatório da Fase 2
- **Tabela completa do Decreto nº 53.966/2009 (Grupos I a XVII):** o Google Doc lista explicitamente os Grupos I (`16,64` UBV), III (`12,90` UBV — Cmt-Geral), VII (`8,32` UBV — Assessor Militar II), VIII (`6,66` UBV — Assessor Militar I), XVII (`1,04` UBV) e os limites do art. 6º (`6,45` e `5,00` UBVs). **Antes de escrever a migration da Fase 2, consultar o texto oficial do Decreto nº 53.966/2009 na ALESP** para cadastrar todos os 17 coeficientes sem estimar nem inventar valores.

#### 2.2 Configuração (`supabase/migrations/<timestamp>_pm_sp_phase2_benefits_and_gratifications.sql` — NOVO)
- Atualizar `power_config` (`MILITAR_SP`):
  1. `military_payroll_rules.food_allowance` (Lei nº 7.524/1991, LC nº 1.226/2013, Dec. nº 63.139/2018, LC nº 1.425/2025, art. 9º, II): `daily_amount: 12.00`, `default_days: 21`, `max_days: 31`, `income_ceiling_ufesp: 240` (R$ 9.220,80 em 2026 / R$ 9.616,80 em 2027).
  2. `military_payroll_rules.organic_compensation` (LC nº 745/1993, LC nº 776/1994, Dec. nº 38.541/1994): `excludes_hazard_pay: true` (art. 9º da LC nº 745/1993); `roles`: `piloto` (`0.40`, 50h/ano, `allowed_cargos: ["oficial"]`), `tripulante` (`0.40`, 30h/ano), `manutencao` (`0.40`, 20h/ano), `aprendizagem` (`0.20`, 30h/ano).
  3. `military_payroll_rules.representation_pay` (art. 135, III, Lei nº 10.261/1968; Dec. nº 53.966/2009; Res. nº 2.351/2026-PGJ):
     - `executive_groups`: Grupos I a XVII (conferidos na ALESP) + limites do art. 6º (`6,45` / `5,00` UBVs).
     - `mpsp_functions` (**vigência `valid_from: "2026-08-01"`**): Chefe da Assessoria (`67.06`, Ten-Cel), Chefe de Divisão (`63.85`, Major), Chefe de Seção (`59.97`, Capitão), Coordenador/Chefe de Equipe (`30.12`, Subten/Sargento), Auxiliar/Agente Operacional (`27.75`, Cabo/Soldado). Para competências `< 2026-08`, orientar o uso do modo valor informado.
     - `allow_custom_amount: true` (ALESP, APMTJ, APMTJM, Casa Militar, Prefeitura, GRI em valor livre).
  4. `abate_teto_rules`: adicionar `compensacaoOrganica` (`monthly`), `representacao` (`monthly`) e `auxilioAlimentacao` (`excluded`).

#### 2.3 Motor (`src/services/agency/engine/modules/militarySpecialCompensation.ts` — NOVO)
- Módulo puro dedicado (mantendo `militaryPayroll.ts` < 300 linhas):
  - **Compensação Orgânica:** `toCents((salary + gratification.amount) * role.rate) / 100`. Retorna `blocksHazardPay: true` para zerar insalubridade no motor (art. 9º LC nº 745/1993). Entra em SPPREV, CBPM, IRRF, Abate-Teto, 13º (2ª parte) e 1/3 de férias; fora de quinquênios e sexta-parte.
  - **Gratificação de Representação:** resolve via `coef * UBV` ou valor informado; **nunca entra no RETP** (Tema 25/IRDR TJSP):
    - Modo **GRI incorporada (décimos até nov/2019 — EC Estadual nº 49/2020):** entra em quinquênios, sexta-parte, SPPREV, CBPM, IRRF, 13º (1ª e 2ª partes), 1/3 de férias e Abate-Teto.
    - Modo **não incorporada:** entra em CBPM, IRRF, 13º (2ª parte), 1/3 de férias e Abate-Teto; fora de quinquênio e sexta-parte; entra em SPPREV somente com opt-in (`representationPensionOptIn: true`, art. 4º, § 2º, Dec. nº 52.860/2008) — caso desmarcado, contabiliza em `nonPensionMonthlyCents` no abate-teto.
  - **Auxílio-Alimentação:** compara a retribuição mensal permanente (padrão + RETP + pro labore + insalubridade/compensação + representação + quinquênios + sexta-parte, excluindo indenizações, 13º e férias — proxy da retribuição global do mês anterior) contra `toCents(income_ceiling_ufesp * ufespValue)`. Se elegível e `foodAllowanceDays > 0`, retorna `daily_amount * days` como indenizatória pura (`benefit: true`). Caso acima do teto, retorna `eligible: false`, `amount: 0` e nota explicativa citando o critério legal do mês anterior (art. 9º, II, LC nº 1.425/2025).

#### 2.4 UI Modular (< 450 linhas por arquivo)
- `src/components/Calculator/MilitaryBenefitsSection.tsx` (**NOVO**): Etapa 4 — **Auxílio-Alimentação** (indicador em tempo real do teto de 240 UFESPs + nota sobre critério do mês anterior e vedação em turnos de DEJEM) + **Diária de Alimentação** (incluindo nota sobre o limite combinado de 10 diárias / 30 UFESPs do manual estadual e vedação com DEJEM/Diária de Viagem).
- `src/components/Calculator/MilitarySpecialCompSection.tsx` (**NOVO**): Etapa 5 — **Adicional de Insalubridade (3 graus)** (desabilitado automaticamente com aviso do art. 9º da LC nº 745/1993 quando Compensação Orgânica estiver ativa) + **Compensação Orgânica (Aviação — CAvPM)** + **Gratificação de Representação (Executivo/MPSP/Outro + regime GRI incorporada vs. não incorporada com opt-in SPPREV)**.
- Atualizar `src/components/Calculator/militarySections.ts` (busca e hashes `#auxilio-alimentacao`, `#compensacao-organica`, `#representacao`), `src/utils/militaryPayslip.ts` e `src/docs/modulos/remuneracao_militar.json`.

---

### Fase 3 — Créditos Eventuais Avançados, Documentação e Suite de Testes

**Objetivo:** Evoluir a Atividade Delegada para modo calculado (Capital SP) e adicionar **Honorários Hora-Aula/Bancas**, **Bonificação por Resultados (BR)** e **Diárias de Viagem Nacional** no catálogo modal de Créditos Eventuais, atualizando documentação e testes.

#### 3.1 Configuração (`supabase/migrations/<timestamp>_pm_sp_phase3_event_credits.sql` — NOVO)
- Atualizar `power_config` (`MILITAR_SP`):
  1. `military_payroll_rules.delegated_activity.capital_sp`:
     - `units_per_hour_by_cargo: { oficial: 1.2, praca_especial: 1.0, praca: 1.0 }`, `max_hours: 80`.
     - **Adicionais aditivos sobre a hora-base** (Leis Mun. SP nº 14.977/2009 e nº 18.038/2023, arts. 5º e 6º): `night_rate: 0.20`, `strategic_rate: 0.30`, `strategic_night_rate: 0.50` (ou seja, Praças = `1,0 / 1,2 / 1,3 / 1,5 UFESP/h`; Oficiais = `1,2 / 1,44 / 1,56 / 1,80 UFESP/h` — **nunca** multiplicativo `1,2 × 1,3 = 1,56`).
     - No modo valor informado (outro município), exibir nota explicando variação municipal e admissibilidade de até 96h em escalas de 12h no interior.
  2. `military_payroll_rules.teaching_honorarium` (art. 9º LC nº 731/1993, LC nº 1.249/2014, Dec. nº 38.542/1994 e nº 50.083/2005):
     - Referência `Capitão` (PM-13) resolvida na competência atual (`R$ 7.192,32` em 07/2025–03/2026; `R$ 7.911,55` desde 04/2026).
     - Faixas: `csp` (`0.045`), `cao` (`0.035`), `cfo_choe` (`0.025`), `cas_cfs` (`0.020`), `outros_cfp` (`0.010`).
     - Limites: `max_weekly_hours: 10`, `max_monthly_hours: 40` (magistério), `max_board_hours: 10` (bancas examinadoras). Suporte a **múltiplos lançamentos** por nível/modalidade no mês (`PROJECT_RULES.md`, § 4.8.3).
  3. `military_payroll_rules.results_bonus` (LC nº 1.245/2014, LCs nº 1.351/2019 e nº 1.361/2021, Dec. nº 70.482/2026):
     - `excluded_padroes: ["Aluno-Soldado", "Aluno-Oficial 1º ano", "Aluno-Oficial 2º ano", "Aluno-Oficial 3º ano", "Aluno-Oficial 4º ano"]` (alunos em curso de formação inicial).
     - `max_bimonthly_ubv: 20` (R$ 2.534,20), `max_bonus_bimonthly_ubv: 30` (R$ 3.801,30), `max_annual_ubv: 120` (R$ 15.205,20), `max_bonus_annual_ubv: 180` (R$ 22.807,80).
     - Vigência 2026 confirmada pelo Dec. nº 70.482/2026; para 2027 manter flag `pending_check: true` com aviso informativo (aceitando entrada em UBVs ou R$).
     - Alerta visual quando houver Gratificação de Representação de assessoria ativa (vedação legal da LC nº 1.245/2014).
  4. `military_payroll_rules.travel_dailies` (art. 5º LC nº 731/1993, Dec. nº 48.292/2003):
     - `units_by_cargo: { oficial: 9, praca_especial: 7, praca: 7 }`, `units_by_padrao_override: { "Aspirante a Oficial": 9 }`.
     - Faixas de destino (art. 3º): `df_manaus` (`+1.00`), `capitais_80` (`+0.80`), `demais_capitais` (`+0.70`), `municipios_200k` (`+0.50`), `demais_localidades` (`0.00`).
     - Modificadores: `governor_support_rate: 0.25` (**aplicado sobre a diária já majorada pelo destino**, art. 4º), `lodging_rate: 0.50` (alojamento estadual), `partial_rates: { over_12h_or_after_19h: 0.40, between_6h_12h_or_13h_19h: 0.20 }` (sobre a diária integral do destino, sem alojamento), `max_advance_days: 30`, `monthly_limit_rate: 0.50`, `exceptional_limit_rate: 1.00`.
  5. `abate_teto_rules`: adicionar `horaAula` (`monthly`), `bonificacaoResultados` (`excluded`) e `diariasViagem` (`excluded`).

#### 3.2 Motor (`src/services/agency/engine/modules/militaryEventCredits.ts` — NOVO)
- Módulo puro dedicado para:
  - **Atividade Delegada (Capital SP vs. valor informado):** calcula horas comuns, noturnas (+20%), estratégicas (+30%) e estratégicas noturnas (+50%) pela fórmula aditiva sobre a hora-base, valida teto de 80h mensais e retorna memória detalhada.
  - **Honorários Hora-Aula / Bancas:** aceita múltiplos itens (`level`, `kind: 'aula' | 'banca'`, `hours`), resolve PM-13 (`Capitão`) na competência atual, valida limites (10 h/a por banca; alerta/teto de 40 h/a mensais), soma às bases de SPPREV, CBPM, IRRF e Abate-Teto (fora de RETP, quinquênios, sexta-parte, 13º e férias).
  - **Bonificação por Resultados (BR):** entrada em UBVs ou R$; bloqueia alunos em formação inicial; gera aviso se combinado com Representação de assessoria; incide apenas **IRRF** (PUIL TJSP), sem SPPREV, CBPM ou abate-teto.
  - **Diárias de Viagem Nacional:** calcula `destUnit = baseUfesp * (1 + destRate) * (governorSupport ? 1.25 : 1)`; diárias com pernoite = `destUnit * (lodging ? 0.5 : 1) * fullDays`; parcela sem pernoite/regresso = `destUnit * partialRate * partialDays`; `benefit: true` (indenizatória pura); gera alertas na memória quando supera 50% (exige autorização do Secretário) ou 100% (teto absoluto, art. 8º) da retribuição mensal, e aviso cruzado se combinada com Diária de Alimentação ou alojamento+alimentação fornecidos (art. 5º, § 4º).

#### 3.3 UI, Documentação e Rastreabilidade
- `src/components/Calculator/MilitaryEventEditors.tsx` (**NOVO**): extrair os formulários dos editores laterais (`RubricEditorDialog`) de `src/components/Calculator/MilitaryEventsSection.tsx` (hoje com 430 linhas), mantendo ambos bem abaixo de 400 linhas.
- Registrar `horaAula` (repetível), `bonificacaoResultados` e `diariasViagem` no catálogo modal (`MilitaryCatalogDialog.tsx`), na busca do cabeçalho e nos badges da etapa Créditos Eventuais.
- Atualizar `src/docs/regras/REMUNERACAO_MILITAR.md` (incluindo seção de rubricas inexistentes na PMESP — Súmulas 35 e 36/TJSP, ADPF 860/STF), `src/docs/regras/TETO_REMUNERATORIO.md`, `src/docs/modulos/remuneracao_militar.json` e `CHANGELOG.md`.

---

## 4. Pontos de Atenção e Guardrails

- **Limite de 450 linhas (`npm run audit`):** `MilitaryEventsSection.tsx` já está em 430 linhas. Antes de adicionar novos editores, extrair `MilitaryBenefitsSection.tsx`, `MilitarySpecialCompSection.tsx` e `MilitaryEventEditors.tsx`, registrando todos em `src/docs/modulos/remuneracao_militar.json`.
- **Retrocompatibilidade de holerites salvos:** Nunca renomear chaves de `salary_bases` (`"Aluno-Oficial 1º..4º ano"`). Usar `career_catalog.padrao_labels` apenas para exibição na UI e exportação. Garantir que `withMilitaryDefaults` hidrate novos campos opcionais a partir dos dados legados (`hazardPay`, `delegatedActivity`).
- **Arredondamento por parcela (diferença de R$ 0,01):** No 1º Sargento (20 anos) e no Coronel (30 anos), o documento soma quinquênio e sexta-parte antes de arredondar (`R$ 10.606,64` / `R$ 31.375,83`), enquanto o motor arredonda cada rubrica a centavos antes da soma (`R$ 10.606,65` / `R$ 31.375,82`), conforme regra consolidada em `REMUNERACAO_MILITAR.md` e nota metodológica da Seção 7.2 do próprio documento.
- **Coeficientes do Decreto nº 53.966/2009 e UFESP 2025:** Não assumir valores não publicados no Google Doc; conferir os atos oficiais na ALESP / Fazenda SP antes das respectivas migrations.
- **Isolamento federal e migrations em produção:** Nenhuma alteração deste plano deve tocar regras de cálculo de JMU, CJF, PJU ou MPU (ex.: o desconto simplificado é ativado apenas via `military_payroll_rules.income_tax`). Aplicação de migrations SQL em produção no Supabase depende de aprovação explícita antes do deploy.

---

## 5. Plano de Verificação

### Testes Automatizados (ao final de cada fase)

```powershell
npm run typecheck
npm run validate:calculator-modules
npm run catalog:validate
npm run test:pm-sp
npm run test:military
npm run test:abate-teto
npm run test:normative-catalog
npm run audit
npm run build
```

### Cenários de Conferência Obrigatórios (`scripts/test-pm-sp-config.mjs` e `tests/militaryCalculator.test.tsx`)

1. **Fase 1 (Todos os 5 perfis da Seção 7.2 do documento em 12/2026 + correções):**
   - **Aluno-Soldado PM (0 anos, 0 dep.):** Bruto `R$ 5.482,51`, SPPREV `R$ 575,66`, CBPM `R$ 109,65`, IRRF `R$ 183,33` (desconto simplificado `R$ 607,20` na memória), Líquido `R$ 4.613,87`.
   - **Soldado PM (5 anos, 1 quinq.):** Bruto `R$ 6.006,50`, SPPREV `R$ 630,68`, CBPM `R$ 120,13`, IRRF `R$ 390,74`, Líquido `R$ 4.864,95`.
   - **1º Sargento PM (20 anos, 4q + 6ª):** Quinquênio `R$ 1.403,00`, Sexta-parte `R$ 1.403,00` (sem insalubridade por padrão; Bruto `R$ 10.606,65` vs. `R$ 10.606,64` por arredondamento por parcela) e teste com opt-in da sexta-parte na insalubridade (`R$ 1.533,94`).
   - **Capitão PM (15 anos, 3 quinq.):** Bruto `R$ 18.982,24`, CBPM `R$ 379,64`, IRRF `R$ 3.763,27`.
   - **Coronel PM (30 anos, 6q + 6ª + Pro Labore 12,4%):** Pro Labore `R$ 1.177,49`, Quinquênios `R$ 6.050,80`, Sexta-parte `R$ 4.370,02`, margem até teto `~R$ 4.925,71`.
   - Insalubridade nos 3 graus (`785,67`, `392,81`, `196,38`); exibição de rótulos **Cadete 1º–4º CFO** preservando chaves legadas.
   - DEJEM com IRRF ligado (padrão) e desligado; Atividade Delegada nos 3 modos (`separate`, `monthly`, `exempt`).
   - 13º (1ª parte excluindo variáveis; 2ª parte com CBPM 2% quando ativa e sem CBPM quando desmarcada); 1/3 de férias para `30`, `20`, `15` e `10` dias.
   - Abate-teto **ativo** na `pm-sp` acima de `R$ 36.301,53` + confirmação de ausência de regressão na JMU/CJF (`npm run test:abate-teto`).
2. **Fase 2:**
   - Auxílio-Alimentação: elegível para Soldado (`R$ 252,00` em 21 dias) e bloqueado para Aspirante/1º Sargento acima de `R$ 9.220,80` (240 UFESPs em 2026; `R$ 9.616,80` em 2027).
   - Compensação Orgânica: Piloto/Tripulante 40% (`R$ 7.596,74` Cel / `R$ 6.329,24` Cap / `R$ 1.988,89` Sd) e Aprendizagem 20% (`R$ 994,44` Sd), zerando automaticamente a Insalubridade (art. 9º LC nº 745/1993) e entrando em 13º (2ª parte), SPPREV, CBPM, IRRF e abate-teto.
   - Gratificação de Representação: Executivo (Grupo III `R$ 1.634,56`, Grupo VII `R$ 1.054,23`, Grupo VIII `R$ 843,89`), APMMPSP em `>= 2026-08` (Ten-Cel `R$ 8.497,17`, Cb/Sd `R$ 3.516,20`) e bloqueio/orientação em `< 2026-08`; GRI incorporada (entra em quinquênio/sexta-parte, sem RETP) vs. não incorporada sem SPPREV disparando abate-teto com preservação da base previdenciária e redução integral em CBPM/IRRF.
3. **Fase 3:**
   - Atividade Delegada Capital SP (fórmula aditiva): Praça 80h (`R$ 3.073,60` base / `R$ 3.688,32` +20% / `R$ 3.995,68` +30% / `R$ 4.610,40` +50%); Oficial 80h (`R$ 3.688,32` base / `R$ 4.425,98` +20% / `R$ 4.794,82` +30% / `R$ 5.532,48` +50%).
   - Honorários Hora-Aula / Bancas: CSP 4,5% = `R$ 356,02/h-a` em `12/2026` (PM-13 `R$ 7.911,55`) e `R$ 323,65/h-a` em `03/2026` (PM-13 `R$ 7.192,32`), múltiplos lançamentos no mesmo mês, entrando em SPPREV, CBPM, IRRF e abate-teto.
   - Bonificação por Resultados: 20 UBVs (`R$ 2.534,20`) e 30 UBVs (`R$ 3.801,30`), bloqueio para Aluno-Soldado e Cadetes, alerta com Representação de assessoria, incidindo apenas IRRF.
   - Diárias de Viagem: Aspirante a Oficial = 9 UFESPs (`R$ 691,56` DF) vs. Cadete/Praça = 7 UFESPs (`R$ 537,88` DF); apoio Governador/Vice `+25%` sobre diária majorada (`R$ 864,45` DF Oficial); alojamento `50%`; sem pernoite `40%/20%`; alerta >50% e aviso >100% da retribuição mensal; isenção total.

### Verificação Manual
- Navegar pelas 11 etapas da calculadora `pm-sp` em desktop e mobile, verificando busca no cabeçalho, rótulos **Cadete 1º–4º CFO**, bloqueio visual da Insalubridade ao ligar Compensação Orgânica, aviso de teto de 240 UFESPs no Auxílio-Alimentação, alertas cruzados com DEJEM/Diárias, resumo lateral em tempo real, accordions de Previdência/IRRF, salvamento/reabertura de holerite antigo e exportação PDF/Excel.
