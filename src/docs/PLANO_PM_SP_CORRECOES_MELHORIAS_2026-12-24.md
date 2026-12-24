# Plano de Correções e Melhorias — Calculadora da PMESP

Data: 24/12/2026.  
Estado: **Planejado — aguardando aprovação para iniciar a Fase 1.**  
Fonte de referência: [Mapa Completo das Rubricas Remuneratórias e Indenizatórias da PMESP](https://docs.google.com/document/d/1swx3l2IVnTmlHTngGGyOzfypTQ5VC1nIBTgEKDjv-b4/edit?tab=t.0).  
Regras comuns em [PROJECT_RULES.md](../../PROJECT_RULES.md). Plano inicial em [PLANO_PM_SP_2026-12-24.md](./PLANO_PM_SP_2026-12-24.md). Regras do módulo em [REMUNERACAO_MILITAR.md](./regras/REMUNERACAO_MILITAR.md).

## Objetivo e Contexto

Este plano consolida o cruzamento entre o documento de referência da PMESP (incluindo seus 4 gráficos embutidos) e a implementação atual do simulador militar estadual (`pm-sp` / `MILITAR_SP`), incorporando todas as decisões acordadas na entrevista técnica (`/grill-me`).

O trabalho está estruturado em **3 fases incrementais** (cada uma apta a entrega e PR próprios), preservando rigorosamente:

- Arquitetura **100% data-driven** (`global_config` < `power_config` < `org_config`), sem qualquer condicional por `org_slug` e sem alterar o comportamento das folhas federais (JMU, CJF, PJU, MPU).
- **Compatibilidade integral** com holerites já salvos (chaves de `salary_bases` e campos legados preservados).
- **Guardrail de manutenibilidade** (`PROJECT_RULES.md`, § 6.7): nenhum arquivo `.ts`/`.tsx` em `src/` acima de 450 linhas, com registro atualizado em `src/docs/modulos/remuneracao_militar.json`.
- Status `pm-sp` mantido em **`beta`** com aviso atualizado até conferência final com holerite real.

---

## 1. Decisões Consolidadas (`/grill-me`)

| Tema | Decisão aprovada | Impacto técnico |
| --- | --- | --- |
| **Escopo** | Correções de cálculo + pacote prioritário para militares da ativa (7 novas rubricas) | Ficam fora deste ciclo: inativos/pensionistas, Reserva Designada, Substituição ≥Cap, Ajuda de Custo, Licença-Prêmio em pecúnia, Abono de Permanência e JETON |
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
    R["Gratificação de Representação (UBV)<br/>Executivo / APMMPSP / Outro<br/>(se GRI incorporada -> entra em B)"] --> C
    E["Hora-Aula / Bancas (s/ PM-13)"] --> C
    B --> C
    A --> C

    C --> T["Abate-Teto Constitucional (Ativo)<br/>Excesso imputado 1º às parcelas sem SPPREV,<br/>depois às previdenciárias (Tema 639/STF)"]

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

**Objetivo:** Corrigir todas as divergências normativas e de cálculo do núcleo já existente, ativar o abate-teto na `pm-sp`, atualizar o catálogo normativo (`/admin/normas`) e validar os 5 perfis de simulação do documento.

#### 1.1 Catálogo Normativo (`supabase/migrations/<timestamp>_pm_sp_normative_catalog_update.sql` — NOVO)
- Atualizar `normative_acts` (seguindo `PROJECT_RULES.md`, § 6.1):
  - Cadastrar novos atos citados no documento: **Comunicado DICAR nº 89/2026** (UFESP 2027 = R$ 40,07), **LC nº 1.425/2025, arts. 7º e 9º, II** (UBV R$ 126,71 e teto 240 UFESPs do Auxílio-Alimentação), **Lei nº 7.524/1991 + LC nº 1.226/2013 + Dec. nº 63.139/2018** (Auxílio-Alimentação), **LC nº 745/1993 + LC nº 776/1994 + Dec. nº 38.541/1994** (Compensação Orgânica), **Dec. nº 53.966/2009 + Res. nº 2.351/2026-PGJ** (Representação), **LC nº 1.249/2014 + Dec. nº 38.542/1994 + Dec. nº 50.083/2005** (Hora-Aula), **LC nº 1.245/2014 + Dec. nº 70.482/2026** (BR), **Dec. nº 48.292/2003** (Diárias de Viagem), **Leis Mun. SP nº 14.977/2009 e nº 18.038/2023** (Atividade Delegada), **IRDR Tema 47/TJSP** e **PUIL 022/TJSP**.
  - Marcar vínculos confirmados e implementados com evidência (`status: 'implemented'`) e manter em `review` apenas o que ainda depende de conferência em holerite real (ex.: alíquota SPPREV 10,5% vs. LC 1.013/2007).

#### 1.2 Configuração (`supabase/migrations/<timestamp>_pm_sp_phase1_core_fixes_and_ceiling.sql` — NOVO)
- Atualizar `power_config` (`MILITAR_SP`):
  1. `career_catalog`: adicionar `padrao_labels` mapeando `"Aluno-Oficial 1º ano"`..`"Aluno-Oficial 4º ano"` para `"Cadete 1º CFO"`..`"Cadete 4º CFO"` (sem renomear chaves de `salary_bases`).
  2. `military_payroll_rules.hazard_pay`: adicionar `default_degree: "maximo"` e `degrees` em cada versão: `maximo` (`785.67`), `medio` (`392.81`), `minimo` (`196.38`), mantendo `amount: 785.67` para retrocompatibilidade.
  3. `military_payroll_rules.service_time`: alterar `sixth_includes_hazard: false` (Tema 47/IRDR TJSP) e adicionar `sixth_hazard_selectable: true` para opt-in explícito no formulário.
  4. `military_payroll_rules.income_tax`: adicionar `{ "apply_simplified_deduction": true }`.
  5. `military_payroll_rules.reference_unit`: atualizar versão de 2027 (`40.07`) removendo `pending_check: true` e registrando fonte do **Comunicado DICAR nº 89/2026**.
  6. `military_payroll_rules.ubv_unit`: cadastrar UBV vigente `126.71` (`valid_from: "2025-07-01"`, LC nº 1.425/2025, art. 7º) preparando as Fases 2 e 3.
  7. `military_payroll_rules.duty_shift`: adicionar `ir_taxable_default: true` e atualizar nota normativa (PUIL 022/TJSP).
  8. `military_payroll_rules.delegated_activity`: adicionar `ir_tax_mode_default: "separate"`.
  9. `military_payroll_rules.thirteenth`: adicionar `medical_assistance_on_settlement: true` (CBPM na 2ª parte do 13º quando ativa).
  10. `military_payroll_rules.vacation`: adicionar `day_options: [30, 20, 15, 10]` e `default_days: 30`.
- Atualizar `org_config` (`pm-sp`):
  - Ativar `abate_teto_activation` (`enabled: true`, `valid_from: "2025-07-01"`).

#### 1.3 Motor e Tipos
- `src/types/config.ts` e `src/services/config/mapEffectiveConfig.ts`: expor `careerCatalog.padraoLabels?: Record<string, string>`.
- `src/types/militaryPayroll.ts` e `src/services/agency/engine/types.ts`: novos campos opcionais retrocompatíveis (`hazardDegree`, `serviceSixthOnHazard`, `vacationDays`, `dutyTaxableIr`, `delegatedTaxMode`, `income_tax`, `ubv_unit`) e memória de IRRF separado da Atividade Delegada (`delegatedIncomeTax`) e CBPM do 13º (`extra.medicalAssistance`).
- `src/services/agency/engine/modules/militaryPayroll.ts`, `militaryExtraPay.ts`, `militaryExtraDuty.ts` e `militaryCeiling.ts`:
  - Helper compartilhado `calculateMilitaryIncomeTax`: lê `simplified = config.historico_ir_metadata?.[params.tabelaIR]?.payroll?.simplifiedDeduction ?? 0`. Quando `rules.income_tax?.apply_simplified_deduction` está ativo e `simplified > legalDeductions`, usa `simplified` na chamada a `calculateCareerIncomeTax` e grava `deducoes: { total: simplified, descontoSimplificado: true }` na memória (já renderizado por `taxBreakdownContent.tsx`). Aplicado na folha mensal, 2ª parte do 13º e 1/3 de férias acima do limite de isenção.
  - Sexta-parte: `hazardInSixth = sixth && hazardCents > 0 && (params.militaryServiceSixthOnHazard ?? rule.sixth_includes_hazard)`. Insalubridade resolve o valor pelo grau selecionado (`degrees[degree]` com fallback para `amount`).
  - DEJEM: quando `dutyTaxableIr` (default `true`), entra em `irBase` mensal (sem SPPREV, CBPM ou abate-teto).
  - Atividade Delegada: `separate` (padrão) calcula IRRF isolado sobre o valor da Atividade Delegada usando `calculateMilitaryIncomeTax` (com desconto simplificado e redutor 2026), emitindo linha `"IRRF da Atividade Delegada (fonte municipal)"` e nota sobre ajuste na DAA; `monthly` soma à base do IRRF mensal; `exempt` sem retenção na fonte.
  - 13º Salário e Férias: 2ª parte do 13º aplica CBPM (2%) quando `medicalOn && rule.medical_assistance_on_settlement`; 1/3 de férias calcula `Math.round(base.grossCents * (days / 30) / rule.divisor) / 100` (validado contra `rule.day_options`).
  - Abate-Teto Constitucional (`militaryCeiling.ts` + `militaryPayroll.ts`): recebe `nonPensionMonthlyCents` (preparado para Representação não incorporada na Fase 2) e imputa o excesso primeiro às parcelas não previdenciárias (`pensionReductionCents = Math.max(0, abateCents - nonPensionMonthlyCents)`), preservando a base da SPPREV conforme Tema 639/STF.

#### 1.4 UI, Adapters e Demonstrativo
- `src/services/agency/adapters/militaryStateToParams.ts`: aplicar `padraoLabels` no rótulo de exibição mantendo `padrao` interno intacto; mapear novos campos com defaults retrocompatíveis.
- `src/components/Calculator/MilitaryBasicSection.tsx`: exibir `Cadete 1º–4º CFO` no select e reforçar texto de ajuda do *Pro Labore* (art. 6º LC nº 731/1993 — comandos de Batalhão ou superiores).
- `src/components/Calculator/MilitaryStepFields.tsx`: checkbox separado para insalubridade na base do quinquênio e da sexta-parte (desmarcados por padrão, citando Tema 47/IRDR TJSP); seletor de grau da insalubridade (`Não recebo` / `Máximo` / `Médio` / `Mínimo`).
- `src/components/Calculator/MilitaryEventsSection.tsx`: seletor de dias de férias (`30`, `20`, `15`, `10`); checkbox `"Incide IRRF mensal (PUIL 022/TJSP)"` na DEJEM (marcada por padrão); seletor de regime de IRRF na Atividade Delegada (`separate`, `monthly`, `exempt`) com aviso sobre DAA.
- `src/components/Calculator/MilitaryCalculator.tsx`, `MilitaryTaxSummaries.tsx` e `src/utils/militaryPayslip.ts`: atualizar banner `beta`, incluir CBPM do 13º, IRRF separado da Atividade Delegada e selo de desconto simplificado.

---

### Fase 2 — Benefícios e Gratificações Permanentes

**Objetivo:** Implementar as 3 rubricas estruturais/mensais de maior impacto (**Auxílio-Alimentação**, **Compensação Orgânica** e **Gratificação de Representação**), respeitando incompatibilidades legais e o limite de 450 linhas por arquivo.

#### 2.1 Configuração (`supabase/migrations/<timestamp>_pm_sp_phase2_benefits_and_gratifications.sql` — NOVO)
- Atualizar `power_config` (`MILITAR_SP`):
  1. `military_payroll_rules.food_allowance` (Lei nº 7.524/1991, LC nº 1.226/2013, LC nº 1.425/2025, art. 9º, II): `daily_amount: 12.00`, `default_days: 21`, `max_days: 31`, `income_ceiling_ufesp: 240` (R$ 9.220,80 em 2026 / R$ 9.616,80 em 2027).
  2. `military_payroll_rules.organic_compensation` (LC nº 745/1993, LC nº 776/1994, Dec. nº 38.541/1994): `excludes_hazard_pay: true` (art. 9º da LC nº 745/1993); `roles`: `piloto` (`0.40`, 50h/ano), `tripulante` (`0.40`, 30h/ano), `manutencao` (`0.40`, 20h/ano), `aprendizagem` (`0.20`, 30h/ano).
  3. `military_payroll_rules.representation_pay` (Dec. nº 53.966/2009 e Res. nº 2.351/2026-PGJ): coeficientes em UBV do Executivo/PMESP (Grupos I a XVII), APMMPSP (5 funções, `valid_from: "2026-08-01"`) e `allow_custom_amount: true` (ALESP, APMTJ, APMTJM, Casa Militar, Prefeitura).
  4. `abate_teto_rules`: adicionar `compensacaoOrganica` (`monthly`), `representacao` (`monthly`) e `auxilioAlimentacao` (`excluded`).

#### 2.2 Motor (`src/services/agency/engine/modules/militarySpecialCompensation.ts` — NOVO)
- Módulo puro dedicado (mantendo `militaryPayroll.ts` < 300 linhas):
  - **Compensação Orgânica:** `toCents((salary + gratification.amount) * role.rate) / 100`. Retorna `blocksHazardPay: true` para zerar insalubridade no motor (art. 9º LC nº 745/1993). Entra em SPPREV, CBPM, IRRF, Abate-Teto, 13º e férias; fora de quinquênios e sexta-parte.
  - **Gratificação de Representação:** resolve via `coef * UBV` ou valor informado; modo **GRI incorporada (até nov/2019)** entra em quinquênio, sexta-parte, SPPREV, CBPM, IRRF, 13º, férias e Abate-Teto; modo **não incorporada** entra em IRRF, 13º, férias e Abate-Teto, com checkbox opcional de SPPREV (art. 4º, § 2º, Dec. nº 52.860/2008) — se fora da SPPREV, contabiliza em `nonPensionMonthlyCents` no abate-teto.
  - **Auxílio-Alimentação:** valida automaticamente `globalMonthlyRemunerationCents <= toCents(income_ceiling_ufesp * ufespValue)`; se elegível e `foodAllowanceDays > 0`, retorna `daily_amount * days` como indenizatória pura (`benefit: true`). Caso acima do teto, retorna `eligible: false`, `amount: 0` e motivo explicativo na memória.

#### 2.3 UI Modular (< 450 linhas por arquivo)
- `src/components/Calculator/MilitaryBenefitsSection.tsx` (**NOVO**): Etapa 4 — **Auxílio-Alimentação** (com indicador em tempo real do teto de 240 UFESPs vs. remuneração atual) + **Diária de Alimentação**.
- `src/components/Calculator/MilitarySpecialCompSection.tsx` (**NOVO**): Etapa 5 — **Adicional de Insalubridade (3 graus)** (desabilitado automaticamente com aviso legal quando Compensação Orgânica estiver ativa) + **Compensação Orgânica (Aviação — CAvPM)** + **Gratificação de Representação (Executivo/MPSP/Outro + opção GRI/SPPREV)**.
- Atualizar `src/components/Calculator/militarySections.ts` (busca e hashes `#auxilio-alimentacao`, `#compensacao-organica`, `#representacao`), `src/utils/militaryPayslip.ts` e `src/docs/modulos/remuneracao_militar.json`.

---

### Fase 3 — Créditos Eventuais Avançados, Documentação e Suite de Testes

**Objetivo:** Evoluir a Atividade Delegada para modo calculado (Capital SP) e adicionar **Honorários Hora-Aula/Bancas**, **Bonificação por Resultados (BR)** e **Diárias de Viagem Nacional** no catálogo modal de Créditos Eventuais, atualizando documentação e testes.

#### 3.1 Configuração (`supabase/migrations/<timestamp>_pm_sp_phase3_event_credits.sql` — NOVO)
- Atualizar `power_config` (`MILITAR_SP`):
  1. `military_payroll_rules.delegated_activity.capital_sp`: `units_per_hour_by_cargo: { oficial: 1.2, praca_especial: 1.0, praca: 1.0 }`, `max_hours: 80`, adicionais `night_rate: 0.20`, `strategic_rate: 0.30`, `strategic_night_rate: 0.50` (Leis Mun. SP nº 14.977/2009 e nº 18.038/2023).
  2. `military_payroll_rules.teaching_honorarium` (art. 9º LC nº 731/1993, LC nº 1.249/2014, Dec. nº 38.542/1994 e nº 50.083/2005): referência `Capitão` (PM-13), faixas `csp` (`0.045`), `cao` (`0.035`), `cfo_choe` (`0.025`), `cas_cfs` (`0.020`), `outros_cfp` (`0.010`), teto `40` h/a mensais / `10` h/a banca.
  3. `military_payroll_rules.results_bonus` (LC nº 1.245/2014, Dec. nº 70.482/2026): `excluded_padroes: ["Aluno-Soldado"]`, `max_bimonthly_ubv: 20`, `max_bonus_bimonthly_ubv: 30`, `max_annual_ubv: 120`, `max_bonus_annual_ubv: 180`.
  4. `military_payroll_rules.travel_dailies` (art. 5º LC nº 731/1993, Dec. nº 48.292/2003): `units_by_cargo: { oficial: 9, praca_especial: 7, praca: 7 }`, `units_by_padrao_override: { "Aspirante a Oficial": 9 }`; faixas `df_manaus` (`+1.00`), `capitais_80` (`+0.80`), `demais_capitais` (`+0.70`), `municipios_200k` (`+0.50`), `demais_localidades` (`0.00`); `lodging_rate: 0.50`, `governor_support_rate: 0.25`, `partial_rates: { over_12h_or_after_19h: 0.40, between_6h_12h_or_13h_19h: 0.20 }`, `monthly_limit_rate: 0.50`, `exceptional_limit_rate: 1.00`.
  5. `abate_teto_rules`: adicionar `horaAula` (`monthly`), `bonificacaoResultados` (`excluded`) e `diariasViagem` (`excluded`).

#### 3.2 Motor (`src/services/agency/engine/modules/militaryEventCredits.ts` — NOVO)
- Módulo puro dedicado para:
  - **Atividade Delegada (modo Capital SP vs. valor informado):** calcula horas comuns, noturnas (+20%), estratégicas (+30%) e estratégicas noturnas (+50%), valida teto de 80h mensais e retorna memória detalhada.
  - **Honorários Hora-Aula / Bancas:** resolve Padrão PM-13 (`Capitão`) na competência atual, calcula `pm13 * rate * hours`, soma às bases de SPPREV, CBPM, IRRF e Abate-Teto (fora de RETP, quinquênios, sexta-parte, 13º e férias).
  - **Bonificação por Resultados (BR):** entrada em UBVs (referência 20/30 UBVs por cota) ou valor livre em R$; bloqueia `Aluno-Soldado`; incide apenas **IRRF** (PUIL TJSP), sem SPPREV, CBPM ou abate-teto.
  - **Diárias de Viagem Nacional:** calcula `(baseUfesp * (1 + destRate)) * (governorSupport ? 1.25 : 1) * (lodging ? 0.5 : 1) * fullDays + partialRate * partialDays`; `benefit: true` (indenizatória pura); gera alerta na memória quando o total supera 50% da retribuição mensal (art. 8º Dec. nº 48.292/2003).

#### 3.3 UI, Documentação e Rastreabilidade
- `src/components/Calculator/MilitaryEventEditors.tsx` (**NOVO**): extrair os formulários dos editores laterais (`RubricEditorDialog`) de `src/components/Calculator/MilitaryEventsSection.tsx` (que hoje já tem 430 linhas), mantendo ambos bem abaixo de 400 linhas.
- Registrar `horaAula`, `bonificacaoResultados` e `diariasViagem` no catálogo modal (`MilitaryCatalogDialog.tsx`), na busca do cabeçalho e nos badges da etapa Créditos Eventuais.
- Atualizar `src/docs/regras/REMUNERACAO_MILITAR.md`, `src/docs/regras/TETO_REMUNERATORIO.md`, `src/docs/modulos/remuneracao_militar.json` e `CHANGELOG.md`.

---

## 4. Pontos de Atenção e Guardrails

- **Limite de 450 linhas (`npm run audit`):** `MilitaryEventsSection.tsx` já está em 430 linhas. Antes de adicionar novos editores, extrair `MilitaryBenefitsSection.tsx`, `MilitarySpecialCompSection.tsx` e `MilitaryEventEditors.tsx`, registrando todos em `src/docs/modulos/remuneracao_militar.json`.
- **Retrocompatibilidade de holerites salvos:** Nunca renomear chaves de `salary_bases` (`"Aluno-Oficial 1º..4º ano"`). Usar `career_catalog.padrao_labels` apenas para exibição na UI e exportação. Garantir que `withMilitaryDefaults` hidrate novos campos opcionais a partir dos dados legados (`hazardPay`, `delegatedActivity`).
- **Arredondamento por parcela (diferença de R$ 0,01):** No 1º Sargento (20 anos), o documento soma quinquênio e sexta-parte antes de arredondar (`R$ 10.606,64`), enquanto o motor arredonda cada rubrica a centavos antes da soma (`R$ 10.606,65`), conforme regra consolidada em `REMUNERACAO_MILITAR.md`. Documentar essa diferença esperada nos testes de conferência.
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

1. **Fase 1 (Perfis do documento em 12/2026):**
   - Aluno-Soldado (0 anos, 0 dep.): Bruto `R$ 5.482,51`, SPPREV `R$ 575,66`, CBPM `R$ 109,65`, IRRF `R$ 183,33` (com desconto simplificado `R$ 607,20` na memória), Líquido `R$ 4.613,87`.
   - Soldado (5 anos, 1 quinq.): Bruto `R$ 6.006,50`, IRRF `R$ 390,74`, Líquido `R$ 4.864,95`.
   - 1º Sargento (20 anos, 4q + 6ª): Sexta-parte `R$ 1.403,00` (sem insalubridade por padrão) vs. com opt-in da sexta-parte na insalubridade (`R$ 1.533,94`).
   - Insalubridade nos 3 graus (`785,67`, `392,81`, `196,38`).
   - DEJEM com IRRF ligado (padrão) e desligado; Atividade Delegada nos 3 modos de IRRF (`separate`, `monthly`, `exempt`).
   - 13º (2ª parte) com CBPM 2% quando CBPM ativa e sem CBPM quando desmarcada; 1/3 de férias para `30`, `20`, `15` e `10` dias.
   - Abate-teto **ativo** na `pm-sp` para Coronel/Comandante-Geral acima de `R$ 36.301,53` + confirmação de que JMU/CJF não mudam (`npm run test:abate-teto`).
2. **Fase 2:**
   - Auxílio-Alimentação: elegível para Soldado (`R$ 252,00` em 21 dias) e bloqueado para Aspirante/1º Sargento acima de `R$ 9.220,80` (240 UFESPs).
   - Compensação Orgânica (40% e 20% sobre Base+RETP) zerando automaticamente a Insalubridade (art. 9º LC nº 745/1993) e entrando em 13º, SPPREV, CBPM, IRRF e abate-teto.
   - Gratificação de Representação (Executivo Grupo III/VII/VIII, APMMPSP e GRI incorporada vs. não incorporada sem SPPREV disparando abate-teto com preservação da base previdenciária).
3. **Fase 3:**
   - Atividade Delegada Capital SP (horas comuns, +20% noturna, +30% estratégica, +50% combinada, teto 80h) para Praças e Oficiais.
   - Honorários Hora-Aula (CSP 4,5% = `R$ 356,02/h-a` sobre PM-13 `R$ 7.911,55`) entrando em SPPREV, CBPM, IRRF e abate-teto.
   - Bonificação por Resultados (20/30 UBVs, bloqueio para Aluno-Soldado, apenas IRRF).
   - Diárias de Viagem (Aspirante a Oficial = 9 UFESPs vs. Cadete/Praça = 7 UFESPs; faixas +0% a +100%; alojamento 50%; apoio +25%; alerta >50% da retribuição; isenção total).

### Verificação Manual
- Navegar pelas 11 etapas da calculadora `pm-sp` em desktop e mobile, verificando busca no cabeçalho, rótulos **Cadete 1º–4º CFO**, bloqueio visual da Insalubridade ao ligar Compensação Orgânica, aviso de teto de 240 UFESPs no Auxílio-Alimentação, resumo lateral em tempo real, accordions de Previdência/IRRF, salvamento/reabertura de holerite antigo e exportação PDF/Excel.
