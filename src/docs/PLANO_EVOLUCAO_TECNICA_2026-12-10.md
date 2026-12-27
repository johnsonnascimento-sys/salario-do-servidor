# Plano de evolução técnica por etapas — Salário do Servidor

**Data:** 10/12/2026  
**Baseline de código:** commit `7e0f533` (`refactor(normas): consolidar trfs em cjf e separar escopo global e federal`)  
**Revisão do plano:** revisão pós-auditoria Codex sobre o commit `0e4dbc2`  
**Estado:** 5 de 5 etapas e 17 de 17 itens concluídos. O aceite do Item 15 está registrado na [repetição da Coleta 2](ITEM15_ACEITE.md). A exceção operacional do Item 02 segue aplicável.

Este documento organiza, por ordem de retorno e dependência, as ações recomendadas após a revisão técnica do repositório. Todas as execuções devem seguir [PROJECT_RULES.md](../../PROJECT_RULES.md) (em especial as seções 1, 2, 4, 5, 6, 6.1, 9, 10 e 15) e o catálogo operacional de especialistas em [CODEX_SPECIALISTS.md](./CODEX_SPECIALISTS.md).

> **Nota sobre prazos:** Os esforços abaixo são **estimativas provisórias** até a realização do primeiro ensaio das migrations em ambiente limpo (Etapa 3) e dos casos de arredondamento ponta a ponta (Etapa 2).

## Ordem de execução

| Etapa | Foco | Estimativa provisória | Dependências | Condição de saída |
| --- | --- | --- | --- | --- |
| **Etapa 1** | Rede de segurança (Testes e CI) | 1–2 dias | Nenhuma | Os 10 casos quebrados classificados e resolvidos; workflows migrados de Node 20 (EOL) para **Node 24 LTS**; `npm run test:all` comprovando execução dos 63 arquivos de `tests/` localmente e no CI (**Node 24 LTS**); 0 testes órfãos |
| **Etapa 2** | Correção de cálculos, benefícios, arredondamento e vigências | 2–3 dias *(recalibrar após ensaio de arredondamento)* | Etapa 1 | IR mensal conciliado em centavos; `out_of_scope` do abate-teto validado; contrato de zero/padrão/legado definido para benefícios; arredondamento conciliado (motor → UI → holerite salvo → exportações); borda `validTo` unificada |
| **Etapa 3** | Ambiente limpo de banco, integridade de vigências e segurança de consultas | 1,5–2,5 dias *(recalibrar após 1º ensaio das migrations)* | Etapa 1 | Instalação limpa de `supabase/migrations/` em ambiente com `auth.*`, `storage.*`, roles, `pgcrypto` e `public.courts` tratados; unicidade e guardas transacionais nas RPCs de versionamento comprovadas em 2 sessões independentes (Supabase local/Postgres compatível); busca de holerites protegida (com teste de isolamento e beta se virar RPC) |
| **Etapa 4** | Remoção de fontes concorrentes, código morto e alinhamento documental | 1–2 dias | Etapas 1 e 3 + conferência do banco vivo | Zero fallbacks normativos hardcoded ou arquivos órfãos em `src/` e `PROJECT_RULES.md` sincronizado |
| **Etapa 5** | Desempenho (medição antes/depois), escalabilidade e estado | 3–5 dias | Etapa 1 (para item 16); Etapas 1 a 4 (para itens 13–15 e 17) | Coleta 1 (baseline) medida após a Etapa 4 e Coleta 2 repetida após os itens 14, 15 e 17 nas mesmas condições; listagens leves/paginadas; motor sem recálculos duplicados; `update`/`updateMany` unificados; `useCalculatorResults` sem deps manuais; `tsconfig.strict.json` em `src/services/**` |

## Decisões dependentes de consulta externa

| Decisão em aberto | Onde impacta | Fonte obrigatória antes de executar |
| --- | --- | --- |
| Enquadramento definitivo do adicional noturno para futura inclusão na matriz do teto. Até a homologação, aplica-se o tratamento fora do recorte do Item 03. | Ampliação futura do piloto | Catálogo **Normas e vigências** (`/admin/normas`) e documentação do órgão pagador |
| Valores efetivos de `valid_to` em `global_config.ir_deduction` e confirmação de ausência de duplicidades `valid_to IS NULL` em `global_config`/`power_config` | Etapa 2 — Item 07; Etapa 3 — Item 09 | Banco de homologação / produção |
| Confirmação de que `org_config` de `jmu` e `cjf` contém integralmente `transport_indemnity`, `gaacta_rules`, `dailies_rules` e `org_capabilities` antes da remoção de `transitionalOrgFallback.ts` | Etapa 4 — Item 11 | Banco de homologação / produção |
| Planos de execução (`EXPLAIN (ANALYZE, BUFFERS)`) e tamanho real (`pg_column_size`) com massa sintética equivalente | Etapa 5 — Item 13 | Banco de homologação |

---

## Etapa 1 — Rede de segurança: testes unificados e CI

Restaura a confiança da suíte automatizada e atualiza o alvo oficial de execução do CI para **Node 24 LTS** (substituindo o Node 20, que atingiu EOL em 30/04/2026 e foi descontinuado na Vercel em 01/10/2026) antes de alterar regras de cálculo, banco ou arquitetura.

### 01 · Diagnosticar, classificar e reparar os 10 casos com falha nos 3 comandos em `main` — Crítica

- **Diagnóstico inicial:** Os 3 comandos abaixo falharam localmente tanto em **Node 20** (versão ainda declarada nos workflows atuais desatualizados) quanto em **Node 26** (`v26.13.0`), totalizando **10 casos com falha**:
  1. `npm run test:occupational-pay` (**7 casos**):
     - **5 casos** em `tests/occupationalPay.test.ts`: *vencimento C13 por competência limita a origem e é a base do CJ exclusivo*; *IR mensal inicial e exclusão documentada preservam bruto e PSS*; *RRA usa os meses documentados, preserva bruto e não duplica competência de HE*; *bloqueia duplicidade, incidências sem informação e excesso misto; preserva snapshots antigos*; *resultado oficial invalida a pendência e concilia crédito, IR e total*.
     - **2 casos** em `tests/occupationalPayCard.test.tsx`: *card começa com IR mensal e usa as três opções da tributação sem alterar a base* (linha 31/58); *card CJ sem vínculo mostra referência C13 e dispensa vencimento digitado* (linha 49/82).
  2. `node scripts/test-overtime-federal.mjs` (**1 caso**): *HE: exibe opção noturna, alerta informativo do Art. 52 e campos noturnos durante substituição no CJF, mas oculta na JMU* (texto esperado do aviso diverge do renderizado).
  3. `node scripts/test-calculator-accordion.mjs` (**2 casos**): *duas substituições mantêm identificadores únicos para todas as funções* (`tests/calculatorAccordion.test.tsx:57`) e *recebimento automático de férias pode ser alternado pelo teclado* (`tests/calculatorAccordion.test.tsx:70`, `role="checkbox"` não encontrado).
- **Ações:**
  - [x] Antes de editar código ou teste, registrar para **cada um dos 10 casos** sua classificação explícita: **(a) regressão no código de produção**, **(b) dados/fixtures de teste desatualizados** ou **(c) asserção que precisa acompanhar uma mudança funcional/UI já aprovada**.
  - [x] Corrigir o código de produção nos casos classificados como **(a)** e atualizar fixtures/asserções somente nos casos comprovadamente classificados como **(b)** ou **(c)**, mantendo a cobertura original.

**Aceite:** Documento/PR registra a classificação de todos os 10 casos; `npm run test:occupational-pay`, `node scripts/test-overtime-federal.mjs` e `node scripts/test-calculator-accordion.mjs` executam com código `0` em **Node 24 LTS** sem desabilitar ou enfraquecer asserções sem justificativa.  
**Cuidados / Recuperação:** Em caso de dúvida sobre texto normativo (ex.: aviso do Art. 52 da Res. CJF nº 4/2008) ou comportamento de card, conferir primeiro a página canônica em `src/docs/regras/` e `PROJECT_RULES.md`.

#### Registro de progresso — Item 01

Revisão de `fa03976`. Os três comandos de aceite passaram em Node `v24.24.0` (13, 23 e 6 testes, respectivamente). A classificação abaixo registra os efeitos dos fixtures e das mudanças de interface em cada caso.

| Caso | Classe | Evidência e cobertura |
| --- | --- | --- |
| Base C13 e limite de origem | b | Fixture legado agora ativa o fallback e gera a chave de confirmação RGPS a partir das entradas normalizadas. Preserva valores e invalidação da confirmação. |
| IR mensal e exclusão documentada | b | A lista vazia do estado inicial ocultava a entrada legada. O teste cobre diferenças de IR e líquido, base e PSS. |
| RRA com horas extras | b | O fixture ativa a entrada legada. O teste conserva os valores, o número de meses únicos e o retorno à tributação mensal no mesmo ano. |
| Duplicidade, incidências, excesso e snapshots | b | O mesmo fixture compartilhado ativa a entrada legada. As expectativas de pendência e de preservação de snapshots foram mantidas. |
| Pendência e conciliação do resultado oficial | b | O fixture do hook ativa explicitamente o lançamento legado e conserva a transição de pendente para pronto, a conferência em centavos e a rejeição da tabela vencida. |
| Três opções de IR no card | c | O vencimento passou a vir dos Dados Básicos (`811b0e9`). O teste exige o controle de competência de RRA, sua data máxima e a preservação da base legada ao trocar de tributação. |
| Referência C13 no card de CJ | c | A referência foi movida para o resumo (`5af9c55`). O teste monta o card completo e confere o rótulo e o valor configurado por competência. |
| Aviso de HE noturna | c | A redação visível mudou. A asserção confere o aviso e o teste mantém as verificações de campos e de comportamento entre CJF e JMU. |
| IDs de duas substituições | b | Os fixtures declaram as funções selecionadas para montar os campos. O teste confere unicidade e a associação dos rótulos. |
| Recebimento antecipado de férias | c | O controle passou a ser um checkbox nativo. O teste confere o estado inicial e a atualização pela mudança de valor. |

### 02 · Migrar CI para Node 24 LTS, integrar teste órfão de adicional noturno e criar `test:all` auditável — Crítica

- **Localização:** `tests/nightShift.test.ts` (declarado em `src/docs/modulos/adicional_noturno.json`), `package.json`, `.github/workflows/calculator_modules.yml`, `.github/workflows/security_checks.yml` e `scripts/validate-calculator-modules.mjs` (linha 166).
- [x] Atualizar `.github/workflows/calculator_modules.yml` e `.github/workflows/security_checks.yml` de `node-version: '20'` (EOL em 30/04/2026) para **Node 24 LTS** (`node-version: '24'`), atualizando também `actions/checkout` e `actions/setup-node` para versões compatíveis com o runtime Node 24.
- [x] Declarar `"engines": { "node": "24.x" }` (ou versão LTS confirmada na Vercel) e atualizar `@types/node` em `package.json`.
- [x] Criar runner em `scripts/` para `tests/nightShift.test.ts` e registrá-lo em `package.json` (ex.: `test:night-shift`).
- [x] Registrar em `package.json` os scripts existentes ainda ausentes (`test-overtime-federal.mjs`, `test-substitution.mjs`, `test-calculator-accordion.mjs`, `test-pension-selection-retro.mjs`, `test-preset-gross-summary.mjs`).
- [x] Adicionar o script `npm run test:all` executando toda a suíte determinística sem dependência de banco remoto e emitindo um resumo auditável dos arquivos executados.
- [x] Incluir `npm run test:all` no workflow de PR e push para `main` no GitHub Actions (**Node 24 LTS**). Desde 27/12/2026, só no PR (ver o registro abaixo).
- [x] Adotar o fluxo de pull request para `main`, com merge condicionado à aprovação da checagem **Padrão dos módulos da calculadora**, conforme a exceção aprovada pelo mantenedor.
- [x] Estender `scripts/validate-calculator-modules.mjs` para exigir que todo arquivo declarado em `tests` esteja vinculado a um script executável registrado em `package.json`.

**Aceite:** `npm run validate:calculator-modules` e `npm run test:all` passam com código `0` em **Node 24 LTS** (local e GitHub Actions), **comprovando por inventário automatizado que todos os 63 arquivos `.test.ts`/`.test.tsx` presentes em `tests/` foram efetivamente executados** (incluindo `tests/nightShift.test.ts`), e workflows não referenciam mais Node 20.  
**Cuidados / Recuperação:** Manter fora de `test:all` os validadores dependentes de credenciais/ambiente remoto (`validate:deploy`, `validate:ir-ea-live`, `validate:pension-homologation`), mantendo-os explícitos em scripts dedicados.

#### Registro de progresso — Item 02

Concluído. Em Node `v24.24.0`, `npm run validate:calculator-modules` passou, os 6 testes do validador passaram e `npm run test:all` comprovou a execução de 63/63 arquivos. A suíte contabiliza arquivos depois que cada runner os carrega com sucesso e falha se faltar algum. O Node alvo e seus tipos são da série 24. Em `c86c549`, o GitHub Actions aprovou [Módulos da calculadora](https://github.com/johnsonnascimento-sys/salario-do-servidor/actions/runs/48632717477) e [Security Checks](https://github.com/johnsonnascimento-sys/salario-do-servidor/actions/runs/48632717450).

**Exceção operacional aprovada em 10/12/2026.** O repositório permanece privado e no plano atual do GitHub. Toda integração em `main` deve ocorrer por pull request, somente após a checagem **Padrão dos módulos da calculadora** passar no commit atual do PR. Se houver novo commit, aguardar a aprovação da checagem para esse commit. O GitHub Actions executa a checagem e o responsável pelo merge aplica esse procedimento, pois o plano atual não oferece bloqueio automático neste repositório privado.

**Economia de minutos do Actions, aprovada em 27/12/2026.** O plano gratuito inclui 2.000 minutos por mês, e 1.800 já tinham sido usados.

- **Só no PR:** Módulos da calculadora e Security Checks não rodam mais no push para `main`. Eram cerca de 44% do gasto e repetiam a checagem do PR.
- **Supabase por alteração:** o job **Instalação e reaplicação no Supabase local** fica em `.github/workflows/supabase_baseline.yml` e só roda quando o PR altera `supabase/`, `scripts/prepare-supabase-install.mjs` ou o próprio workflow. A ausência dele nos outros PRs é esperada.
- **Cuidado:** sem a checagem na `main`, atualizar o branch com a `main` antes do merge. Os três workflows aceitam acionamento manual.

---

## Etapa 2 — Correção de cálculos, benefícios, arredondamento e vigências

Com a suíte automatizada cobrindo regressões, corrigir os desvios identificados no motor de cálculo e na fronteira com a apresentação/exportação.

### 03 · Integrar Adicional Noturno no abate-teto (`out_of_scope`) e conciliar IR mensal com parcelas concorrentes — Alta

- **Localização:** `src/services/agency/engine/AgencyCalculationEngine.ts` (linha 146), `src/services/agency/engine/modules/abateTetoCalculations.ts` (linhas 34–84) e `src/services/agency/engine/modules/deductionsCalculations.ts` (linhas 289–347, especialmente linha 310).
- [x] Consultar **Normas e vigências** (`/admin/normas`) e [TETO_REMUNERATORIO.md](./regras/TETO_REMUNERATORIO.md) / [ADICIONAL_NOTURNO.md](./regras/ADICIONAL_NOTURNO.md) antes da edição (§6.1 de `PROJECT_RULES.md`).
- [x] Passar `nightShift.total` de `AgencyCalculationEngine.calculateTotal` para `calculateAbateTeto`, retornando `status: 'out_of_scope'` no piloto ativo quando `nightShift.total > 0`.
- [x] Corrigir a distribuição do IR mensal quando **adicional noturno, horas extras, substituição, GECC e adicionais ocupacionais aparecem simultaneamente**. A atribuição separada de GECC e ocupacionais usa a diferença entre o imposto total e o imposto das demais rubricas. O motor distribui a diferença em centavos com a média das duas ordens de inclusão.
- [x] Registrar impacto e atos normativos aplicáveis no `CHANGELOG.md`.

**Aceite (abate-teto — próprio):** Em `tests/abateTeto.test.ts`, uma simulação com piloto ativo e `nightShift.total > 0` retorna `status: 'out_of_scope'`, preserva os dados informados e impede desconto/salvamento/exportação definitiva; quando `nightShiftEntries` possui total zerado (`0`), o piloto continua calculando normalmente.  
**Aceite (IR mensal — próprio):** Teste combinado com adicional noturno + horas extras + substituição + GECC + adicional ocupacional (incluindo cruzamento de faixa e aplicação do redutor de IR 2026) comprova, **além da conciliação exata em centavos entre `irMensal` total e a soma das linhas emitidas por `buildCalculatorResultRows`**, os **valores esperados individuais** de `geccMemory.irMensal`, `occupationalPayMemories[i].irMensal` e `IMPOSTO DE RENDA-EC (DEMAIS RUBRICAS)` (impedindo que um erro de atribuição entre rubricas seja mascarado pelo cálculo por diferença dessa última linha), sem valores negativos nem dupla contagem.  
**Cuidados / Recuperação:** Não incluir adicional noturno automaticamente na base mensal do teto sem enquadramento e fonte homologados em `abate_teto_rules`.

#### Registro de progresso — Item 03

Diagnóstico em `e9af4f6`. O catálogo consultado em 10/12/2026 registra os arts. 1º a 4º da Resolução CNJ nº 14/2006 no piloto de JMU e CJF desde 11/2026, sem vínculo de enquadramento homologado do adicional noturno nesse recorte. A Lei nº 15.270/2025 e a IN RFB nº 2.299/2025 estão vinculadas ao redutor desde 01/2026.

O teste de abate-teto confirma o bloqueio do resultado definitivo com adicional positivo e o retorno à apuração normal com o valor zerado. No caso combinado de novembro de 2026, com mudança da alíquota marginal de 22,5% para 27,5% e aplicação do redutor, o IR total de R$ 294,48 fecha em GECC de R$ 78,76, adicional ocupacional de R$ 160,38 e demais rubricas de R$ 55,34. Outro caso verifica que o INSS dedutível da parcela com exclusão documentada permanece na base da comparação do IR.

Validação em Node `v24.24.0`: testes focais de abate-teto, ocupacionais e GECC, typecheck, validador de módulos, catálogo, varredura de segredos e auditoria aprovados. A suíte `test:all` executou 63/63 arquivos. A revisão do especialista de cálculo confirmou a separação entre a apuração do total e sua atribuição no holerite.

### 04 · Eliminar divergência de GAE/GAS customizada entre bruto, PSS/Funpresp e IRRF — Alta

- **Localização:** `src/services/agency/engine/modules/baseCalculations.ts` (`resolveGratificationValue`, linhas 137–185), `pensionContext.ts` (linhas 52–53), `deductionsCalculations.ts` (linhas 51–54 e 223), `overtimeCalculations.ts` (linhas 108–111) e `nightShiftCalculations.ts` (linhas 100–103).
- [x] Reaproveitar `baseComponents` calculado por `calculateBaseComponents(params)` para a GAE/GAS da folha em `pensionContext.ts`, `deductionsCalculations.ts`, `overtimeCalculations.ts` e `nightShiftCalculations.ts`.
- [x] Confirmar que `incidirPSSGrat` e `buildComplementaryBase` respeitam as opções independentes de PSS e Funpresp na composição padrão e na personalizada.

**Aceite:** Teste dedicado em `tests/gratificationIsolation.test.ts` confirma que personalizar a base da GAE/GAS reflete de forma consistente no bruto, no IRRF, no PSS (quando `incidirPSSGrat = true`), na hora extra e no adicional noturno, mantendo `npm run test:pension` verde.  
**Cuidados / Recuperação:** Executar toda a suíte `test:pension*` após a mudança para garantir ausência de regressão na base complementar.

#### Registro de progresso — Item 04

Diagnóstico em `5608ac8`. O bruto já seguia `resolveGratificationValue`, enquanto a folha mensal, a previdência e os cálculos das horas ainda refaziam a gratificação sobre o vencimento básico. A correção compartilha a GAE/GAS resolvida pelo motor. A comparação de elegibilidade entre funções mantém a referência padrão em HE e substituição. As opções de PSS e Funpresp permanecem independentes.

O catálogo **Normas e vigências** foi consultado. A ficha específica da Lei nº 11.416/2006 não foi localizada. Os arts. 16, § 1º, e 17, § 1º, foram conferidos na [fonte oficial](https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/lei/l11416.htm). A correção reutiliza a composição já disponível no simulador e preserva percentuais, incidências e vigências configuradas.

Os testes do motor na competência sintética de 11/2026 conferem, para GAE e GAS, os cenários padrão, personalizado e zerado. No cenário personalizado, a gratificação é de R$ 3.150,00, o PSS e o IR mensal são de R$ 1.215,00 cada, a hora extra de R$ 911,25 e o adicional noturno de R$ 303,75. O ensaio complementar confirma a contribuição de R$ 607,75 com inclusão da gratificação na Funpresp e exclusão no RPPS. A revisão especializada foi favorável.

Validação em Node `v24.24.0`: 15 testes de gratificação, `test:pension`, `test:pension-form`, `test:pension-stage1` a `test:pension-stage3` e `test:pension-selection-retro` passaram. Os nove casos de PostgreSQL foram executados com PGlite. A suíte `test:all` executou 63/63 arquivos. Typecheck, validador de módulos, catálogo, varredura de segredos e auditoria passaram. A homologação opcional `test:pension-homologation` exige um snapshot histórico de configuração anterior à migração de 05/11/2026, indisponível nesta validação.

### 05 · Definir contrato de zero, valor padrão e legado em benefícios antes de ajustar `benefitsCalculations.ts` — Alta

- **Diagnóstico inicial:** `INITIAL_STATE` (`src/types/initialState.ts:98,102`) inicializa `auxAlimentacao: 0` e `cotaPreEscolar: 0`, e `stateToParams.ts` repassa esses zeros ao motor. Hoje `benefitsCalculations.ts:37-48` usa `> 0` como proxy de "ausente", o que impede zerar intencionalmente em chamadas diretas ao motor, mas uma troca ingênua para `??` quebraria simulações iniciais ou snapshots antigos em que `0` significava "usar padrão" ou "não preenchido".
- **Ações:**
  - [x] Definir formalmente o contrato de estado/parâmetros distinguindo os 3 casos: **(1) valor padrão automático** da configuração (modo `'auto'`), **(2) zero intencional** informado pelo usuário/chamador (modo `'manual'`) e **(3) valor de holerite/snapshot antigo** (recuperação em `hydrateCalculatorState` com as linhas salvas quando disponíveis).
  - [x] Implementar o contrato de forma coerente no formulário, no estado e snapshot, no adaptador do motor e nas linhas do holerite.

**Aceite:** Testes em `tests/calculatorState.test.ts` e novo ensaio de `benefitsCalculations` cobrindo os 3 cenários (nova simulação com valor padrão, zero intencional respeitado pelo motor e pela UI, e reabertura de snapshot antigo preservando o valor historicamente salvo) passam com código `0`.  
**Cuidados / Recuperação:** Não alterar o significado de `0` em `benefitsCalculations.ts` sem antes garantir a migração/hidratação segura de `INITIAL_STATE` e snapshots existentes.

#### Registro de progresso — Item 05

Implementação sobre `61d83c6`, incorporando os registros já publicados dos Itens 07 e 10. Campos vazios usam o padrão da competência. Digitar zero grava o modo manual e aplica R$ 0,00. Chamadas sem modo e snapshots antigos sem linhas preservam a interpretação anterior: valor positivo manual e zero automático.

Na reabertura de holerites antigos, as linhas salvas recuperam os créditos e o rótulo do auxílio proporcional, distinguindo rubricas manuais homônimas. Se a cota exibida multiplicada pelo número de dependentes não reproduzir o total pré-escolar em centavos, o total salvo é mantido até a edição da cota ou da quantidade. Uma reabertura sem dependentes nem rubrica pré-escolar preserva a configuração da cota para uso posterior.

O helper `benefitReference.ts` aplica no motor a seleção por competência e a proporcionalidade antes executadas no formulário. A folha e as diárias usam o mesmo auxílio-alimentação resolvido. As tabelas, a fórmula de proporcionalidade e o controle de elegibilidade do perfil comissionado seguem a configuração existente.

A revisão especializada foi favorável. A validação cobriu os três modos de entrada, a transição proporcional, o perfil comissionado, o desconto nas diárias, a reabertura e a edição na interface. Em Node 26, `test:all` executou 64/64 arquivos. Em Node 24, passaram os 42 testes de holerite, os 18 de diárias, a verificação de PDF/XLSX, o typecheck e os validadores de módulos e catálogo. A varredura de segredos e a auditoria estrutural também passaram.

### 06 · Unificar e conciliar política de arredondamento (motor × resultado × holerite salvo × exportações) — Alta

- **Localização:** `baseCalculations.ts` (linhas 94–102), `remunerationModel.ts` (linha 139), `deductionsCalculations.ts` (linhas 140–145), `payrollIncomeTax.ts` (linhas 78–85), `AgencyCalculationEngine.ts` (linhas 187–225), `src/utils/calculatorResultRows.ts` (linhas 221–225), `src/utils/payrollPresentation.ts`, `src/hooks/calculator/useCalculatorResults.ts` (linhas 200–211), `src/utils/calculatorState.ts` e `src/services/exportService.ts`.
- [x] Definir a política de centavos para vencimento, GAJ, AQ, PSS mensal com e sem teto e IR mensal, inclusive na faixa máxima sem redutor.
- [x] Conferir as diferenças de centavos no catálogo `/admin/normas`, no holerite da JMU e nos cenários automatizados de previdência e abate-teto.
- [x] Conciliar os totais do motor e das rubricas sem recomposição no hook.

**Aceite:** Teste de integração ponta a ponta (motor → `buildCalculatorResultRows` → `getPayrollTotals` → `buildCalculatorSnapshot` + `hydrateCalculatorState` → `exportToPDF` e `exportToExcel`) comprova igualdade exata em centavos para `totalBruto`, `totalDescontos` e `liquido`, com `npm run test:exports` e `npm run test:all` verdes.  
**Cuidados / Recuperação:** Após o primeiro ensaio dos casos de arredondamento, recalibrar a estimativa de esforço da Etapa 2 caso algum caso homologado exija revisão normativa.

#### Registro de progresso — Item 06

A regressão anonimizada da folha mensal da JMU de novembro/2026 reconstrói a base de RPPS de R$ 16.222,82 com vencimento, GAJ, AQ de pós-graduação e VPNI, sem função comissionada nem AQ de treinamento. Com os limites inferiores da tabela de 2026 cadastrados no repositório, a contribuição integral é R$ 2.145,6093 e arredonda para os R$ 2.145,61 observados. A apuração de IR mensal reproduz R$ 3.630,14. O recorte exclui 13º e descontos pessoais.

Cada rubrica publicada arredonda para o centavo mais próximo, com meio centavo arredondado para cima nos valores positivos. O motor soma os centavos publicados, subtrai os descontos para obter o líquido e retorna os três totais ao hook. Diárias continuam separadas e entram no total consolidado pelo líquido apurado no módulo. As bases tributárias intermediárias preservam a precisão e a ordem anteriores. A opção `preserveUnroundedWhenTopBracketWithoutReduction` continua aplicável na apuração e o IR mensal passa a ser publicado em centavos. O catálogo não apresentou regra específica de truncamento na busca e a regressão da JMU reproduz os valores com arredondamento.

Os testes comparam motor, rubricas, snapshot reaberto, PDF e XLSX para PSS integral, PSS limitado, lançamentos fracionários, férias, 13º e diárias separadas. Os casos de dezembro da JMU e do CJF verificam a igualdade com o resultado da tela. A homologação com snapshot externo e PGlite exige insumos próprios e não faz parte da suíte determinística.

### 07 · Unificar semântica da borda `validTo` nas tabelas de IR — Média-Alta

- **Localização:** `src/services/config/monthlyRule.ts` (linhas 17–19), `src/services/agency/engine/modules/irEaCalculations.ts` (linhas 76–77), `src/services/agency/engine/payrollIncomeTax.ts` (linha 29), `src/services/agency/engine/modules/deductionsCalculations.ts` (linha 69) e `supabase/migrations/20261106_version_ir_ea_tables.sql` (linha 33).
- [x] Conferir em `supabase/migrations/` e no banco de homologação/produção todas as datas `valid_from` / `valid_to` de `global_config.ir_deduction`.
- [x] Padronizar a comparação de `validTo` para **inclusivo** (`<=`, alinhado a `"2025-04-30"` no banco e a `monthlyRule.ts`) em `irEaCalculations.ts`, `payrollIncomeTax.ts` e `deductionsCalculations.ts`, reutilizando um único helper de vigência.

**Aceite:** Testes em `tests/irEaProgressive.test.ts` e `tests/irEaConfig.test.ts` cobrindo o primeiro e o último dia exato da vigência (`valid_from` e `valid_to`) passam com código `0`.  
**Cuidados / Recuperação:** Verificar previamente o banco vivo para evitar sobreposição entre versões consecutivas antes da implantação.

#### Registro de progresso — Item 07

Concluído. A consulta somente leitura ao banco de produção (`salario_do_servidor`, 10/12/2026) mostrou as cinco versões de `global_config.ir_deduction` contíguas, sem sobreposição, lacuna ou duplicidade de `valid_to IS NULL` em `global_config` e `power_config`; o fim de cada versão é o dia anterior ao início da seguinte. O novo helper `isDateWithinValidity` (`src/services/config/validity.ts`) trata `validTo` como último dia de vigência e substitui as comparações exclusivas de `irEaCalculations.ts`, `payrollIncomeTax.ts` e `deductionsCalculations.ts`. `tests/irEaConfig.test.ts` cobre o primeiro e o último dia das tabelas `2025_jan` e `2025_maio`, a janela aberta e a de um único dia. Em Node `v24.24.0`: `test:ir-ea` e typecheck passaram. `PensionRetroForm.tsx` e as regras de pensão mantêm a semântica própria (`a antes de`) e ficaram fora do recorte.

---

## Etapa 3 — Ambiente limpo de banco, integridade de vigências e segurança de consultas

O ambiente de instalação limpa (Item 08) é pré-requisito para ensaiar e validar as RPCs e índices dos Itens 09 e 10.

### 08 · Preparar ambiente de instalação limpa (DDL base, `public.courts` e dependências `auth.*` / `storage.*`) — Alta

- **Localização:** `supabase/archive/MANUAL_MIGRATE.sql` (linhas 21–52), `supabase/migrations/` (em especial `20260117_site_settings.sql`, `20260305_user_area_auth_and_payslips.sql`, `20260306_security_hardening_admin_and_config_policies.sql`, `20261124_remove_trt2_calculator.sql`, `20261207220000_p0_hardening_site_settings_and_storage.sql` e `20261207230000_p1_security_hardening_auth_rls_and_rpcs.sql`).
- **Inventário completo de dependências externas nas migrations:**
  - **Schema `auth`:** `auth.users`, `auth.mfa_factors`, `auth.uid()`, `auth.jwt()` e **`auth.role()`** (`20260117_site_settings.sql:24-27`);
  - **Schema `storage`:** **`storage.buckets`** e **`storage.objects`** (`20261207220000_p0_hardening_site_settings_and_storage.sql:106-141`);
  - **Roles e extensão:** **`anon`**, **`authenticated`**, **`supabase_auth_admin`** e extensão **`pgcrypto`**;
  - **Tabela legada `public.courts`:** sem `CREATE TABLE` em `supabase/migrations/` e manipulada diretamente sem guarda `to_regclass(...)` em `20260306_security_hardening_admin_and_config_policies.sql:28-73`, `20261124_remove_trt2_calculator.sql:9` e `20261207230000_p1_security_hardening_auth_rls_and_rpcs.sql:682-684` (ao contrário de `agencies`, `salary_tables`, `tax_rules`, `shared_tables` e `regime_tables`, que já usam `to_regclass(...)`).
- [x] Adotar o [baseline estrutural no corte `20261210004500`](../../supabase/baseline/README.md) para instalações novas. O conjunto inclui `*_config`, `public.courts`, as concessões explícitas e a configuração do bucket `assets`. As migrations até o corte documentam o histórico. Migrations posteriores entram no conjunto de instalação em ordem de versão.
- [x] Usar o mesmo conjunto no ensaio PGlite, com bootstrap de teste isolado para `auth`, `storage`, roles e extensões.
- [x] Validar instalação limpa e reaplicação com a CLI na pilha Supabase local, usando os objetos nativos de `auth` e `storage`.
- [x] Repetir a validação em projeto Supabase descartável de homologação.

**Aceite:** O conjunto do baseline mais migrations posteriores instala sem erros em PGlite, Supabase local e banco vazio de homologação. Nas duas pilhas Supabase, a reaplicação consulta o histórico, ignora versões já instaladas e preserva o registro de versões, as concessões e as políticas verificadas após a primeira execução. A instalação estrutural antecede a carga dos dados funcionais.
**Cuidados / Recuperação:** Nunca versionar stubs de `auth.*` ou `storage.*` dentro de `supabase/migrations/` (mantê-los restritos ao harness de teste) nem incluir dados de produção ou reabrir permissões `anon`/`authenticated` de escrita; registrar o tempo deste ensaio para recalibrar o prazo da Etapa 3.

#### Registro de progresso — Item 08

**11/12/2026 · Em andamento.** Cadeia histórica de `47fa618` (51 arquivos em ordem lexicográfica, parada no primeiro erro) e baseline do PR #15 (`783b0b4`). Ensaios isolados em memória com Node `v24.24.0` e PGlite `0.6.2` (PostgreSQL reportado `19.0`). Cada cenário da cadeia começou em um banco novo. As durações incluem a inicialização do banco.

| Cenário | Aplicadas | Duração | Primeiro erro |
| --- | ---: | ---: | --- |
| PGlite vazio | 0/51 | 1,22 s | `20260117_site_settings.sql`, schema `auth` ausente (`3F000`). |
| Bootstrap de teste com `auth`, `storage`, roles e `pgcrypto`, SQL bruto | 1/51 | 0,93 s | `20260305_user_area_auth_and_payslips.sql`, BOM UTF-8 inicial (`42601`). |
| Bootstrap e remoção do BOM em memória | 4/51 | 1,47 s | `20260306_security_hardening_admin_and_config_policies.sql`, `public.courts` ausente (`42P01`). |
| Cenário anterior com `courts (slug text PRIMARY KEY)` | 4/51 | 0,92 s | Mesma migration, `public.global_config` ausente (`42P01`). |
| Cenário anterior com DDL de `*_config` extraído de `MANUAL_MIGRATE.sql`, sem carga de dados ou políticas de desenvolvimento | 8/51 | 0,92 s | `20261029_review_pju_adjustment_status.sql`, nenhuma versão ativa de `PJU/adjustment_schedule` (`P0001`). |

O inventário também encontrou cinco prefixos repetidos (`20260306`, `20261106`, `20261110`, `20261114` e `20261124`). A execução direta no PGlite percorreu nomes de arquivos, sem validar o registro de versões pela CLI do Supabase.

**Baseline estrutural.** Conforme a decisão registrada em 10/12/2026, o PR #15 usa `supabase/baseline/20261210_public_schema.sql`, extraído em leitura do catálogo de produção, e o bootstrap de teste `tests/fixtures/supabase-bootstrap.sql`. `npm run test:clean-install` passou em 11,54 s, com 18 tabelas, 21 funções, 43 índices, 29 políticas, 7 gatilhos, RLS habilitada nas tabelas públicas e a checagem de concessões de escrita a `anon` aprovada. Havia **zero migrations posteriores** ao corte `20261210004500`. O tempo mede o ensaio do baseline, incluindo a execução do comando, e os tempos da tabela medem tentativas interrompidas.

O ensaio inicial usou apenas PGlite local, sem dados de produção.

**Continuação de 11/12/2026.** O baseline estrutural passou a ser o caminho de instalação nova conforme o [procedimento versionado](../../supabase/baseline/README.md). A CLI gerencia o histórico em diretório de instalação separado. O PGlite aprovou o novo conjunto gerado, incluindo a verificação de concessões, as quatro políticas de Storage e a tentativa de escrita por uma sessão autenticada comum. No Windows deste workspace, a CLI 2.122.1 inicializou o diretório, mas `supabase start` parou antes de criar o banco com `DockerLifecycleInspectError` (Docker e Podman indisponíveis).

**Supabase local no runner Linux descartável.** No commit `ebb711b`, a CLI 2.122.1 iniciou a pilha Supabase em Docker. O primeiro `migration up --local` aplicou `20261210004500_installation_baseline.sql` em 1,56 s. Nenhuma migration posterior estava disponível. A segunda execução informou banco atualizado em 1,40 s e preservou a única versão registrada. O SQL de verificação passou após as duas execuções, conferindo concessões, configuração e políticas de Storage e ausência de escrita por sessão autenticada comum em `global_config`. Os tempos medem cada chamada da CLI após iniciar a pilha. Os 64 arquivos da suíte geral passaram. [Execução no GitHub Actions](https://github.com/johnsonnascimento-sys/salario-do-servidor/actions/runs/48711899292/job/149736985721).

**Homologação de 11/12/2026 · Concluído.** No projeto descartável `salario-homolog-item08` (PostgreSQL 17.12), a conferência inicial encontrou zero relações de aplicação em `public`, zero buckets e nenhum histórico de migrations. A partir de `eec6ca8`, o preparador gerou somente a versão `20261210004500`. A instalação usou o editor SQL autenticado do Supabase. Uma transação aplicou exatamente o SQL gerado e gravou sua versão e conteúdo no histórico. O ensaio da CLI `migration up` propriamente dita foi o da pilha local acima.

| Execução em homologação | Resultado | Tempo no banco | Estado final |
| --- | --- | ---: | --- |
| Instalação limpa | `applied` | 125,72 ms | 18 tabelas públicas e versão `20261210004500` registrada. |
| Reaplicação da mesma transação | `already_applied` | 3,15 ms | 18 tabelas públicas e a mesma versão como única entrada no histórico. |

`supabase/tests/baseline_install.sql` passou em chamadas separadas após as duas execuções. Foram verificadas a RLS das tabelas públicas, as concessões, o bucket `assets` e suas quatro políticas, e a recusa de escrita em `global_config` para a sessão autenticada comum. As duas verificações fizeram rollback e deixaram zero linhas de teste. Os tempos medem a execução no servidor, a partir da consulta do histórico. O ensaio usou apenas o projeto de homologação e dados sintéticos.

### 09 · Blindar unicidade de versões ativas e RPCs de versionamento no Postgres — Alta

- **Dependência:** Item 08 (ambiente limpo e multi-sessão pronto para ensaio).
- **Localização:** `supabase/migrations/20261207230000_p1_security_hardening_auth_rls_and_rpcs.sql` (linhas 536–629), `src/services/admin/AdminService.ts` (linhas 108–131 e 196–231) e `src/services/config/ConfigService.ts` (linhas 91–150).
- [x] Verificar no banco vivo de homologação/produção que não há registros duplicados com `valid_to IS NULL` em `global_config` ou `power_config`.
- [x] Criar migration em `supabase/migrations/` adicionando índices únicos parciais:
  - `uq_global_config_active_key` em `public.global_config (config_key) WHERE valid_to IS NULL`
  - `uq_power_config_active_key` em `public.power_config (power_name, config_key) WHERE valid_to IS NULL`
- [x] Endurecer `public.admin_version_global_config` e `public.admin_version_power_config` em SQL com:
  - bloqueio da linha anterior via `SELECT ... FOR UPDATE`;
  - exigência de `v_previous.valid_to IS NULL` (impedir re-versionamento de registro encerrado);
  - **preservação obrigatória de `config_key` e `power_name`** entre `v_previous` e a nova versão na própria RPC;
  - rejeição explícita de **intervalos invertidos** (`p_valid_from <= v_previous.valid_from` ou `p_valid_to IS NOT NULL AND p_valid_to < p_valid_from`);
  - atomicidade transacional sob **chamadas concorrentes** e **preservação integral da versão anterior em caso de erro** (rollback completo da RPC).
- [x] Estender `AdminService.versionGlobalConfig` para validar datas e preservação de chaves históricas também em `ir_deduction`, `pss_tables` e `rgps_tables`.

**Aceite:** Suíte automatizada de banco comprova:
- Em `@electric-sql/pglite` (lógica/constraints sobre o Item 08): (1) versionamento válido sucede; (2) troca de `config_key` ou `power_name` falha; (3) intervalos invertidos ou `valid_to < valid_from` falham; (4) versionar registro já encerrado falha; (5) qualquer erro preserva a versão anterior intacta (`valid_to IS NULL` e `config_value` inalterado);
- Em **duas sessões/transações independentes no Supabase local ou PostgreSQL compatível** (já que o PGlite opera em processo/conexão única): (6) chamadas concorrentes sobre a mesma versão sofrem bloqueio efetivo (`FOR UPDATE`), permitem no máximo uma sucessão e mantêm exatamente 1 linha `valid_to IS NULL`.  
**Cuidados / Recuperação:** Aplicar primeiro em homologação e manter script de rollback da migration documentado.

#### Registro de progresso — Item 09

**11/12/2026 · Concluído.** Base analisada `5418366`. O levantamento de `valid_to IS NULL` encontrou zero duplicidades nos dois ambientes. Produção tinha 9 versões globais e 15 por poder. A homologação `salario-homolog-item08` (PostgreSQL 17.12) tinha zero linhas ativas em ambas as tabelas.

A [migration 20261211160000](../../supabase/migrations/20261211160000_require_unique_active_config_versions.sql) foi aplicada pelo editor SQL em homologação, em uma transação que registrou a versão no histórico. O conteúdo registrado confere com o arquivo quando comparado com quebras de linha CRLF (MD5 `763f74af478d85d919bca55b7534f33d`). O catálogo confirmou os índices únicos parciais e as duas funções `SECURITY DEFINER`. No painel, as chaves históricas de IR e PSS são identificadas pelas propriedades do objeto e as versões de RGPS pela data inicial. A versão anterior continua armazenada como registro separado.

Em cada corrida, A chamou a RPC e manteve a transação aberta por 12 segundos antes do commit. B chamou a mesma RPC sobre o mesmo ID anterior, em outro backend e com outra data inicial. `pg_blocking_pids` confirmou que A bloqueava B, cujo evento era `Lock/transactionid`. B saiu com SQLSTATE `55000` após o commit de A.

| RPC | PID A | PID B | Espera medida em B | Estado após a disputa |
| --- | ---: | ---: | ---: | --- |
| Global | 75242 | 75244 | 11.014 ms | Duas linhas, com uma única ativa criada por A. |
| Poder | 75254 | 75255 | 11.176 ms | Duas linhas, com uma única ativa criada por A. |

Nos dois casos, o JSON original foi preservado e a origem foi encerrada em `2000-01-31`, véspera do início da sucessora. A limpeza confirmou zero registros sintéticos restantes, inclusive a conta e a auditoria do ensaio. A proteção do último administrador ficou habilitada.

`npm run test:clean-install` verificou em PGlite os índices, as guardas, a sucessão válida e o rollback de uma inserção que falha após o fechamento da origem. `node scripts/test-pension-admin-service.mjs` verificou as três chaves globais. Em Node `v26.13.0`, `npm run typecheck` passou e `npm run test:all` aprovou 64 de 64 arquivos. A produção foi consultada em leitura. Naquele ensaio, a aplicação em produção ficou para a janela de implantação registrada abaixo.

Para reverter a estrutura, execute o [rollback da migration](../../supabase/archive/rollback_20261211160000_require_unique_active_config_versions.sql). O ensaio em PGlite confirmou a remoção dos índices e a restauração das duas RPCs da migration P1 com as concessões originais. As versões de configuração gravadas continuam no banco. Após um rollback operacional, concilie a versão `20261211160000` no histórico de migrations antes de reaplicá-la.

**13/12/2026 · Aplicado em produção.** No projeto `salario_do_servidor`, a pré-checagem encontrou zero chaves ativas duplicadas em `global_config` e `power_config`. Foi executado apenas o SQL versionado em `20261211160000`, com o mesmo MD5 do ensaio de homologação. A transação registrou a versão no histórico e usou limites de 3 s para espera por bloqueios e 20 s por instrução.

A conferência posterior em leitura confirmou uma entrada da versão no histórico, MD5 `763f74af478d85d919bca55b7534f33d`, os dois índices únicos parciais e as duas funções `SECURITY DEFINER` com `FOR UPDATE` e guarda `55000`. As contagens totais permaneceram em 16 linhas de configuração global e 21 por poder. Os testes de concorrência continuam registrados no ensaio de homologação.

### 10 · Proteger busca de holerites (filtro `.or()` sanitizado ou RPC `search_my_payslips`) — Alta

- **Dependência:** Item 08 (caso implemente como RPC e teste em PGlite).
- **Localização:** `src/services/user/payslipService.ts` (linhas 83–86).
- [x] Corrigir a interpolação crua de `term` em `query.or(\`title.ilike.%${term}%,...\`)`, sanitizando/escapando caracteres da gramática PostgREST (`,`, `(`, `)`, `*`, `%`, `_`, `\`) **ou** migrando a busca filtrada para uma RPC parametrizada `public.search_my_payslips` com `SECURITY INVOKER` (ou `SECURITY DEFINER` validando `auth.uid()` e `public.is_active_beta_user()`), com `REVOKE ALL` de `PUBLIC`/`anon` e `GRANT EXECUTE` apenas para `authenticated`.

**Aceite:** Termos especiais (`R$ 1.200,00`, `férias, 13º`, `(teste)`, `%`, `_`) executam sem erro HTTP 400 nem manipulação de predicado; **se a busca virar RPC**, testes em ambiente limpo (Item 08) comprovam obrigatoriamente **(a) isolamento estrito entre usuários (`auth.uid()` diferente não retorna registros)**, **(b) bloqueio para usuário fora/desabilitado do beta (`is_active_beta_user() = false`)** e **(c) acesso negado para `anon`**.  
**Cuidados / Recuperação:** Preferir manter `SECURITY INVOKER` quando viável para herdar diretamente as políticas RLS de `user_payslips` já auditadas em P1.

#### Registro de progresso — Item 10

Concluído pela opção de sanitização, sem RPC e sem alteração de banco. Em `55bd627` (PR #12, merge `376398f`), `buildPayslipSearchFilter` em `payslipService.ts` cita o termo no filtro `.or()` do PostgREST, escapa `%`, `_` e `\` e remove `*`. O teste em `scripts/test-payslip-sorting.cjs` cobre `R$ 1.200,00`, `férias, 13º`, `(teste)`, `%`, `_`, aspas, barra invertida e uma tentativa de injeção de predicado. O isolamento entre usuários segue pela RLS de `user_payslips`. Em Node `v24.24.0`, `test:all` executou 63/63 arquivos e os checks do PR passaram. A validação em homologação está registrada abaixo.

#### Homologação do Item 10 — 13/12/2026

**Validação concluída** no projeto `salario-homolog-item08`. O serviço `listPayslips` da revisão `8cd7a5d` foi executado contra o PostgREST hospedado com sessões autenticadas e holerites exclusivamente sintéticos. Todas as 11 consultas retornaram HTTP 200.

| Cenário | Resultado |
| --- | --- |
| Título com `R$ 1.200,00` ou `férias, 13º` | Um resultado próprio por termo. |
| Observações com `(teste)`, `%`, `_`, aspas ou barra invertida | Um resultado próprio por termo, sem incluir o holerite de controle. |
| Nome do órgão com vírgula | Um resultado próprio. |
| Termo ausente | Zero resultados. |
| Segundo titular com título idêntico | Somente o holerite do segundo titular. |
| Conta com beta desativado e holerite correspondente | Zero resultados. |

O ensaio verificou a busca pela API com o cliente e o serviço do aplicativo. As três contas temporárias foram excluídas, e a conferência por ID encontrou zero perfis e zero holerites remanescentes.

---

## Etapa 4 — Remoção de fontes concorrentes, código morto e alinhamento documental

Reduz o ruído para pessoas e IAs e elimina regras paralelas que competem com a configuração no banco.

### 11 · Remover fallbacks normativos hardcoded e regra de negócio na UI — Média-Alta

- **Dependência:** Etapas 1 e 3 + conferência prévia no banco vivo (ver tabela de consultas externas).
- **Localização:** `src/services/config/transitionalOrgFallback.ts`, `src/services/config/ConfigService.ts` (linhas 173–223), `src/services/config/mapEffectiveConfig.ts` (linhas 89–100 e 177–180), `src/components/Calculator/GlobalSettings.tsx` (linhas 243–273), `src/services/config/orgCapabilities.ts` (linhas 41–42) e `src/hooks/calculator/useCalculatorConfig.ts` (linha 36).
- [x] Confirmar no banco de produção/homologação que `org_config` de `jmu` e `cjf` já possui `transport_indemnity`, `gaacta_rules`, `dailies_rules` e `org_capabilities` completos, e `global_config.ir_deduction` já possui `2025_jan`.
- [x] Remover `src/services/config/transitionalOrgFallback.ts` e a injeção em `ConfigService.ts`, preservando `ConfigNotFoundError` / `ConfigLoadError`.
- [x] Remover do mapeador a inferência de veto por data e a cópia de `2025_jan`. A interface usa a fonte publicada no cronograma.
- [x] Extrair o cálculo proporcional de auxílio-alimentação na transição de mês. Entregue no Item 05 em `src/services/config/benefitReference.ts`, usado pelo motor.
- [x] Eliminar as ramificações por slug de `orgCapabilities.ts` e o alias de configuração em `useCalculatorConfig.ts`. O redirecionamento permanente e a rota React para `/simulador/stm` conservam a compatibilidade pública.

**Aceite:** `npm run typecheck`, `npm run test:all` e `npm run catalog:validate` passam; simulação de cronograma em `2027-01-01` para poder não-PJU não exibe `Veto nº 45/2025`.  
**Cuidados / Recuperação:** Não apagar `transitionalOrgFallback.ts` antes de confirmar os registros no banco de produção e homologação.

#### Registro de progresso — Item 11

11/12/2026 · Entrega parcial. A consulta somente leitura no editor SQL, com a `main` em `d955cbd`, verificou `org_config.configuration`, `public_org_catalog` e as linhas ativas (`valid_to IS NULL`) de `global_config` e `power_config`.

| Ambiente | JMU e CJF | IR histórico | Cronograma |
| --- | --- | --- | --- |
| Produção (`salario_do_servidor`) | Os dois órgãos estão ativos no catálogo e têm duas versões de `transport_indemnity` cada. `gaacta_rules` está ausente nos dois órgãos e no PJU ativo. Em diárias, a JMU declara descontos e informações normativas localmente e herda a base do PJU. O CJF tem tarifas e regras próprias. Os dois declaram os dez grupos de `org_capabilities`, mas ainda omitem chaves usadas pelos fallbacks, como `dailies.normProfile` e `overtime.weeklyHoursPresets`. | Uma versão ativa de `ir_deduction` contém `2025_jan`, de 01/01 a 30/04/2025, com cinco faixas e blocos de folha e RRA. | Somente o cronograma do PJU, com cinco parcelas. Nenhuma declara `status`, `vetoed`, `status_source` ou `veto_reference`. As parcelas 3 e 4 correspondem a julho de 2027 e julho de 2028, com 8% cada. |
| Homologação (`salario-homolog-item08`) | JMU e CJF ausentes de `org_config` e do catálogo. As quatro chaves não puderam ser confirmadas. | Zero registros ativos de `ir_deduction`. | Nenhum cronograma cadastrado nas três camadas consultadas. |

O mapeador aplica o fallback do Veto nº 45/2025 apenas às duas parcelas legadas identificadas no cronograma PJU pela chave, data e percentual, quando faltam `status` e `vetoed`. A interface exibe a referência e o link da parcela mapeada. Uma projeção sem veto próprio usa título genérico. A identificação legada da parcela promulgada do PJU em julho de 2026 ainda usa a data na interface enquanto faltar a fonte explícita no banco.

Em Node `v26.13.0`, `npm run typecheck`, `npm run test:all` (65/65 arquivos), `npm run catalog:validate` (104 fichas) e `npm run validate:calculator-modules` passaram. O [teste de regressão](../../tests/adjustmentSchedule.test.tsx) confirma que o Executivo simulado em 01/01/2027, sem marcação explícita, usa a parcela da competência e não exibe o Veto nº 45/2025. O teste também confere a fonte do veto cadastrado e a preservação das duas parcelas legadas do PJU.

Foram preservados `transitionalOrgFallback.ts`, a injeção de `ConfigService`, `ConfigNotFoundError`, `ConfigLoadError`, o patch de `2025_jan` e os desvios legados de capacidades. `stm` está ausente do catálogo nos dois ambientes. Como o roteamento só dispõe de `/simulador/:slug`, o alias continua necessário para links antigos.

Para concluir o item, falta preencher a configuração funcional de homologação, conferir as regras efetivas de JMU e CJF, confirmar o cronograma explícito versionado nos dois bancos e garantir o encaminhamento dos links antigos de `stm`. A [migration de revisão do cronograma](../../supabase/migrations/20261029_review_pju_adjustment_status.sql) registra as marcações esperadas. As consultas deste item não alteraram os dados dos ambientes.

##### 11/12/2026 · Configuração funcional aplicada em homologação

Base `8812459`. No projeto Supabase `salario_do_servidor`, as consultas em transação `READ ONLY` encontraram nove chaves globais ativas e quinze do PJU, JMU e CJF ativos e `stm` ausente do catálogo. Antes da carga, o projeto `salario-homolog-item08` (`hjhpniaqhajfofxlpdjv`) tinha zero linhas nas três tabelas de configuração e os dois índices do Item 09. A carga usou o recorte público de configuração e catálogo, em uma única transação com trava das três tabelas e guarda de banco vazio.

| Chave | Produção e comportamento atual | Revisão de homologação |
| --- | --- | --- |
| `transport_indemnity` | As duas versões locais de cada órgão prevalecem. JMU usa R$ 2.075,88 até 12/02/2026 e R$ 2.168,46 a partir de 13/02/2026. CJF usa R$ 2.289,21 no serviço de 2025 e R$ 2.391,30 desde o serviço de 01/2026, com pagamento no mês seguinte. O fallback de transporte do CJF fica inativo com a chave local preenchida. | Blocos locais completos importados, inclusive divisor 20, incidências e vigências. |
| `gaacta_rules` | Ausente nas camadas global, PJU e órgão. `ConfigService` injeta por órgão 15% a partir de 06/2026 para JMU e para a simulação unificada do CJF. | Regra explícita em cada órgão com as revisões [20261110 da JMU](../../supabase/migrations/20261110_jmu_gaacta_validity.sql) e [20261113 do CJF](../../supabase/migrations/20261113_cjf_gaacta_validity.sql). O recorte de paridade mantém a referência legada do CJF. |
| `dailies_rules` | JMU herda do PJU a base de R$ 1.466,95 e o embarque integral de R$ 586,78, com descontos e referências locais. CJF usa sua tarifa nominal ativa desde 10/06/2026, com base de R$ 1.545,53, adicional integral de R$ 680,00 e teto nacional de R$ 1.165,27. | Mesmos blocos efetivos. A tarifa nominal do CJF continua prevalecendo sobre os R$ 645,46 de embarque do fallback para órgão ausente. |
| `org_capabilities` | Os dez grupos são declarados nos dois órgãos. O resolvedor completa perfis de diárias, jornadas e avisos de limite de horas extras. | [Revisão de capacidades](../../supabase/seeds/homologation/20261211_item11_org_capabilities.sql) preenche esses campos preservando os demais. O perfil explícito também faz o mapeador identificar `branchId` como `jmu` ou `cjf`. As capacidades resolvidas permanecem iguais inclusive com um slug neutro. |
| `ir_deduction.2025_jan` | A revisão global ativa `ir-global-20261210-v1` tem cinco faixas de 01/01 a 30/04/2025, dedução máxima de R$ 896,00, desconto simplificado de R$ 564,80 e metadados próprios de folha e RRA. O patch do mapeador está inativo. Se a chave faltar, o patch recupera os valores e faixas de `2024_fev` sem os metadados. | Revisão global copiada integralmente, sem promover o patch a fonte dos metadados. |
| `adjustment_schedule` | Uma versão ativa do PJU desde 01/01/2025. As cinco parcelas têm datas e percentuais. O mapeador infere julho de 2027 e julho de 2028 como vetadas e a interface reconhece julho de 2026 pela data. | [Revisão `2026-10-29-status-v1`](../../supabase/migrations/20261029_review_pju_adjustment_status.sql). As parcelas 0 e 1 são referências de 0%. A parcela 2 explicita os 8% promulgados em julho de 2026. As parcelas 3 e 4 trazem `vetoed: true`, a fonte e os dispositivos 45.25.001 e 45.25.002. A versão anterior foi encerrada em 28/10/2026. |

O painel **Normas e vigências** foi consultado. Foram conferidas as referências da [Receita Federal para janeiro a abril de 2025](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2025), do [art. 1º da Lei nº 15.293/2025](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15293.htm) e do [Veto nº 45/2025](https://www.congressonacional.leg.br/materias/vetos/-/veto/detalhe/17869), cujos dois dispositivos constavam como não apreciados. As fontes de transporte incluem o [ATN STM nº 935/2026](https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/36484-ATN-000935_06-02-2026_STM_0.pdf) e a [Portaria CJF nº 182/2026](https://www.cjf.jus.br/publico/biblioteca/PPR_182-2026_publ_DOU.pdf). A publicação da Portaria CJF nº 315/2026 consta do [DOUInforme de 10/06/2026](https://www.cjf.jus.br/cjf/2026/06/douinforme-10-06-2026).

**GAACTA na JMU.** A íntegra fornecida pelo responsável (SEI/STM 5007438, CRC `1F6E37C4`) comprova a publicação da Resolução STM nº 397/2026 no BJM nº 24 de 26/06/2026. Essa é a data de vigência formal e de revogação da Resolução STM nº 376/2025 (arts. 7º e 8º). Os efeitos financeiros começam em 01/06/2026 (art. 8º). Os arts. 2º e 3º definem os cargos e as unidades elegíveis e o percentual de 15% sobre a remuneração. As datas de publicação, vigência formal e revogação foram gravadas em **Normas e vigências** em 11/12/2026, na revisão 1 da ficha. A aplicação segue **A conferir** para a validação dos critérios de elegibilidade do art. 2º no simulador. Fonte para autenticação: [verificador do STM](https://sei.stm.jus.br/controlador_externo.php?acao=documento_conferir&id_orgao_acesso_externo=0).

**GAACTA na Justiça Federal.** Por orientação do responsável pelo projeto em 11/12/2026, a simulação mantém o mesmo início de efeitos em 06/2026 para CJ-1 a CJ-4, conforme ensaiado em homologação. A referência legal segue registrada: o art. 7º da Resolução CJF nº 987/2026 prevê 06/2026 para CJ-2 a CJ-4 e 01/2027 para CJ-1, com possibilidade de antecipação. A Resolução CJF nº 986/2026 é própria do Conselho. A Resolução CJF nº 1.006/2026 alterou os arts. 4º e 5º da nº 987 em 02/12/2026, inclusive quanto à gratificação natalina. [Resolução nº 986/2026](https://www.cjf.jus.br/publico/biblioteca/Res_986-2026.pdf) · [Resolução nº 987/2026](https://sintse.tse.jus.br/documentos/2026/Jun/11/diario-oficial-da-uniao-secao-1-edicao-anterior/resolucao-no-987-de-1o-de-junho-de-2026-dispoe-sobre-a-gratificacao-pelo-exercicio-de-atividades#page=1) · [Resolução nº 1.006/2026](https://www.stj.jus.br/internet_docs/biblioteca/clippinglegislacao/Res_1.006_2026_CJF.pdf).

O ensaio em PGlite usou `deepMergeMultiple(global, power, org.configuration)`, o mapeador e o motor oficiais. A comparação reproduziu o resultado completo em 40 folhas (20 por órgão), com competências de 2025 a 2028, usando as tabelas cadastradas de 2025/2026 para o ensaio de projeção. Foram exercitados o início da GAACTA, a virada de vigência do transporte, as diárias e o cronograma com e sem projeção. A reaplicação integral foi recusada pela guarda de destino vazio e a revisão de capacidades isolada foi idempotente. A verificação remota em `READ ONLY` como `anon` encontrou as mesmas assinaturas MD5 do ensaio, calculadas por camada sobre chave, vigências e MD5 do JSONB canônico, em ordem de chave e vigência.

| Camada | Linhas | MD5 |
| --- | ---: | --- |
| Global | 9 | `95765b8facf904145504afdc2fa6816e` |
| PJU | 16, incluindo o cronograma anterior | `b7cab9c0625631da544f04d9b2641c21` |
| Órgãos | 2 | `bbb321c4985d8fefb9ff3c578b230128` |
| Catálogo | 2 | `5c454ba893373ad6da61abada2f51ae1` |

Validações em Node `v24.24.0`: `typecheck`, `test:all` (65/65), `catalog:validate` (104 fichas) e `validate:calculator-modules` passaram. O teste de regressão do cronograma verificou o Executivo em 01/01/2027 sem o Veto nº 45/2025.

**Encaminhamento de `stm`.** A URL pública `/simulador/stm` devolveu HTTP 200 via Vercel, sem `Location`. Hoje o alias em `useCalculatorConfig` converte o slug antes de buscar no catálogo. A proposta é adicionar redirecionamento exato em `vercel.json` para acessos diretos e uma rota explícita no React Router com substituição no histórico e preservação de query e fragmento para navegação interna. Ensaiar com 307 em preview e publicar 308 após confirmar o caminho canônico e a regra de reescrita da SPA. Antes de retirar o alias, validar links com parâmetros, fragmentos, variantes de caixa e barra final, navegação após o acesso beta e abertura de holerites legados. [Documentação de redirecionamentos da Vercel](https://vercel.com/docs/project-configuration/vercel-json#redirects).

**Pendências.** Confirmar e publicar a configuração efetiva em produção, incluindo o cronograma explícito. Conferir os critérios de elegibilidade do art. 2º da Resolução STM nº 397/2026 no simulador e o tratamento da gratificação natalina da Justiça Federal conforme a Resolução CJF nº 1.006/2026. Publicar e verificar o encaminhamento de `stm`. Depois, revisar a dependência dos demais slugs atendidos pelo fallback, executar os testes de paridade com a retirada dos fallbacks e preservar os erros de configuração.

##### 12/12/2026 · Encaminhamento de `stm` em homologação

O [PR #31](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/31) configura HTTP 307 para o caminho legado na Vercel. A rota do React Router substitui a entrada legada no histórico e transporta a query, o fragmento e o estado de navegação. O simulador mantém o fragmento e abre a etapa indicada.

No preview autenticado da revisão `b90c6d5`, o Chrome chegou à URL canônica com os parâmetros `?x=a%2Bb&x=` e abriu Observações/Notas por `#observacoes`. A variante `/simulador/STM/` preservou `?origem=beta#resultado` e abriu Resultado. O acesso sem sessão retornou HTTP 302 para a autenticação da Vercel.

No Chrome local, quatro variantes de caixa e barra final preservaram os parâmetros repetidos e vazios, o identificador do holerite e o fragmento. Um snapshot sintético com `agency_slug: stm` restaurou as observações salvas. A edição pela lista e a reabertura pelo detalhe preservaram o estado de navegação e o botão Voltar retornou à tela de origem. O catálogo beta abriu a JMU pela rota canônica.

Após o ensaio, o mesmo PR promove a regra da Vercel para HTTP 308. O alias e os fallbacks permanecem ativos.

##### 12/12/2026 · GAACTA no 13º do CJF / Justiça Federal

Por orientação do responsável, o simulador CJF / Justiça Federal adota o [mesmo padrão da JMU](regras/DECIMO_TERCEIRO.md#43-gratificacao-natalina-13o) para lançar o crédito indenizatório documentado no fechamento. O padrão usa o motor compartilhado entregue no PR #32. O demonstrativo público agregado do TRF4 não ofereceu evidência para validar avos ou incidências do pagamento oficial. A simulação usa o valor informado, e a apuração automática fica pendente dessa evidência.

##### 12/12/2026 · Encerramento do Item 11

Produção e homologação têm as quatro chaves de JMU e CJF, a tabela `2025_jan` e o cronograma explícito do PJU. JMU e CJF eram os únicos simuladores ativos ou beta. Os TRFs individuais constavam como **Em breve** em produção e `stm` estava ausente do catálogo. Antes da retirada, a publicação administrativa da GAACTA mensal reproduziu integralmente os dois blocos homologados.

A comparação com as configurações públicas ativas encontrou igualdade integral nas capacidades resolvidas da JMU e do CJF antes e depois da remoção das ramificações por slug. O motor também devolveu resultados integrais idênticos em 40 folhas sintéticas de CJ-1 a CJ-4 em janeiro, maio, junho, julho e novembro de 2026. Em Chrome local, quatro variantes da rota legada preservaram parâmetros, fragmento e a restauração de um holerite sintético. A lista e o detalhe reabriram o holerite, e o botão Voltar retornou à origem.

O serviço agora exige registro do órgão e distingue ausência de cadastro de erro operacional. O catálogo e as rotas continuam a informar órgãos em preparação e a encaminhar os links legados. Para recuperar a compatibilidade anterior em caso de regressão, reverter o PR de encerramento preserva os dados já publicados nos dois bancos.

### 12 · Limpar arquivos órfãos e alinhar `PROJECT_RULES.md` ao código — Média

- **Localização:** `src/pages/Calculator_NEW.tsx`, `src/components/Calculator/{IncomeSection,DeductionsSection,ExtraRubrics}.tsx`, `src/pages/Admin/Agencies/AgencyList.tsx`, `src/components/{ProtectedRoute,AdPlaceholder,Card,Accordion,Inputs}.tsx`, `src/database/migrations/001_create_agency_schema.sql`, `src/types/initialState.ts` (linha 21) e `PROJECT_RULES.md` (§4.0, §4.8, §5.1 e §8).
- [x] Verificar os 11 candidatos e remover os dez arquivos sem consumidores ativos. Preservar o SQL referenciado pelo script de aplicação da migration.
- [x] Alterar `INITIAL_STATE.lotacao` em `src/types/initialState.ts:21` de `'Xa AUD Xa CJM'` para `''`.
- [x] Atualizar `PROJECT_RULES.md` (atualizando `Atualizado em:` conforme §8): §4.0 para **12 etapas**, §4.8 para os nomes atuais de `PRESET_CATEGORIES` e §5.1 incluindo `/admin/hub`, `/admin/manual`, `/admin/normas` e `/admin/users`.

**Aceite:** `npm run typecheck`, `npm run build`, `npm run audit`, `npm run validate:calculator-modules` e `npm run test:all` passam com código `0`.  
**Cuidados / Recuperação:** Confirmar com `git grep` em `tests/` e `scripts/` antes de excluir qualquer componente legado.

#### Registro de progresso — Item 12

Base analisada em 11/12/2026: `8297a3a` (PR #26). O `git grep` nos arquivos rastreados, incluindo `tests/` e `scripts/`, cobriu nomes de arquivo, imports sem extensão e identificadores. `Calculator_NEW.tsx` era o único consumidor de `IncomeSection`, `DeductionsSection` e `ExtraRubrics`. O teste de accordion importa `src/components/ui/Accordion.tsx`. Foram removidos dez arquivos TSX. O SQL `001_create_agency_schema.sql` permanece no caminho original porque [o script de aplicação](../../scripts/apply_001_migration.js#L15) o abre diretamente. Arquivá-lo exigiria tratar esse script junto com a mudança de caminho.

A lotação de uma nova simulação começa vazia. A ordem das 12 etapas, os rótulos das categorias e as rotas do painel foram conferidos em [calculatorSections.ts](../components/Calculator/calculatorSections.ts), [dynamicPayrollForm.helpers.ts](../components/Calculator/dynamicPayrollForm.helpers.ts) e [App.tsx](../App.tsx).

Em Node `v24.24.0`, `npm run typecheck`, `npm run audit`, `npm run validate:calculator-modules`, `npm run catalog:validate` (104 fichas) e `npm run security:scan` (zero ocorrências) saíram com código 0. `npm run build` saiu com código 0 usando a configuração pública sintética de `test:all`. Sem as variáveis públicas do Supabase, a configuração de produção do Vite recusa o build. O Vite emitiu avisos sobre a importação de `exportService.ts` e o tamanho dos pacotes gerados.

`npm run test:all` saiu com código 0 e confirmou a execução de 65/65 arquivos em `tests/`. O merge segue a checagem **Padrão dos módulos da calculadora** para o commit atual do PR. As pendências de configuração e roteamento continuam no registro do Item 11.

---

## Etapa 5 — Desempenho, escalabilidade e simplificação do estado/motor

### 13 · Estabelecer linha de base de desempenho (antes das otimizações) e repetir medição ao final — Média

- **Dependência e cronograma de coletas:** **Etapas 1 a 4 concluídas** (para isolar o efeito das otimizações de desempenho das alterações funcionais anteriores):
  - **Data/marco 1 — Coleta 1 (baseline pré-otimização):** executada imediatamente após a conclusão da **Etapa 4** e **antes** dos Itens 14 e 15 *(opcionalmente pode haver coleta diagnóstica preliminar após a Etapa 1, mas a referência comparativa oficial da Etapa 5 é a Coleta 1 pós-Etapa 4)*.
  - **Data/marco 2 — Coleta 2 (pós-otimização):** repetida imediatamente após a conclusão dos **Itens 14, 15 e 17**, sob exatamente o mesmo protocolo.
- **Protocolo fixo (dispositivo, massa de dados e métricas):**
  - **Dispositivo / Ambiente:** navegador Chrome com perfil fixo de dispositivo móvel intermediário (DevTools CPU `4× slowdown` + rede `Fast 3G`), além de desktop sem throttling para baseline de CPU; Supabase de homologação para plano de execução SQL.
  - **Massa de dados sintética:**
    1. *Simulação complexa:* 10 rubricas manuais + 2 entradas de horas extras + 1 adicional noturno + 1 substituição de função + abate-teto + retroativos previdenciários;
    2. *Holerites:* 100 registros em `user_payslips` para o usuário de ensaio;
    3. *Órgãos:* 104 linhas em `org_config` simulando JSONBs completos (amostra de 30–50 KB por órgão ativo);
    4. *Normas:* **1.000 atos sintéticos** em `normative_acts`, com **3 `applications` e 2 `relations` (`amends`/`repeals`) por ato** (total de 3.000 aplicações e 2.000 relações).
  - **Métricas coletadas (Coleta 1 e Coleta 2):**
    - `calculateTotal`: mediana (p50) e p95 em ms (`performance.now()`, 30 execuções);
    - UI (`DynamicPayrollForm` / `Calculator`): duração de commit de digitação e número de re-renders (React DevTools Profiler);
    - Rede: tamanho em KB do payload JSON retornado em `/minha-area/holerites` (`listPayslips`) e `/admin/org` (`listOrgConfigs`);
    - Catálogo normativo: tempo em ms de `filterCatalog` sobre os 1.000 atos (3.000 aplicações / 2.000 relações);
    - Postgres: `pg_column_size(configuration)` / `pg_column_size(calculator_state)` e `EXPLAIN (ANALYZE, BUFFERS)` da query de `user_payslips` com RLS `is_active_beta_user()`.
- [x] Registrar a [Coleta 1 de 12/12/2026](ITEM13_COLETA1.md) em `57c5dac` antes dos Itens 14 e 15. O relatório detalha o retorno antecipado do motor, a instrumentação React e o transporte HTTP sintético.
- [x] Registrar a [Coleta 2 de 13/12/2026](ITEM13_COLETA2.md), com protocolo e massa preservados e repetição da revisão anterior na mesma máquina usada para medir a revisão integrada.

**Aceite:** Documento/relatório comparativo **Coleta 1 × Coleta 2** (com datas/commits de cada coleta registrados) anexado com todos os valores medidos, comprovando redução objetiva de payload de rede, eliminação de chamadas redundantes no motor, `filterCatalog` < 50 ms para os 1.000 atos (com 3 aplicações e 2 relações por ato) e uso de índice no `EXPLAIN (ANALYZE, BUFFERS)` de `user_payslips`.  
**Cuidados / Recuperação:** Nunca usar dados reais com PII em testes de carga ou benchmarks; rodar sempre sobre massa sintética em homologação.

### 14 · Reduzir payload de listagens e paralelizar carregamento de configuração — Média

- **Dependência:** Item 13 (medição inicial concluída).
- **Localização:** `src/services/user/payslipService.ts` (linhas 51–97), `src/pages/UserPayslipsPage.tsx` (linhas 48–55 e 119–165), `src/services/config/ConfigService.ts` (linhas 73–74), `src/services/admin/AdminService.ts` (linhas 56–67, 133–145 e 233–244), `src/services/admin/UserAdminService.ts` (linhas 54–60 e 99–105) e `src/services/admin/normativeCatalog.ts` (linhas 3–9 e 122–175).
- [x] Em `payslipService.listPayslips`, projetar somente colunas de resumo (omitindo `calculator_state` e `result_rows`), carregando o registro completo via `getPayslipById(id)` sob demanda ao exportar ou duplicar em `UserPayslipsPage.tsx`, e corrigir `yearOptions` para refletir todos os anos disponíveis ao usuário.
- [x] Paralelizar `fetchGlobalConfig()` e `fetchPowerConfig(orgConfig.power_name)` com `Promise.all` em `ConfigService.getEffectiveConfig`.
- [x] Paginar/projetar `AdminService.listOrgConfigs()` (usando a projeção de `listOrgConfigSummaries()` e carregando `configuration` ao editar) e paginar `UserAdminService.listUsers()` / `listSignupAllowlist()`.
- [x] Indexar atos por `id` (`actsById = new Map(...)`) em `normativeCatalog.filterCatalog` (removendo `acts.find(...)` em loops aninhados) e generalizar `organs` / `FEDERAL_ORG_SCOPES`.

**Aceite:** `npm run test:payslip`, `npm run test:config`, `npm run test:normative-catalog` e `npm run test:all` verdes; payload das listagens reduzido e `filterCatalog` < 50 ms comprovados na Coleta 2 do Item 13.  
**Cuidados / Recuperação:** Tratar estado de carregamento e erro caso `getPayslipById` falhe durante Exportar/Duplicar na listagem.

#### Registro de progresso — Item 14

**12/12/2026 · Implementação concluída.** Base sincronizada `cc7c6bb` (PR #35), implementação `57aa612`. As listagens de holerites e da área do usuário leem oito campos. Detalhes, edição, exportação e duplicação obtêm o snapshot sob demanda. A consulta de anos percorre os valores distintos em ordem decrescente dentro da RLS e independe da página e dos filtros. A configuração efetiva lê global e poder em paralelo após conhecer o órgão.

A listagem de órgãos consulta quatro campos em páginas de 25, com busca por slug e nome antes do recorte. O editor consulta a configuração pelo ID. Contas e allowlist de cadastro consultam páginas de 25 com desempate estável nas RPCs autenticadas existentes. O recorte é aplicado pelo PostgREST à resposta tabular. O SQL interno das RPCs ainda pode materializar o conjunto completo. O catálogo normativo indexa atos e relações e usa o catálogo público para identificar a esfera dos órgãos do filtro. O cadastro continua usando os escopos editoriais aceitos pela RPC, incluindo o agrupamento CJF. As políticas e RPCs existentes dispensaram migration.

**Validação sintética.** `test:payslip` (45), `test:config` (15), `test:normative-catalog`, `node scripts/test-listings.mjs` (5) e `test:all` (66 arquivos), além de `typecheck`, `build`, `audit`, `security:scan`, `validate:calculator-modules` e `catalog:validate` (104 fichas). A suíte integral foi exercitada em Node 24 LTS e Node 26. O build usou variáveis públicas sintéticas e exibiu os avisos existentes de tamanho de pacotes e importação de `exportService.ts`. Os testes de listagem exercitaram o cliente Supabase com respostas HTTP sintéticas, incluindo snapshot legado, filtros, paginação, exclusão e recusa de acesso.

**Ensaio diagnóstico comparado à Coleta 1.** Mesmo Ryzen 7 5700X, Windows 11 Home 26300, Node `26.13.0` e Chrome headless `158.0.8127.109`. Mesma massa, filtros e perfis do [protocolo](ITEM13_COLETA1.md). Foram feitos 10 aquecimentos e 30 chamadas cronometradas por perfil, com p95 na 29ª amostra ordenada. O catálogo retornou 1.000 atos nos dois perfis. Os tamanhos somam os corpos HTTP UTF-8 sem compressão do servidor local de ensaio.

| Medida | Coleta 1 | Diagnóstico | Redução absoluta | Redução percentual |
| --- | ---: | ---: | ---: | ---: |
| 100 holerites, 10 páginas | 289,402 KB | 21,302 KB | 268,100 KB | 92,64% |
| 104 órgãos, de 1 para 5 páginas | 4.132,953 KB | 13,517 KB | 4.119,436 KB | 99,67% |
| `filterCatalog` desktop p95 | 5,00 ms | 1,80 ms | 3,20 ms | 64,00% |
| `filterCatalog` móvel p95 | 20,30 ms | 8,50 ms | 11,80 ms | 58,13% |

As primeiras páginas enviaram 2,132 KB de holerites (antes 28,942 KB) e 3,257 KB de órgãos (antes 4.132,953 KB para a lista inteira). O p50 do filtro foi 1,40 ms no desktop e 7,85 ms no móvel, com máximos de 2,10 e 8,60 ms. A resolução do cronômetro foi de 0,1 ms. Os volumes abrangem as listagens principais, com leitura de anos e ações de detalhe fora da medição. A serialização do PostgREST hospedado e o plano SQL da nova projeção ficam para a Coleta 2 oficial após os Itens 15 e 17.

**Aceite em 13/12/2026.** A [Coleta 2](ITEM13_COLETA2.md) confirmou redução de 92,64% no corpo das respostas de holerites e 99,67% no de órgãos. O filtro do catálogo teve p95 de 2,10 ms no desktop e 6,00 ms no móvel.

### 15 · Eliminar recálculos redundantes no motor e no render da calculadora — Média

- **Dependência:** Etapa 2 + Item 13 (medição inicial concluída).
- **Localização:** `src/services/agency/engine/AgencyCalculationEngine.ts` (linhas 111–187), `src/services/agency/engine/modules/{abateTetoCalculations,deductionsCalculations,pensionContext,overtimeCalculations,nightShiftCalculations}.ts`, `src/utils/calculations.ts` (`getTablesForPeriod`), `src/components/Calculator/DynamicPayrollForm.tsx` (linhas 84–96) e `src/pages/Calculator.tsx` (linhas 300–367).
- [x] Em `AgencyCalculationEngine.calculateTotal`, calcular `baseComponents`, `overtime`, `nightShift`, `substitution` e `gecc` uma única vez por execução e injetar os resultados resolvidos como contexto interno opcional para `calculateAbateTeto` e `calculateDeductions`.
- [x] Unificar `getTablesForPeriod` (`src/utils/calculations.ts`) com o cache `WeakMap` de `getPeriodData` (`baseCalculations.ts`).
- [x] Memoizar `currentTables` e `pensionParams` em `DynamicPayrollForm.tsx` e passar o `orgSlug` efetivo (em vez de `''`) para `mapStateToAgencyParams` na linha 93.
- [x] Avaliar desmontagem/renderização condicional das etapas ocultas em `Calculator.tsx`, preservando estado e navegação/foco de `CalculatorSearch`.

**Aceite:** Teste unitário no motor comprova que `calculateTotal` executa no máximo 1 vez cada submódulo por rodada mantendo saídas idênticas; medições comparativas do Item 13 confirmam redução de tempo de cálculo/render; `npm run test:all` passa.  
**Cuidados / Recuperação:** Manter parâmetros opcionais nas assinaturas públicas de `calculateDeductions` e `calculateAbateTeto` para preservar compatibilidade com testes unitários isolados.

#### Registro de progresso — Item 15

**13/12/2026 · Implementação concluída sobre a base `1809a5a`.** O motor compartilha os componentes da folha com o abate-teto e as deduções. A interface usa as mesmas tabelas por configuração e período, memoriza os parâmetros previdenciários com o órgão efetivo e monta Observações/Notas na etapa correspondente. As demais etapas permaneceram montadas após a revisão dos estados locais e da navegação por busca.

O teste instrumentado conta uma chamada de cada um dos cinco módulos na folha com abate-teto e confirma o bruto de R$ 48.000,00 e o líquido de R$ 33.483,66. O teste das tabelas confirma o reajuste e o isolamento por período e configuração. A revisão especializada foi favorável. O aceite comparativo de tempo do motor e de renderização depende da Coleta 2 após o Item 17.

**Coleta 2 e aceite.** A medição pareada confirmou redução no tempo do controle completo e na duração mediana dos commits do formulário. O componente hospedeiro passou de 12 para 18 renderizações e o p95 móvel do cenário que termina antes das deduções subiu de 0,60 para 1,10 ms. Esses resultados motivaram a correção no hook e no motor. [Dados e comparação](ITEM13_COLETA2.md).

**Aceite final em 13/12/2026.** Nas três repetições com a correção, o hospedeiro voltou a 12 renderizações, o p95 móvel do caminho bloqueado teve mediana de 0,60 ms e o p95 móvel do controle completo ficou em 1,20 ms, abaixo dos 1,50 ms da referência pareada anterior às otimizações. [Relatório e amostras](ITEM15_ACEITE.md).

### 16 · Unificar invariantes entre `update` e `updateMany` via `applyCalculatorPatch` — Média-Alta *(entrega própria)*

- **Dependência:** Etapa 1 (pode ser entregue em PR independente antes dos refactors dos Itens 14, 15 e 17).
- **Localização:** `src/hooks/calculator/useCalculatorState.ts` (linhas 53–59) e `src/utils/calculatorState.ts` (`applyCalculatorPatch`, linhas 6–15).
- [x] Em `useCalculatorState.ts`, alterar `update` para delegar a `applyCalculatorPatch(prev, { [field]: value })` antes de `invalidateOptionAmountsOnBaseChange`, eliminando a divergência atual em que apenas `updateMany` congela os fallbacks de `pensionRetroEntries` ao mudar `regimePrev` ou `funprespParticipacao`.

**Aceite:** Teste unitário em `tests/calculatorState.test.ts` (e/ou `tests/pensionRetroLinks.test.ts`) confirma que alterar `regimePrev` ou `funprespParticipacao` via `update` produz exatamente o mesmo estado resultante de `updateMany` com `pensionRetroEntries` legados.  
**Cuidados / Recuperação:** Verificar chamadas existentes de `update('pensionRetroEntries', ...)` em `Calculator.tsx` para garantir que a passagem por `applyCalculatorPatch` preserva edições explícitas desse array.

#### Registro de progresso — Item 16

**13/12/2026 · Concluído sobre a base 1809a5a.** A edição individual delega a atualização em lote, que aplica `applyCalculatorPatch` antes de invalidar confirmações. Os dois testes do hook falharam antes da correção e passaram depois. Comparam o estado completo ao trocar regime ou participação, verificam a seleção anterior no retroativo legado e preservam o lançamento vinculado na remoção explícita do outro registro.

Revisão especializada favorável. Em Node 24.12.0 passaram `test:payslip` (47 testes), `test:all` (66/66 arquivos), `typecheck`, `validate:calculator-modules`, `catalog:validate` (104 fichas), `security:scan` e `audit`.

### 17 · Desacoplar gatilho de recálculo (`useCalculatorResults`) e adotar TypeScript estrito incremental — Média

- **Dependência:** Item 12 (remoção de `Calculator_NEW.tsx`) e Item 16 (`update`/`updateMany` unificados).
- **Localização:** `src/hooks/calculator/useCalculatorResults.ts` (linhas 34–84), `src/types/calculatorState.ts` e `tsconfig.json`.
- [x] Separar explicitamente campos de entrada vs derivados (ou gerar o `inputToken` de `useCalculatorResults` automaticamente a partir do recorte de entrada consumido por `mapStateToAgencyParams`, excluindo campos puramente de impressão como `nome`, `lotacao`, `observacoes` e `dadosBancarios`), removendo a lista manual de ~130 dependências.
- [x] Criar `tsconfig.strict.json` (`strict: true`, `noImplicitAny: true`, `strictNullChecks: true`) cobrindo inicialmente `src/services/agency/**` e `src/services/config/**` no passo de `typecheck` do CI, expandindo progressivamente para `src/hooks/**` e `src/utils/**`.

**Aceite:** `npx tsc -p tsconfig.strict.json --noEmit` passa com código `0`; teste automatizado confirma que qualquer campo consumido por `mapStateToAgencyParams` dispara recálculo e que campos puramente de impressão não invalidam `inputToken`; `npm run test:all` verde.  
**Cuidados / Recuperação:** Aplicar `tsconfig.strict.json` por diretórios evita travar entregas na camada de UI legada enquanto o motor/config já ganham segurança de tipos.

#### Registro de progresso — Item 17

**13/12/2026 · Implementado no branch baseado no Item 16.** O gatilho compara os parâmetros do adaptador. Os testes cobrem mudança de competência, alteração do abono antes omitido, dedução de dependentes no IR-EA e edição de campos de impressão. No IR-EA, o mês efetivo é o do cabeçalho da folha.

O comando `typecheck` inclui agora TypeScript estrito nos serviços de agência e configuração. Uma seleção ativa de datas de substituição inválida gera pendência no abate-teto, inclusive quando há bruto manual.

---

## Trilha enxuta de execução (economia de quota)

Quando houver restrição de quota de assinatura, execute o plano em **sessões curtas, isoladas e com ponto de parada limpo** (um problema confirmado por sessão, sem enxames paralelos). O consumo real varia conforme o plano e os ciclos de validação; **use a Sessão 1A para calibrar quanto trabalho cabe na sua assinatura** antes de encadear as seguintes.

| Sessão | Perfil recomendado | Escopo mínimo | Motivo de prioridade e ponto de parada |
| --- | --- | --- | --- |
| **Sessão 1A** *(calibração)* | Modelo leve/médio (1 agente, limite de 1 h) | **Apenas as 5 falhas de cálculo/resultado de `tests/occupationalPay.test.ts`** (parte do Item 01) | Investiga a causa raiz e valida uma correção pequena se a causa ficar clara; calibra o consumo real de quota |
| **Sessão 1B** | Modelo leve/médio (1 agente) | **As 5 falhas de UI restantes do Item 01** (2 em `occupationalPayCard.test.tsx`, 1 em `test-overtime-federal.mjs`, 2 em `calculatorAccordion.test.tsx`) | Fecha o reparo dos testes quebrados sem misturar com CI |
| **Sessão 1C** | Modelo leve/médio (1 agente) | **Item 02** (workflows para **Node 24 LTS**, `engines`/`@types/node`, `tests/nightShift.test.ts`, `npm run test:all` auditável dos 63 arquivos e `validate-calculator-modules.mjs`) | Consolida a rede de segurança no CI em runtime suportado |
| **Sessão 2** | Modelo leve/médio (1 agente) | **Item 10** (sanitização de `.or()` em `payslipService.ts:85`, sem RPC) + **Item 16** (`update` via `applyCalculatorPatch` em `useCalculatorState.ts:53`) | Vitórias rápidas de poucas linhas que eliminam erro de filtro e divergência de estado |
| **Sessão 3A** | Modelo forte (1 agente) | **Item 03** (`nightShift` no abate-teto `out_of_scope` + IR mensal por rubrica com cruzamento de faixa/redutor 2026) | Problema isolado de cálculo e conciliação com aceite próprio |
| **Sessão 3B** | Modelo forte (1 agente) | **Item 04** (GAE/GAS customizada coerente entre bruto, PSS/Funpresp, IRRF, HE e adicional noturno) | Entrega própria com ponto de parada antes das tabelas de IR |
| **Sessão 3C** | Modelo forte (1 agente) | **Item 07** (padronização da borda inclusiva `validTo` nas tabelas de IR) | Entrega focada em vigência temporal com validação direta |
| **Sessão 4** | Modelo forte (1 agente) | **Parte essencial do Item 09** (1 migration pequena com os 2 índices parciais `WHERE valid_to IS NULL` e guardas nas RPCs `admin_version_*_config`, ensaiada em homologação) | Impede que erro operacional de versionamento derrube os simuladores |

### Itens adiáveis sem prejuízo imediato (com 2 órgãos ativos e beta fechado)

- **Etapa 5 (Itens 13, 14, 15 e 17 — desempenho, paginação e `tsconfig.strict.json`):** adiar até a ativação em massa dos órgãos `coming_soon` ou abertura do beta público.
- **Item 08 (harness completo de instalação limpa):** adiar se o foco imediato for aplicar a migration do Item 09 diretamente em homologação/produção já provisionada.

### Práticas operacionais para economizar quota

1. Abrir **uma conversa nova por sessão** (ou usar `/compact` se crescer) para evitar reenvio contínuo de histórico extenso.
2. Trabalhar com **1 agente focado** em poucos arquivos em vez de orquestração com múltiplos subagentes paralelos.
3. Usar **modelo leve (esforço baixo/médio)** nas **Sessões 1A–2** e reservar **modelo forte** apenas para as **Sessões 3A–4** (cálculo e SQL).
4. Reservar **revisão cruzada entre modelos (Gemini ↔ GPT)** exclusivamente para os diffs das **Sessões 3A–4**.

---

## Registro de progresso e retomada

Antes de começar uma sessão, confira o commit atual, leia o item do plano, seu critério de aceite e o último registro correspondente. Retome pela próxima ação registrada. Refaça uma validação quando houver mudança relevante no código ou quando a evidência registrada for insuficiente.

Ao encerrar, acrescente uma nota curta de progresso neste plano, junto ao item. Se a sessão for somente leitura, entregue a nota no chat para ser incluída no plano ou repassada ao próximo agente. Ao trocar entre Gemini e GPT, use a mesma versão do plano e repasse a última nota se ela ainda estiver apenas no chat.

```text
Sessão e item:
Commit analisado e commit da correção, se houver:
Estado (diagnosticado, em andamento, bloqueado ou concluído):
O que foi feito e descoberto:
Validação (comando, versão do Node quando aplicável e resultado):
O que falta e próxima ação:
```

Marque as caixas somente após verificar as ações correspondentes. Atualize o total de itens concluídos no cabeçalho quando o critério de aceite de um item inteiro for atendido. Uma sessão de diagnóstico pode terminar com o item aberto e a próxima ação definida.

---

## Política de execução e encerramento

1. Seguir a ordem **Etapa 1 → Etapa 2 e Etapa 3 *(Item 08 antes de 09 e 10)* → Etapa 4 → Etapa 5 *(Coleta 1 do Item 13 após Etapa 4, antes de 14/15; Coleta 2 após 14/15/17; Item 16 em PR próprio após Etapa 1)***, sem pular a Etapa 1 (ou seguir a **Trilha enxuta de execução** acima quando operar sob limite de quota).
2. Toda alteração em cálculo, incidência ou vigência exige consulta prévia a `/admin/normas` (§6.1), revisão pelo especialista de cálculo/regras (`CODEX_SPECIALISTS.md`) e registro no `CHANGELOG.md` (§1.6).
3. Ao final de cada entrega, executar `npm run typecheck`, `npm run validate:calculator-modules`, `npm run catalog:validate`, `npm run security:scan`, `npm run audit` e `npm run test:all` (em **Node 24 LTS**), além de manter a sincronização automática com `origin/main` (§15).
