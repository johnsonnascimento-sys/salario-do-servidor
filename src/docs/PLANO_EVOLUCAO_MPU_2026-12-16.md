# Plano Consolidado de Evolução da Calculadora do MPU (5 Ondas)

> **Data:** 16 de dezembro de 2026  
> **Entrega original:** PRs [#55](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/55) a [#59](https://github.com/johnsonnascimento-sys/salario-do-servidor/pull/59), integrados à `main`.
> **Revisão:** 17/12/2026. As correções abaixo estão versionadas em migrações incrementais. A aplicação delas no banco de produção ainda requer confirmação.
>
> **Banco Supabase (produção):** projeto `govzmfpwrbsmqgzjtfmt`  
> **Fontes consolidadas:** dossiê original (`Normas_Servidores_MPU_2026.md`, incl. Anexo editorial de 16/12/2026), documento de referência [Google Docs](https://docs.google.com/document/d/1Bi_BTkYonThWGCY0BLfcrO0tkNnsbIUgtq_jyBZocU8/edit) e auditoria do PR #55.

---

## Visão Geral das 5 Ondas

```mermaid
flowchart LR
  W1["Onda 1<br/>Precisão, CNE e Revisão Normativa<br/>(PR #55 + ajuste corretivo)"] --> W2["Onda 2<br/>Adicionais Ocupacionais e Noturno<br/>(Insalubridade, Periculosidade, Raio-X)"]
  W2 --> W3["Onda 3<br/>Perfis de Comissão (CC/CNE)<br/>e Opção de 65%"]
  W3 --> W4["Onda 4<br/>Plan-Assiste (abril/2026)<br/>e Auxílio-Moradia Híbrido"]
  W4 --> W5["Onda 5<br/>GECC (Portaria 652/2012)<br/>e Diárias / Veículo Próprio"]
```

---

## Regras Transversais Obrigatórias (`PROJECT_RULES.md`)

1. **Arquitetura orientada a dados (`org > power > global`):** toda regra numérica, alíquota, tabela, texto de ajuda, parâmetro de elegibilidade e vigência deve residir no catálogo/banco (`org_config`, `power_config`, seeds e migrações), nunca hardcoded para o órgão MPU no motor genérico.
2. **Qualidade e limite de arquivo:** arquivos em `src/` devem permanecer abaixo de **450 linhas**, sem duplicação de lógica e com preservação dos comentários/docstrings existentes.
3. **Validação normativa (Seção 6.1):** toda norma citada em `mpu.json`, `helps`, UI ou docs deve conter link oficial verificado ou justificativa de fonte primária.
4. **Migration incremental após aplicação:** a migration `20261216190000_mpu_wave1_precision_cne_normas.sql` já foi aplicada no Supabase (`govzmfpwrbsmqgzjtfmt`). Não editar migrations já aplicadas; ajustes corretivos da Onda 1 entram em nova migration incremental (`20261216193000_mpu_wave1_normative_revisions.sql`).
5. **Ambiente Windows / PowerShell:** executar scripts com `npm.cmd run ...` e encadear comandos com `;` verificando `$LASTEXITCODE`.

---

## Onda 1 — Precisão, CNE e Revisão Normativa (PR #55)

### A. Já implementado e validado no PR #55 (`6bd5ba9`)
- Arredondamento em centavos antes da incidência de gratificações (`round_base_before_gratification`).
- Suporte a `funcoes_by_period` incluindo **CNE** (Cargo de Natureza Especial) com respectivas vigências e bases.
- Restrição de **Gratificação de Perícia** exclusivamente para o cargo de Analista.
- Guarda de AQ (Adicional de Qualificação) no cálculo de hora extra e adicional noturno.
- Textos de ajuda atualizados, `mpu.json`, `GAE_GAS.md`, `CHANGELOG.md`, `tests/mpuCalculator.test.ts`, `tests/gratificationCard.test.tsx`, `tests/benefitHelp.test.tsx`, `supabase/tests/baseline_install.sql` e migration `supabase/migrations/20261216190000_mpu_wave1_precision_cne_normas.sql` (aplicada no projeto `govzmfpwrbsmqgzjtfmt`).

### B. Ajustes corretivos integrados no PR #55
> Originados da revisão normativa de 16/12/2026 (`Normas_Servidores_MPU_2026.md`, Anexo editorial).

1. **Substituir referência revogada de Jornada/Recesso (`Portaria PGR/MPU nº 707/2006`):**
   - A `Portaria PGR/MPU nº 707/2006` foi **revogada** pela **Portaria PGR/MPU nº 78/2019**.
   - Atualizar referências em `mpu.json`, ajudas e docs para `Portaria PGR/MPU nº 78/2019`:
     - Regra geral: 40h/semana (divisor 200), 7h/dia + até 5h de sobreaviso.
     - Médicos: 20h/semana (divisor 100); demais carreiras da saúde: 30h/semana (divisor 150).
     - Banco de horas ordinário: 40h; banco de recesso: proporção 2:1 até 30 de novembro do ano seguinte.
     - Registrar nota prospectiva da **Portaria PGR/MPU nº 121/2026** (ausências para consultas/exames a partir de `01/01/2027`).
2. **Corrigir fundamento e cálculo de Auxílio-Transporte:**
   - A `Portaria PGR/MPU nº 93/2022` apenas revogou atos antigos (de 1992/1998).
   - O ato específico vigente é a **Portaria PGR/MPU nº 350/2010**, alterada pela **Portaria PGR/MPU nº 151/2024**:
     - Desconto de **6%** sobre vencimento básico proporcional a **22 dias** (ou sobre a remuneração do CC para ocupantes sem vínculo efetivo).
     - Pagamento proporcional aos dias presenciais em regime híbrido ou de escala.
3. **Atualizar fundamento completo do Auxílio Pré-Escolar:**
   - Consolidar referência às **Portaria PGR/MPU nº 33/2026** (`R$ 1.288,47` desde `01/05/2026`) e **Portaria PGR/MPU nº 629/2011 consolidada**:
     - Devido até o mês do 6º aniversário (ou até `31/12` caso complete 6 anos após `31/03`).
     - Registrar revogação das antigas cotas de custeio por faixa do art. 3º.
4. **Completar notas normativas de GAS, AQ, Projeto e Vetos/Leis:**
   - Cursos anuais obrigatórios da GAS (40h) **não** pontuam para AQ (`Portaria PGR/MPU nº 52/2024`, arts. 14 e 17; `Portaria PGR/MPU nº 64/2026`).
   - Gratificação de Projeto possui teto de **365 dias corridos** por servidor (`Portaria PGR/MPU nº 346/2025`, art. 12, § 1º; `Portaria PGR/MPU nº 47/2026`, art. 12-A, § 4º, mensal TI).
   - Referenciar `Lei nº 13.316/2016`, `Lei nº 15.373/2026` e tramitação do **Veto nº 17/2026**.
5. **Migration incremental corretiva:**
   - `supabase/migrations/20261216193000_mpu_wave1_normative_revisions.sql`

---

## Onda 2 — Adicionais Ocupacionais e Adicional Noturno (Concluída e mesclada via PR #56 em 16/12/2026)

- **Escopo funcional e normativo implementado:**
  - Modelagem data-driven de **Insalubridade** (5%, 10% e 20%), **Periculosidade** (10%), **Irradiação Ionizante** (5%, 10% e 20%, `Decreto nº 877/1993` c/c `Lei nº 8.270/1991`, art. 12, § 1º) e **Raios X / Substâncias Radioativas** (10%), com classificação para o teto remuneratório em `power_config('MPU').occupational_ceiling` (`Resolução CNMP nº 10/2006`, art. 4º). O art. 68, § 1º, da Lei nº 8.112/1990 veda a acumulação de insalubridade e periculosidade. O simulador comporta uma modalidade por competência no MPU. Combinações com irradiação ou raios X dependem de análise dos requisitos e orientação da folha.
  - Habilitação do **Adicional Noturno** ordinário e da **Hora Extra Noturna** (`adicional_noturno`) com acréscimo de 25%, hora reduzida de 52m30s, divisores parametrizados da `Portaria PGR/MPU nº 78/2019` (`200`, `150`, `100`) e aviso de dedicação integral para FC/CC/CNE (`Lei nº 8.112/1990`, art. 19, § 1º).
  - Consistência da guarda de AQ de graduação (5%) para Analista no contexto previdenciário (`pensionContext.ts`) e na composição personalizável de adicionais ocupacionais (`buildOccupationalComposicaoBase`), além da guarda de Gratificação de Perícia para Técnico.
- **Migration aplicada:**
  - `supabase/migrations/20261216200000_mpu_wave2_occupational_and_night_shift.sql`

---

## Onda 3 — Perfis de Comissão (CC/CNE Sem Vínculo) e Verificação da Opção de 65% (Concluída em 16/12/2026)

- **Escopo funcional e normativo implementado:**
  - Suporte explícito aos perfis **Cargo em Comissão (CC-1 a CC-7 e CNE) sem vínculo efetivo (`exclusive_cj`)** e **Cargo efetivo ou emprego público fora do MPU (`external`)**, com tabelas integrais oficiais nas duas vigências (`02/2025–06/2026`, `Lei nº 14.524/2023`, e `07/2026+`, `Lei nº 15.373/2026`, Anexos II–IV) em `power_config('MPU').commission_rules` e ativação em `org_config('mpu').commission_rules.enabled: true`:
    - Remuneração integral pelo valor do CC/CNE sem VB/GAMPU/AQ/GAS de carreira efetiva.
    - Regime previdenciário RGPS / INSS progressivo até o teto (`global_config.rgps_tables`, `Lei nº 8.212/1991`, art. 12, I, `"g"`, e art. 20) sem PSS/Funpresp.
    - Base específica de Auxílio-Transporte (6% sobre a remuneração integral do CC/CNE proporcional a 22 dias, `Portaria PGR/MPU nº 350/2010` + `Portaria PGR/MPU nº 151/2024`).
  - **Resultado da verificação normativa da opção de 65% vs. "teto de 75%":**
    - Confirmado no art. 18, § 2º, da **Lei nº 13.316/2016**, na **Portaria PGR/MPU nº 32/2019** e nos Anexos II–IV da **Lei nº 15.373/2026** que o servidor efetivo/cedido nomeado para CC-1 a CC-7 ou CNE pode optar pela remuneração do cargo efetivo/origem acrescida de **65%** do valor integral do CC/CNE (`cj_option_rate: 0.65`) ou pelo valor integral (100%), **não existindo trava legal de 75%** no MPU.
    - Suporte opcional data-driven `cj_option_cap_rate` (`cjOptionCapRate`) adicionado a `CommissionPayVersion` para eventual outro poder, mantido indefinido no MPU e no PJU.
- **Migration aplicada:**
  - `supabase/migrations/20261216210000_mpu_wave3_commission_profiles.sql`

---

## Onda 4 — Plan-Assiste (abril/2026) e Auxílio-Moradia Híbrido (Concluída em 17/12/2026)

### A. Plan-Assiste — Tabela Oficial por Faixa Etária (vigência 01/04/2026)
> Fonte: Boletim de Serviço do MPU de 08/04/2026 — Normas Complementares nº 47 e nº 49.

| Faixa etária | Titulares e dependentes (R$) | Beneficiários especiais (R$) |
| :--- | :---: | :---: |
| `00–18` | `222,11` | `756,04` |
| `19–23` | `345,09` | `776,88` |
| `24–28` | `477,28` | `890,58` |
| `29–33` | `480,94` | `947,42` |
| `34–38` | `504,81` | `1.155,84` |
| `39–43` | `556,21` | `1.231,64` |
| `44–48` | `605,75` | `1.477,97` |
| `49–53` | `776,63` | `1.838,00` |
| `54–58` | `837,06` | `2.501,18` |
| `59 ou +` | `1.070,18` | `2.662,25` |

- **Parâmetros complementares obrigatórios do Plan-Assiste:**
  - **Fundo Garantidor de Cobertura:** `R$ 9,00` mensais por titular.
  - **Limite individual bimestral de coparticipação (desde maio/2026):** `R$ 6.183,00` (regra geral) e `R$ 30.923,00` (beneficiários especificados).
  - **Consignação mensal de coparticipação:** `8,5%` sobre a remuneração líquida do titular, conforme art. 8º, §§ 1º e 2º, da NC nº 34/2023, com a redação da NC nº 42/2025. Mensalidades e Fundo Garantidor são somados integralmente.
  - Seletor/calculadora de dependentes por faixa etária (titular + dependentes + beneficiários especiais) com estimativa do desconto pela base líquida informada ou lançamento da parcela já apurada no extrato. Para estimar despesas novas, o limite individual segue a data do atendimento e considera o acumulado do beneficiário no bimestre. Consulte [Plano de Saúde](regras/PLANO_SAUDE.md).

### B. Auxílio-Moradia Híbrido (`Portaria PGR/MPU nº 7/2025`, Anexo I)
- Suporte às modalidades integral (`Portaria PGR/MPU nº 653/2013`, `25%` do valor integral de `CC-4..CC-7` e `CNE` com piso legal de `R$ 1.800,00`) e híbrida (`dias presenciais × 25% do valor integral do cargo ÷ dias úteis no mês`, limitado ao comprovante/nota fiscal e com declaração de não acumulação), implementada em `housingAllowanceCalculations.ts` e `HousingAllowanceCard.tsx`.

- **Migration aplicada:**
  - `supabase/migrations/20261216220000_mpu_wave4_health_and_housing_allowance.sql`

---

## Onda 5 — GECC (Portaria PGR/MPU nº 652/2012) e Diárias / Veículo Próprio (Concluída em 17/12/2026)

### A. Gratificação por Encargo de Curso ou Concurso (GECC)
> Fonte: `Portaria PGR/MPU nº 652/2012 consolidada`, art. 20, § 4º — percentuais aplicados sobre o **maior vencimento básico da APF** (`R$ 32.504,91`), além da `Portaria PGR/MPU nº 170/2024` (Anexo IV: 17 atividades, incluindo limite de até 40 questões objetivas e 2 discursivas e equivalência de 30 min por questão/bloco no limite anual).

| Escolaridade / Titulação | Presencial (% por hora) | A distância (% por hora) |
| :--- | :---: | :---: |
| Ensino médio ou técnico | `0,68%` | `0,34%` |
| Graduação | `0,78%` | `0,39%` |
| Especialização | `1,00%` | `0,50%` |
| Mestrado | `1,18%` | `0,59%` |
| Doutorado | `1,34%` | `0,67%` |
| Pós-doutorado | `1,54%` | `0,77%` |

- **Limites operacionais da GECC implementados:**
  - **Limite ordinário:** `120 horas/exercício` (com conversão automática de `30 min = 0,5h` para questões e blocos de intérprete).
  - **Ampliação excepcional:** até `+120 horas` (total de 240h) mediante justificativa excepcional e autorização prévia.
  - **Limites por atividade (Anexo IV):** validação data-driven de `maxUnitsPerEntry` (`40` questões objetivas, `2` discursivas, `20h` coordenação/assistência de seleção, `5h` fiscal/plantonista), adicional de planejamento até `30%` na instrutoria presencial e tributação em IR mensal ou RRA sem incidência previdenciária ou teto.

### B. Diárias e Indenização de Transporte com Veículo Próprio (`Portaria PGR/MPU nº 41/2014 consolidada` e `Portaria PGR/MPU nº 28/2025`)
- **Diárias (arts. 1º, 6º e 7º e Anexo I):** valores nominais vigentes (`R$ 763,60` Analista/CC-1..4; `R$ 624,76` Técnico/FC-1..3; `95%` PGR para CC-5..7/CNE), teto nacional de servidores de **`R$ 1.085,00`** (art. 6º, § 7º), indenização adicional por trecho de **`15%`** da diária do PGR (`R$ 231,83` / `R$ 463,66`), assessoramento técnico direto (`60%`) e especial (`80%`) a membro do MPU, equipe de trabalho, meia diária no retorno e descontos obrigatórios de Auxílio-Alimentação e Auxílio-Transporte por dia útil com diária paga.
- **Veículo próprio:** indenização de **`R$ 1,53/km`**, limitada a **`1.000 km` por viagem** (`R$ 1.530,00`, art. 6º, § 3º, Portarias nº 32/2018 e nº 111/2019), integrada ao bloco separado de Diárias no motor, no card, no resumo e na exportação.

- **Migration aplicada:**
  - `supabase/migrations/20261216230000_mpu_wave5_gecc_and_dailies.sql`

---

## Revisão das cinco ondas — 17/12/2026

| Onda | Resultado da revisão | Evidência |
| --- | --- | --- |
| 1 | Auxílio-transporte por dias presenciais em regime híbrido ou escala, com opção de informar despesas e dias elegíveis e com preservação do lançamento mensal. A cota-parte é proporcional aos dias elegíveis na modalidade por dias. | Arts. 2º e 4º-A da Portaria PGR/MPU nº 350/2010, com alteração pela Portaria nº 151/2024. Migração `20261217141000_mpu_transport_attendance.sql` e [Auxílio-Transporte](regras/AUXILIO_TRANSPORTE.md). |
| 2 | Rótulos de irradiação ionizante usam a classificação e o percentual configurado na competência. Revalidados adicional noturno, periculosidade e adicionais ocupacionais. O catálogo distingue a vedação legal de acumular insalubridade e periculosidade da limitação atual do simulador para outras combinações. | Decreto nº 877/1993, Lei nº 8.270/1991, art. 12, e Lei nº 8.112/1990, art. 68, § 1º. Migração `20261217141500_mpu_occupational_normative_scope.sql`. |
| 3 | GAS de segurança ou pesquisa para vínculos externos elegíveis mediante designação formal. Comissão usa Analista A1 e função de confiança de efetivo externo usa Técnico A1. CNE e emprego público externo sem cargo efetivo ficam fora dessa regra de GAS. | Lei nº 13.316/2016, art. 17, e Portaria PGR/MPU nº 61/2016, arts. 10 e 11. Migração `20261217152000_mpu_commission_gas.sql`. |
| 4 | Mensalidades e Fundo Garantidor integrais. Consignação de coparticipação sobre a remuneração líquida do titular. Limite bimestral individual por data de atendimento, com separação das despesas excluídas. Fórmula do auxílio-moradia híbrido conferida. | NC nº 34/2023, art. 8º, §§ 1º a 5º, NC nº 42/2025, NC nº 47/2026, NC nº 49/2026 e Portaria PGR/MPU nº 7/2025, Anexo I. Migração `20261217150000_mpu_plan_assiste_coparticipation.sql`. |
| 5 | GECC exige confirmação da autorização excepcional acima de 120h e considera os limites das atividades por concurso ou seleção. Diárias descontam os auxílios aplicáveis e incluem o adicional por trecho no teto unitário do dia correspondente. Com voo regular, o cálculo do veículo próprio exige a comparação documentada do custo total com o transporte aéreo. | Portaria PGR/MPU nº 652/2012, art. 20, Portaria nº 170/2024, Anexo IV, e Portaria nº 41/2014, arts. 6º e 15. Migração `20261217153000_mpu_wave5_travel_gecc_corrections.sql`. |

A revisão separa as referências normativas das informações declaradas para estimar a folha. A remuneração líquida do titular do Plan-Assiste, o ato formal de designação para GAS e os custos de viagem podem depender de documentos externos à simulação.

**Limites de cobertura identificados na revisão:** o simulador ainda não modela os acréscimos à contribuição mensal do Plan-Assiste dos §§ 1º e 2º do art. 7º da NC nº 34/2023. A opção de GAS formal introduzida nesta revisão cobre os vínculos de CC e FC descritos no quadro.

## Referências Normativas Oficiais Verificadas

| Norma / Documento | Objeto no Plano | Link Oficial Verificado |
| :--- | :--- | :--- |
| Lei nº 13.316/2016 | Carreira e remuneração do MPU (VB, GAJ, AQ, FCs/CCs, opção de 65% no art. 18, § 2º) | [planalto.gov.br](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13316.htm) |
| Lei nº 14.524/2023 | Parcela fev/2025 das tabelas de VB, FC e valores integrais de CC/CNE | [planalto.gov.br](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14524.htm) |
| Lei nº 15.373/2026 | Reajuste e alterações remuneratórias MPU 2026 | [planalto.gov.br](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/L15373.htm) |
| Lei nº 8.212/1991 | Enquadramento no RGPS para ocupante de CC/CNE sem vínculo efetivo (art. 12, I, `"g"`) | [planalto.gov.br](https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm) |
| Portaria PGR/MPU nº 32/2019 | Opção remuneratória de CC/CNE (65% ou integral) e substituição | [mpf.mp.br](https://www.mpf.mp.br/pgr/transparencia) |
| Veto nº 17/2026 | Tramitação legislativa de dispositivos vetados | [congressonacional.leg.br](https://www.congressonacional.leg.br/propostas-legislativas/vetos/-/veto/detalhe/18129) |
| Portaria PGR/MPU nº 131/2025 | PGDC (arts. 30–34) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/31d0806f-feda-421c-97a7-3095523ed551/content) |
| Portaria PGR/MPU nº 61/2016 | GAS (arts. 10–13 e 25) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/ab71c2c9-fadb-4bb5-a336-52f542ed869f/content) |
| Portaria PGR/MPU nº 64/2026 | GAS — atualização / capacitação anual 40h | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/repositorio/bitstreams/fe5bf2a3-dca4-4f23-84d1-7fe47b14105c/download) |
| Portaria PGR/MPU nº 52/2024 | AQ (arts. 14 e 17 — não cômputo de curso anual da GAS) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/repositorio/bitstreams/d6bd3d69-a893-4bc9-bcad-22da5d42f5fd/download) |
| Portaria PGR/MPU nº 346/2025 | Gratificação de Projeto (art. 12, § 1º — limite 365 dias) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/repositorio/bitstreams/8e9b62e7-1f4e-4fea-8bf2-b36ffee73251/download) |
| Portaria PGR/MPU nº 47/2026 | Gratificação de Projeto mensal TI (art. 12-A, § 4º) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/repositorio/bitstreams/3d332fb1-7871-4335-9b33-8e985d5060a4/download) |
| Portaria PGR/MPU nº 33/2026 | Auxílio Pré-Escolar R$ 1.288,47 (desde 01/05/2026) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/repositorio/bitstreams/11568c67-3ca5-4c59-935a-0d9ed81c2499/download) |
| Portaria PGR/MPU nº 629/2011 consolidada | Pré-Escolar (até 6º aniversário / 31 dez; revoga cotas art. 3º) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/repositorio/bitstreams/02e13e04-f963-4d2a-a3c5-0366a2474dac/download) |
| Portaria PGR/MPU nº 93/2022 | Revogação de atos antigos de Auxílio-Transporte | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/repositorio/bitstreams/50ba78d6-42cb-456b-b5c7-b333b23d9e65/download) |
| Portaria PGR/MPU nº 350/2010 (alt. nº 151/2024) | Auxílio-Transporte vigente (6% / 22 dias / CC / híbrido) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/96121978-2b52-44fb-8e61-8a562436db58/content) |
| Portaria PGR/MPU nº 41/2014 consolidada | Diárias (art. 6º) e veículo próprio (R$ 1,53/km) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/0257da95-b657-4206-83ab-91e845c0e17a/content) |
| Portaria PGR/MPU nº 7/2025 | Auxílio-Moradia híbrido (Anexo I) | [basedeconhecimento.cgu.gov.br](https://basedeconhecimento.cgu.gov.br/bitstreams/af94fdb5-2a24-4426-abab-78135f985574/download) |
| Norma Complementar Plan-Assiste nº 34/2023 consolidada | Contribuição por faixa e regras de coparticipação, arts. 7º e 8º | [Plan-Assiste MPU](https://planassiste.mpu.mp.br/o-plan-assiste/normas/normas-cpmplementares/Norma_Complementar_34_Compliada2026.pdf) |
| Norma Complementar Plan-Assiste nº 42/2025 retificada | Consignação mensal de 8,5% e limites bimestrais até abril/2026 | [Plan-Assiste MPU](https://planassiste.mpu.mp.br/o-plan-assiste/normas/normas-cpmplementares/Norma_complementar_42_RETIFICADA.pdf) |
| Boletim de Serviço MPU (08/04/2026) | Plan-Assiste — NCs nº 47 e nº 49 (tabelas abril/2026) | [transparencia.mpf.mp.br](https://transparencia.mpf.mp.br/conteudo/diarios-e-boletins/boletim-de-servico-do-mpu-extras/2026/boletim-de-servico-do-mpu-extras_2026_04_1s.pdf/at_download/file) |
| Portaria PGR/MPU nº 78/2019 | Jornada, divisores e recesso (revogou nº 707/2006) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/e0800566-72cd-4ff5-b902-7605b34a72b9/content) |
| Portaria PGR/MPU nº 121/2026 | Ausências para consultas/exames (a partir de 01/01/2027) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/d3ba89db-f194-455f-9c7f-c585a8ab431c/content) |
| Portaria PGR/MPU nº 652/2012 consolidada | GECC (art. 20, § 4º — maior VB APF R$ 32.504,91) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/63a8d424-0034-461e-ae4b-08923b62dd2c/content) |
| Portaria PGR/MPU nº 170/2024 | GECC (Anexo IV — máx. 40 questões objetivas e 2 discursivas) | [biblioteca.mpf.mp.br](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/f96f1f02-9d73-4edf-b742-7290e6c562b9/content) |

---

## Matriz de Verificação por Onda

Em todas as ondas (inclusive ajuste corretivo da Onda 1), executar obrigatoriamente antes de abrir/atualizar PR:

1. **Testes unitários e de regressão do MPU e módulos:**
   - `npm.cmd run test:mpu`
   - `npm.cmd run test:gratification`
   - `npm.cmd run test:calculator-modules`
   - `npm.cmd run test:remuneration-models`
   - `npm.cmd run test:all`
2. **Validação de catálogo, regras arquiteturais e build:**
   - `npm.cmd run validate:calculator-modules`
   - `npm.cmd run catalog:validate`
   - `npm.cmd run audit`
   - `npm.cmd run build`
3. **Banco de dados (Supabase):**
   - Aplicar migration incremental no projeto `govzmfpwrbsmqgzjtfmt` (ou validar em branch/local conforme etapa) e conferir `supabase/tests/baseline_install.sql` / `npm.cmd run test:clean-install`.
4. **Conferência de CI no GitHub:**
   - Aguardar todas as verificações obrigatórias do PR (`Padrão dos módulos da calculadora`, `Instalação e reaplicação no Supabase local` quando o PR altera `supabase/`, `Varredura de segredos, cabeçalhos e dependências`, `Vercel`).

---

## Critérios de Re-Planejamento

Acionar revisão do plano antes de prosseguir se ocorrer qualquer um dos sinais abaixo:

1. **Mudança legislativa ou derrubada/manutenção de veto:** alteração superveniente no **Veto nº 17/2026** ou publicação de nova Portaria PGR/MPU que modifique tabelas de VB, GAJ, CNE, Pré-Escolar, Plan-Assiste ou teto de APF da GECC.
2. **Quebra de isolamento data-driven:** necessidade aparente de introduzir regra exclusiva do MPU hardcoded no motor genérico fora do padrão `org > power > global`.
3. **Estouro de limite estrutural:** qualquer arquivo em `src/` ultrapassando **450 linhas** sem extração modular clara.
4. **Divergência de migration aplicada:** necessidade de corrigir objeto de migration já aplicada em `govzmfpwrbsmqgzjtfmt` sem criação de nova migration incremental.
5. **Falha persistente em suíte ou CI:** duas tentativas consecutivas com erro em `test:clean-install`, `validate:calculator-modules`, `catalog:validate` ou `audit`.
