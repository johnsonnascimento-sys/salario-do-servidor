# Plano de Saúde (Plan-Assiste)

As regras comuns estão em [PROJECT_RULES.md](../../../PROJECT_RULES.md).

## Fundamento normativo e escopo

O módulo implementa o desconto em folha de plano de saúde de forma 100% data-driven a partir de `power_config.health_plan_rules`, `org_config.configuration.health_plan_rules` e `org_capabilities.healthPlan`, habilitado para o **MPU**:

- **Normas Complementares nº 47 e nº 49, de 7 de abril de 2026** (publicadas no [Boletim de Serviço do MPU Extra de 08/04/2026](https://transparencia.mpf.mp.br/conteudo/diarios-e-boletins/boletim-de-servico-do-mpu-extras/2026/boletim-de-servico-do-mpu-extras_2026_04_1s.pdf/at_download/file)):
  - **Tabela por faixa etária vigente desde 01/04/2026:**
    - `00–18`: R$ 222,11 (titulares/dependentes) · R$ 756,04 (beneficiários especiais)
    - `19–23`: R$ 345,09 · R$ 776,88
    - `24–28`: R$ 477,28 · R$ 890,58
    - `29–33`: R$ 480,94 · R$ 947,42
    - `34–38`: R$ 504,81 · R$ 1.155,84
    - `39–43`: R$ 556,21 · R$ 1.231,64
    - `44–48`: R$ 605,75 · R$ 1.477,97
    - `49–53`: R$ 776,63 · R$ 1.838,00
    - `54–58`: R$ 837,06 · R$ 2.501,18
    - `59 ou +`: R$ 1.070,18 · R$ 2.662,25
  - **Fundo Garantidor de Cobertura (FGC):** **R$ 9,00** mensais por titular (Norma Complementar nº 49/2026).
  - **Limites individuais bimestrais de coparticipação (desde maio/2026):** **R$ 6.183,00** (regra geral) e **R$ 30.923,00** (beneficiários especificados).
  - **Teto mensal de desconto em folha:** **7,5%** da remuneração do **Analista do MPU C-13** (`R$ 1.672,59` de abril a junho/2026; `R$ 1.806,39` a partir de julho/2026).

## Entradas e comportamento na calculadora

- Disponível na etapa **Descontos** (catálogo e atalho rápido) quando `healthPlan.enabled === true`.
- Permite marcar/desmarcar o titular (com seleção da faixa etária e inclusão automática de `R$ 9,00` de FGC), adicionar/remover dependentes e beneficiários especiais em qualquer das 10 faixas etárias, informar coparticipação mensal e alternar a aplicação do teto mensal em folha.
- **Pendência bloqueante:** competências anteriores a `04/2026` (sem tabela cadastrada no banco) retornam `status: 'pending'` e bloqueiam resultado definitivo e exportação até seleção de competência coberta ou remoção do card.

## Fórmula e incidências

- `total_bruto = mensalidade_titular + soma_dependentes + soma_beneficiarios_especiais + fundo_garantidor (se titular incluído) + coparticipacao`
- `teto_folha = arredondar((vb_analista_c13 + gampu_analista_c13) * 0,075)`
- Quando `aplicarTetoFolha` está ativo e `total_bruto > teto_folha`, o desconto efetivo em folha é limitado a `teto_folha`, exibindo o excedente de forma transparente no resumo e na memória de exportação (PDF/Excel).
- **Incidências:** reduz exclusivamente o líquido a receber; **não deduz** da base mensal de IRRF, PSS, INSS nem Funpresp.
