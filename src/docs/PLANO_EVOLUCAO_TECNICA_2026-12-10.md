# Plano de evolução técnica por etapas — Salário do Servidor

**Data:** 10/12/2026  
**Baseline:** commit `7e0f533` (`refactor(normas): consolidar trfs em cjf e separar escopo global e federal`)  
**Estado:** Planejado — 0 de 5 etapas concluídas (`0/15` itens). As caixas (`- [ ]`) só devem ser marcadas após execução e verificação efetiva do critério de aceite correspondente.

Este documento organiza, por ordem de retorno e dependência, as ações recomendadas após a revisão técnica do repositório. Todas as execuções devem seguir [PROJECT_RULES.md](../../PROJECT_RULES.md) (em especial as seções 1, 2, 4, 5, 6, 6.1, 9, 10 e 15) e o catálogo operacional de especialistas em [CODEX_SPECIALISTS.md](./CODEX_SPECIALISTS.md).

## Ordem de execução

| Etapa | Foco | Esforço estimado | Dependências | Condição de saída |
| --- | --- | --- | --- | --- |
| **Etapa 1** | Rede de segurança (Testes e CI) | 1–2 dias | Nenhuma | `npm run test:all` verde localmente e no CI, 0 testes falhando e 0 testes órfãos |
| **Etapa 2** | Correção de cálculos e fronteiras normativas | 2 dias | Etapa 1 | Consistência entre motor, abate-teto, deduções, benefícios e holerite comprovada por testes |
| **Etapa 3** | Integridade de vigências no banco e segurança de consultas | 1–2 dias | Etapa 1 | Filtro PostgREST seguro, índice único parcial `WHERE valid_to IS NULL`, guardas SQL nas RPCs de versionamento e DDL base reproduzível |
| **Etapa 4** | Remoção de fontes concorrentes, código morto e alinhamento documental | 1–2 dias | Etapas 1 e 3 | Zero fallbacks normativos hardcoded ou arquivos órfãos em `src/` e `PROJECT_RULES.md` alinhado ao código |
| **Etapa 5** | Escalabilidade (banco/rede/UI) e simplificação do estado/motor | 3–5 dias | Etapas 1 a 4 | Listagens leves/paginadas, cálculo sem duplicação interna no motor, dependências automáticas em `useCalculatorResults` e `tsconfig` estrito em `src/services/**` |

---

## Etapa 1 — Rede de segurança: testes unificados e CI

Restaura a confiança da suíte automatizada antes de alterar regras de cálculo, banco ou arquitetura.

### 01 · Reparar os 3 testes quebrados em `main` — Crítica

- **Localização:** `tests/occupationalPayCard.test.tsx` (`npm run test:occupational-pay`, linhas 58 e 82), `scripts/test-overtime-federal.mjs` e `scripts/test-calculator-accordion.mjs` (`tests/calculatorAccordion.test.tsx:150`).
- [ ] Diagnosticar a causa raiz de cada falha (`test:occupational-pay`, `test-overtime-federal.mjs` e `test-calculator-accordion.mjs`) confrontando o comportamento atual com a regra canônica aplicável em `src/docs/regras/` e `PROJECT_RULES.md`.
- [ ] Corrigir o código de produção (quando houver regressão real) ou atualizar a asserção do teste (quando o texto/estrutura homologada tiver evoluído), preservando a cobertura funcional.

**Aceite:** `npm run test:occupational-pay`, `node scripts/test-overtime-federal.mjs` e `node scripts/test-calculator-accordion.mjs` retornam código de saída `0`.  
**Cuidados / Recuperação:** Não relaxar asserções para forçar passagem verde em caso de divergência normativa; se houver dúvida de regra, consultar `/admin/normas` e a página canônica do módulo antes de ajustar.

### 02 · Integrar teste órfão de adicional noturno e criar `test:all` no CI — Crítica

- **Localização:** `tests/nightShift.test.ts` (declarado em `src/docs/modulos/adicional_noturno.json`), `package.json`, `.github/workflows/calculator_modules.yml` e `scripts/validate-calculator-modules.mjs` (linha 166).
- [ ] Criar runner em `scripts/` para `tests/nightShift.test.ts` e registrá-lo em `package.json` (ex.: `test:night-shift`).
- [ ] Registrar em `package.json` os scripts existentes ainda ausentes (`test-overtime-federal.mjs`, `test-substitution.mjs`, `test-calculator-accordion.mjs`, `test-pension-selection-retro.mjs`, `test-preset-gross-summary.mjs`).
- [ ] Adicionar script agregador `npm run test:all` executando toda a suíte determinística que não depende de banco remoto ou credenciais externas.
- [ ] Incluir `npm run test:all` em workflow obrigatório de Pull Request e push para `main` no GitHub Actions (`.github/workflows/`).
- [ ] Estender `scripts/validate-calculator-modules.mjs` para exigir que todo arquivo declarado em `tests` esteja vinculado a um script executável em `package.json` (evitando novos testes órfãos).

**Aceite:** `npm run validate:calculator-modules` e `npm run test:all` passam com código `0`, executando os 63 arquivos em `tests/` (incluindo `tests/nightShift.test.ts`).  
**Cuidados / Recuperação:** Manter fora de `test:all` os validadores dependentes de ambiente remoto (`validate:deploy`, `validate:ir-ea-live`, `validate:pension-homologation`), mantendo-os explícitos em scripts próprios.

---

## Etapa 2 — Correção de cálculos, vigências e consistência motor × exibição

Com a suíte automatizada cobrindo regressões, corrigir os desvios identificados no motor de cálculo.

### 03 · Integrar Adicional Noturno no abate-teto e no saldo de IR mensal — Alta

- **Localização:** `src/services/agency/engine/AgencyCalculationEngine.ts` (linha 146), `src/services/agency/engine/modules/abateTetoCalculations.ts` (linhas 34–84) e `src/services/agency/engine/modules/deductionsCalculations.ts` (linha 310).
- [ ] Consultar **Normas e vigências** (`/admin/normas`) e [TETO_REMUNERATORIO.md](../docs/regras/TETO_REMUNERATORIO.md) / [ADICIONAL_NOTURNO.md](../docs/regras/ADICIONAL_NOTURNO.md) antes da edição (§6.1 de `PROJECT_RULES.md`).
- [ ] Passar `nightShift.total` de `AgencyCalculationEngine.calculateTotal` para `calculateAbateTeto`, sinalizando `out_of_scope` quando `nightShift.total > 0` até eventual homologação na matriz de teto (mesmo tratamento conservador aplicado a `overtimeAmount > 0`).
- [ ] Incluir `nightShiftIrMensal` na dedução de `monthlyTaxBalance` em `deductionsCalculations.ts:310` (`irMensal - overtimeIrMensal - nightShiftIrMensal - substitutionIrMensal`).
- [ ] Registrar impacto e atos normativos aplicáveis no `CHANGELOG.md`.

**Aceite:** Testes em `tests/abateTeto.test.ts` (folha com `nightShiftEntries` e piloto ativo) e `tests/nightShift.test.ts` (combinação de adicional noturno + GECC/adicional ocupacional no IR mensal) passam com código `0`.  
**Cuidados / Recuperação:** Não incluir adicional noturno automaticamente na base mensal do teto sem enquadramento e fonte homologados em `abate_teto_rules`.

### 04 · Eliminar divergência de GAE/GAS customizada entre bruto, PSS/Funpresp e IRRF — Alta

- **Localização:** `src/services/agency/engine/modules/baseCalculations.ts` (`resolveGratificationValue`, linhas 137–185), `pensionContext.ts` (linhas 52–53), `deductionsCalculations.ts` (linhas 51–54 e 223), `overtimeCalculations.ts` (linhas 108–111) e `nightShiftCalculations.ts` (linhas 100–103).
- [ ] Reaproveitar `baseComponents` calculado por `calculateBaseComponents(params)` (que usa `resolveGratificationValue`) em `pensionContext.ts`, `deductionsCalculations.ts`, `overtimeCalculations.ts` e `nightShiftCalculations.ts`, eliminando o recálculo simplificado `vencimento * rules.specificGratificationRate`.
- [ ] Conferir se a incidência de `incidirPSSGrat` e `buildComplementaryBase` mantém comportamento idêntico para casos padrão e passa a refletir corretamente a composição personalizada nos casos customizados.

**Aceite:** Teste dedicado em `tests/gratificationIsolation.test.ts` confirmando que alterar a composição da GAE/GAS reflete de forma consistente no bruto, no IRRF, no PSS (quando `incidirPSSGrat = true`), na hora extra e no adicional noturno.  
**Cuidados / Recuperação:** Validar antes com testes de regressão da Funpresp (`npm run test:pension`) para garantir que a base complementar não mude indevidamente em cenários padrão.

### 05 · Corrigir tratamento de zero em benefícios e alinhar arredondamento motor × holerite — Alta

- **Localização:** `src/services/agency/engine/modules/benefitsCalculations.ts` (linhas 37–48), `baseCalculations.ts` (linhas 94–102), `remunerationModel.ts` (linha 139), `deductionsCalculations.ts` (linhas 140–145), `payrollIncomeTax.ts` (linhas 78–85), `src/utils/calculatorResultRows.ts` (linhas 221–225) e `src/hooks/calculator/useCalculatorResults.ts` (linhas 200–211).
- [ ] Em `benefitsCalculations.ts`, substituir a verificação truthy/positiva `params.auxAlimentacao > 0` e `params.cotaPreEscolar > 0` por verificação de ausência (`!== undefined && !== null`), preservando `0` explícito sem reinjetar valores padrão da configuração.
- [ ] Documentar e alinhar a política de arredondamento em centavos entre `AgencyCalculationEngine.calculateTotal` e `buildCalculatorResultRows` / `getPayrollTotals` (inclusive `pssMensal` sem teto e `irMensal` na faixa máxima sem redutor), evitando divergência entre o `netSalary` retornado pelo motor e o líquido exibido/salvo na UI.

**Aceite:** Teste chamando `AgencyCalculationEngine.calculateTotal` com `auxAlimentacao: 0` e `cotaPreEscolar: 0` confere igualdade exata com a soma de `buildCalculatorResultRows` + `getPayrollTotals`; suíte `npm run test:all` passa sem quebras de centavo em snapshots homologados.  
**Cuidados / Recuperação:** Qualquer ajuste de arredondamento no motor exige revalidação integral contra os casos homologados em `tests/pensionHomologation.tsx` e `tests/abateTeto.test.ts` antes de consolidar.

### 06 · Unificar semântica da borda `validTo` nas tabelas de IR — Média-Alta

- **Localização:** `src/services/config/monthlyRule.ts` (linhas 17–19), `src/services/agency/engine/modules/irEaCalculations.ts` (linhas 76–77), `src/services/agency/engine/payrollIncomeTax.ts` (linha 29), `src/services/agency/engine/modules/deductionsCalculations.ts` (linha 69) e `supabase/migrations/20261106_version_ir_ea_tables.sql` (linha 33).
- [ ] Padronizar a interpretação de `validTo` para **inclusivo** (`<=`, conforme já armazenado no banco — ex.: `"2025-04-30"` — e implementado em `monthlyRule.ts`) em `irEaCalculations.ts`, `payrollIncomeTax.ts` e `deductionsCalculations.ts` (preferencialmente reutilizando um único helper de vigência).
- [ ] Verificar todas as entradas de `ir_deduction` em `supabase/migrations/` e no painel `/admin/global` para confirmar que nenhuma versão usa data inicial do mês seguinte como `valid_to` exclusivo.

**Aceite:** Testes em `tests/irEaProgressive.test.ts` e `tests/irEaConfig.test.ts` cobrindo data exata de início (`valid_from`) e fim (`valid_to`) passando com código `0`.  
**Cuidados / Recuperação:** Conferir o conteúdo vivo de `global_config.ir_deduction` antes de aplicar em produção para evitar sobreposição de datas entre duas tabelas consecutivas.

---

## Etapa 3 — Integridade de vigências no banco, schema e segurança de consultas

As migrations devem ser idempotentes, ensaiadas em ambiente isolado/PGlite e acompanhadas de plano de rollback.

### 07 · Sanitizar filtro `.or()` na busca de holerites — Alta

- **Localização:** `src/services/user/payslipService.ts` (linhas 83–86).
- [ ] Eliminar a interpolação crua de `term` em `query.or(\`title.ilike.%${term}%,...\`)`, escapando caracteres reservados da gramática PostgREST (`,`, `(`, `)`, `*`, `%`, `_`, `\`) com encapsulamento seguro ou migrando a busca filtrada para uma função SQL parametrizada (`search_my_payslips`) respeitando `auth.uid()` e `is_active_beta_user()`.

**Aceite:** Busca em `/minha-area/holerites` e teste unitário em `tests/calculatorState.test.ts` (ou novo teste de `payslipService`) com termos contendo `,`, `(`, `)`, `*`, `%` e `R$ 1.200,00` executam sem erro HTTP 400 nem alteração de predicado lógico.  
**Cuidados / Recuperação:** Caso opte por RPC, aplicar `REVOKE ALL ... FROM PUBLIC, anon, authenticated` + `GRANT EXECUTE ... TO authenticated` no padrão das migrations P1.

### 08 · Blindar unicidade de versões ativas e RPCs de versionamento no Postgres — Alta

- **Localização:** `supabase/migrations/20261207230000_p1_security_hardening_auth_rls_and_rpcs.sql` (linhas 536–629), `src/services/admin/AdminService.ts` (linhas 108–131 e 196–231) e `src/services/config/ConfigService.ts` (linhas 91–150).
- [ ] Criar migration em `supabase/migrations/` adicionando índices parciais únicos:
  - `uq_global_config_active_key` em `public.global_config (config_key) WHERE valid_to IS NULL`
  - `uq_power_config_active_key` em `public.power_config (power_name, config_key) WHERE valid_to IS NULL`
- [ ] Atualizar `public.admin_version_global_config` e `public.admin_version_power_config` para travar a linha anterior com `FOR UPDATE`, exigir `v_previous.valid_to IS NULL` e validar `p_valid_from > v_previous.valid_from`.
- [ ] Estender `AdminService.versionGlobalConfig` para validar datas e preservação de chaves históricas também para `ir_deduction`, `pss_tables` e `rgps_tables`.

**Aceite:** Ensaio automatizado em `@electric-sql/pglite` (ou banco de homologação) comprovando que tentar versionar registro já encerrado ou inserir segunda versão com `valid_to IS NULL` falha com erro controlado.  
**Cuidados / Recuperação:** Antes de criar o índice único em produção, executar consulta de verificação garantindo que não existem duplicidades ativas atuais em `global_config` ou `power_config`.

### 09 · Reconstituir DDL base de `*_config` em `supabase/migrations/` — Média-Alta

- **Localização:** `supabase/archive/MANUAL_MIGRATE.sql` (linhas 21–52) e `supabase/migrations/`.
- [ ] Extrair apenas o DDL idempotente (`CREATE TABLE IF NOT EXISTS` e constraints de `global_config`, `power_config`, `org_config`, além de `site_settings`/`admin_allowlist`/`signup_allowlist` se dependentes) para uma migration base ordenada em `supabase/migrations/`, sem recriar as políticas inseguras de desenvolvimento (`USING (true)` para `INSERT`/`UPDATE`) que existiam em `MANUAL_MIGRATE.sql`.

**Aceite:** Aplicação sequencial de todas as migrations de `supabase/migrations/` em uma instância limpa de `@electric-sql/pglite` (ou Postgres local) conclui sem erro de tabela inexistente.  
**Cuidados / Recuperação:** Garantir que `CREATE TABLE IF NOT EXISTS` e criação condicional de constraints sejam 100% no-op no banco de produção já existente.

---

## Etapa 4 — Remoção de fontes concorrentes, código morto e alinhamento documental

Reduz o custo de entendimento para pessoas e IAs e elimina desvios silenciosos frente às regras do projeto.

### 10 · Remover fallbacks normativos hardcoded e regra de negócio na UI — Média-Alta

- **Localização:** `src/services/config/transitionalOrgFallback.ts`, `src/services/config/ConfigService.ts` (linhas 173–223), `src/services/config/mapEffectiveConfig.ts` (linhas 89–100 e 177–180), `src/components/Calculator/GlobalSettings.tsx` (linhas 243–273), `src/services/config/orgCapabilities.ts` (linhas 41–42) e `src/hooks/calculator/useCalculatorConfig.ts` (linha 36).
- [ ] Verificar no banco de produção/homologação se `org_config` de `jmu` e `cjf` já contém integralmente `transport_indemnity`, `gaacta_rules`, `dailies_rules` e `org_capabilities`, e `global_config.ir_deduction` já contém `2025_jan` (aplicado na migration `20261106`).
- [ ] Remover `src/services/config/transitionalOrgFallback.ts` e o bloco de injeção em `ConfigService.ts:173-223`, mantendo apenas o tratamento explícito de `ConfigNotFoundError` / `ConfigLoadError`.
- [ ] Remover de `mapEffectiveConfig.ts:89-100` o default por data `Veto nº 45/2025` (`entry.date >= '2027-01-01'`) e o patch transitório de `2025_jan` (linhas 177–180), exigindo marcação explícita no JSONB do poder/órgão.
- [ ] Extrair o cálculo proporcional de auxílio-alimentação na transição de mês (`GlobalSettings.tsx:243-273`) para `benefitsCalculations.ts` (ou função pura compartilhada do motor), mantendo a UI restrita à apresentação/seleção.
- [ ] Revisar os fallbacks por slug (`isJmuLegacySlug`, `isCjfLegacySlug`) em `orgCapabilities.ts` e o alias `stm` → `jmu` em `useCalculatorConfig.ts` conforme §2.0.3 de `PROJECT_RULES.md`.

**Aceite:** `npm run typecheck`, `npm run test:all` e `npm run catalog:validate` passam; simulação de cronograma para `2027-01-01` em poder não-PJU não exibe `Veto nº 45/2025`.  
**Cuidados / Recuperação:** Executar a remoção de `transitionalOrgFallback.ts` somente após confirmar que todos os ambientes ativos têm as migrations equivalentes aplicadas.

### 11 · Limpar arquivos órfãos e alinhar `PROJECT_RULES.md` ao código — Média

- **Localização:** `src/pages/Calculator_NEW.tsx`, `src/components/Calculator/{IncomeSection,DeductionsSection,ExtraRubrics}.tsx`, `src/pages/Admin/Agencies/AgencyList.tsx`, `src/components/{ProtectedRoute,AdPlaceholder,Card,Accordion,Inputs}.tsx`, `src/database/migrations/001_create_agency_schema.sql`, `src/types/initialState.ts` (linha 21) e `PROJECT_RULES.md` (§4.0, §4.8, §5.1 e §8).
- [ ] Confirmar por busca estática e grafo de build ausência de referências e remover os 11 arquivos órfãos listados (ou mover o SQL histórico `001_create_agency_schema.sql` para `supabase/archive/`).
- [ ] Alterar `INITIAL_STATE.lotacao` em `src/types/initialState.ts:21` de `'Xa AUD Xa CJM'` para `''` (ou valor genérico neutro).
- [ ] Atualizar `PROJECT_RULES.md` (atualizando também o campo `Atualizado em:` conforme §8):
  - §4.0: listar as **12 etapas** atuais de `calculatorSections.ts` (incluindo `Gratificações e licenças específicas`);
  - §4.8: alinhar os nomes das categorias aos definidos em `PRESET_CATEGORIES` (`Trabalho`, `Férias e 13º`, `Indenizações e viagens`, `Descontos`);
  - §5.1: incluir `/admin/hub`, `/admin/manual`, `/admin/normas` e `/admin/users`.

**Aceite:** `npm run typecheck`, `npm run build`, `npm run audit`, `npm run validate:calculator-modules` e `npm run test:all` passam com código `0`.  
**Cuidados / Recuperação:** Caso algum script ou teste externo importe qualquer componente legado removido, o `build`/`test:all` detectará imediatamente antes do merge.

---

## Etapa 5 — Escalabilidade (banco/rede/UI) e simplificação do estado/motor

Prepara o sistema para a ativação progressiva dos 102 órgãos `coming_soon`, crescimento do número de holerites por usuário e evolução contínua de regras.

### 12 · Reduzir payload de listagens e paralelizar carregamento de configuração — Média

- **Localização:** `src/services/user/payslipService.ts` (linhas 51–97), `src/pages/UserPayslipsPage.tsx` (linhas 48–55 e 119–165), `src/services/config/ConfigService.ts` (linhas 73–74), `src/services/admin/AdminService.ts` (linhas 56–67, 133–145 e 233–244), `src/services/admin/UserAdminService.ts` (linhas 54–60 e 99–105) e `src/services/admin/normativeCatalog.ts` (linhas 3–9 e 122–175).
- [ ] Em `payslipService.listPayslips`, projetar apenas as colunas de resumo (`id, title, agency_slug, agency_name, month_ref, year_ref, notes, tags, liquido, total_bruto, total_descontos, updated_at`) e buscar o snapshot completo via `getPayslipById(id)` sob demanda em `UserPayslipsPage.tsx` ao acionar Exportar ou Duplicar; corrigir `yearOptions` para não depender apenas da página atual.
- [ ] Paralelizar `fetchGlobalConfig()` e `fetchPowerConfig(orgConfig.power_name)` com `Promise.all` em `ConfigService.getEffectiveConfig`.
- [ ] Paginar/projetar `AdminService.listOrgConfigs()` (reutilizando `listOrgConfigSummaries()` na listagem e carregando `configuration` apenas no editor) e paginar `UserAdminService.listUsers()` / `listSignupAllowlist()` conforme o crescimento de contas.
- [ ] Indexar atos por `id` (`actsById = new Map(...)`) em `normativeCatalog.filterCatalog` (eliminando `acts.find(...)` dentro de loops aninhados) e generalizar `organs` / `FEDERAL_ORG_SCOPES` para suportar novos órgãos/esferas sem lista fixa.

**Aceite:** Redução mensurável do payload JSON em `/minha-area/holerites` e `/admin/org` (sem tráfego de `calculator_state`, `result_rows` ou `org_config.configuration` na listagem); benchmark local de `filterCatalog` com 1.000 atos abaixo de 50 ms.  
**Cuidados / Recuperação:** Garantir que a exportação direta da tabela em `UserPayslipsPage` trate estado de carregamento e erro caso `getPayslipById` falhe.

### 13 · Eliminar recálculos redundantes no motor e no render da calculadora — Média

- **Localização:** `src/services/agency/engine/AgencyCalculationEngine.ts` (linhas 111–187), `src/services/agency/engine/modules/{abateTetoCalculations,deductionsCalculations,pensionContext,overtimeCalculations,nightShiftCalculations}.ts`, `src/utils/calculations.ts` (`getTablesForPeriod`), `src/components/Calculator/DynamicPayrollForm.tsx` (linhas 84–96) e `src/pages/Calculator.tsx` (linhas 300–367).
- [ ] Dentro de `AgencyCalculationEngine.calculateTotal`, calcular `baseComponents`, `overtime`, `nightShift`, `substitution` e `gecc` uma única vez por execução e injetar os resultados resolvidos como contexto interno para `calculateAbateTeto` e `calculateDeductions`.
- [ ] Unificar `getTablesForPeriod` (`src/utils/calculations.ts`) com o cache `WeakMap` de `getPeriodData` (`baseCalculations.ts`).
- [ ] Memoizar `currentTables` e `pensionParams` em `DynamicPayrollForm.tsx` e passar o `orgSlug` efetivo (em vez de `''`) para `mapStateToAgencyParams` na linha 93.
- [ ] Avaliar desmontagem/renderização condicional das etapas ocultas em `Calculator.tsx` (garantindo preservação de estado e de links/foco da busca interna `CalculatorSearch`).

**Aceite:** Teste unitário no motor verificando que `calculateTotal` executa no máximo 1 vez cada sub-cálculo por rodada e mantém resultados idênticos aos atuais; navegação entre etapas da UI preserva foco e busca.  
**Cuidados / Recuperação:** Manter retrocompatibilidade das assinaturas públicas de `calculateDeductions` e `calculateAbateTeto` (parâmetros opcionais de contexto) para não quebrar testes unitários que chamam módulos diretamente.

### 14 · Desacoplar gatilho de recálculo, unificar `applyCalculatorPatch` e adotar TypeScript estrito — Média

- **Localização:** `src/hooks/calculator/useCalculatorState.ts` (linhas 53–59), `src/hooks/calculator/useCalculatorResults.ts` (linhas 34–84), `src/types/calculatorState.ts` e `tsconfig.json`.
- [ ] Em `useCalculatorState.ts`, fazer `update` reutilizar `applyCalculatorPatch(prev, { [field]: value })` para garantir comportamento idêntico ao de `updateMany` ao alterar regime/participação previdenciária.
- [ ] Separar explicitamente campos de entrada vs outputs derivados (ou derivar o `inputToken` de `useCalculatorResults` automaticamente a partir do recorte de entrada usado por `stateToParams`, excluindo campos puramente de impressão como `nome`, `lotacao`, `observacoes`, `dadosBancarios`), eliminando a lista manual de ~130 dependências.
- [ ] Criar `tsconfig.strict.json` (`strict: true`, `noImplicitAny: true`, `strictNullChecks: true`) cobrindo inicialmente `src/services/agency/**` e `src/services/config/**` e adicioná-lo ao passo de `typecheck` no CI, expandindo depois para `src/hooks/**` e `src/utils/**`.

**Aceite:** `npx tsc -p tsconfig.strict.json --noEmit` passa com código `0`; teste automatizado garante que `update` e `updateMany` aplicam as mesmas invariantes em `pensionRetroEntries` e que qualquer campo consumido por `mapStateToAgencyParams` dispara recálculo.  
**Cuidados / Recuperação:** Introduzir o modo estrito por diretórios (`tsconfig.strict.json`) evita bloquear entregas enquanto a UI legada é tipada gradualmente.

### 15 · Medições operacionais antes da abertura do beta e ativação em massa de órgãos — Média

- **Localização:** ambiente Supabase (homologação/produção) e profiler do navegador.
- [ ] Medir o tamanho real em bytes (`pg_column_size`) de `org_config.configuration`, `user_payslips.calculator_state` e `user_payslips.result_rows` no Supabase para dimensionar paginação e limites de payload.
- [ ] Executar `EXPLAIN (ANALYZE, BUFFERS)` nas queries de `user_payslips` (incluindo avaliação da RLS `is_active_beta_user()`) e `public_org_catalog` com massa sintética representativa.
- [ ] Medir com `performance.now()` / React DevTools Profiler o tempo de resposta da calculadora em dispositivo móvel de entrada usando uma simulação completa (10+ rubricas, horas extras, adicional noturno, abate-teto e retroativos).

**Aceite:** Relatório de medições registrado com tempos de query, plano de índices confirmando uso de índice em `user_payslips` e tempo de recálculo em UI dentro de orçamento aceitável de interatividade antes da abertura do beta público.  
**Cuidados / Recuperação:** Nunca rodar testes de carga ou dados reais com PII em ambiente público; utilizar massa sintética em homologação para ensaios destrutivos.

---

## Política de execução e encerramento

1. Executar na ordem **Etapa 1 → (Etapa 2 e Etapa 3) → Etapa 4 → Etapa 5**, sem pular a Etapa 1.
2. Toda alteração de regra de cálculo ou vigência nas Etapas 2 e 3 exige consulta prévia a `/admin/normas` (§6.1), revisão pelo especialista de cálculo/regras (`CODEX_SPECIALISTS.md`) e registro no `CHANGELOG.md` (§1.6).
3. Ao final de cada entrega, garantir `npm run typecheck`, `npm run validate:calculator-modules`, `npm run catalog:validate`, `npm run security:scan`, `npm run audit` e `npm run test:all` verdes, além da sincronização automática com `origin/main` (§15).
