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
- **Consignação mensal da coparticipação:** **8,5%** da remuneração líquida do titular desde abril/2025. A base inclui gratificações e remuneração ou proventos de origem ou destino para requisitados ou cedidos. Deduzem-se IRRF, contribuição previdenciária e pensão alimentícia. [NC nº 34/2023 consolidada, art. 8º, §§ 1º e 2º](https://planassiste.mpu.mp.br/o-plan-assiste/normas/normas-cpmplementares/Norma_Complementar_34_Compliada2026.pdf) · [NC nº 42/2025 retificada](https://planassiste.mpu.mp.br/o-plan-assiste/normas/normas-cpmplementares/Norma_complementar_42_RETIFICADA.pdf).
- **Limites anteriores:** R$ 5.930,23 (geral) e R$ 29.659,55 (beneficiários especificados) para atendimentos de maio/2025 a abril/2026. O enquadramento depende da categoria do beneficiário e do atendimento. O art. 8º, § 5º, exclui, entre outros casos, odontologia, medicamentos de alto custo e atendimentos na rede de alto custo.

## Entradas e comportamento na calculadora

- Disponível na etapa **Descontos** (catálogo e atalho rápido) quando `healthPlan.enabled === true`.
- Permite marcar o titular, escolher faixas etárias dos inscritos e estimar a consignação ou importar manualmente o valor de coparticipação em folha já apurado no extrato do programa.
- A estimativa calcula automaticamente a remuneração líquida do titular pela folha simulada (`vencimentos e gratificações permanentes` menos `IRRF`, `contribuição previdenciária oficial`, `abate-teto` e `pensão alimentícia ativa`). O botão **Personalizar cálculo** permite marcar ou desmarcar créditos e abatimentos (inclusive rubricas manuais e valores externos de origem/destino) ou informar manualmente uma remuneração líquida substitutiva. Para vínculo externo pago no órgão de origem sem remuneração na folha, o cálculo exige que a base líquida ou a parcela de origem seja informada em **Personalizar cálculo** (ou o uso do modo extrato).
- Para despesas ainda fora do saldo apurado, informe uma linha por beneficiário e bimestre, o mês do atendimento, o acumulado já computado no mesmo bimestre e os valores sujeitos e excluídos do limite individual. A coparticipação de livre escolha abatida diretamente do reembolso fica fora da folha, conforme o art. 8º, § 9º.
- A contribuição simulada usa a tabela por faixa etária. Os acréscimos especiais de contribuição dos §§ 1º e 2º do art. 7º ainda não são modelados.
- **Pendência bloqueante:** competências anteriores a `04/2026` (sem tabela cadastrada no banco) retornam `status: 'pending'` e bloqueiam resultado definitivo e exportação até seleção de competência coberta ou remoção do card.

## Fórmula e incidências

- Para cada beneficiário, a parcela sujeita ao limite individual fica restrita ao saldo disponível no bimestre. Some as despesas excluídas do limite e o saldo já apurado, sem duplicar cobranças.
- `teto_coparticipacao = arredondar(remuneracao_liquida_titular * taxa_configurada)`
- `desconto_folha = mensalidades + fundo_garantidor + min(coparticipacao_apurada, teto_coparticipacao)`
- O excedente da coparticipação é exibido como saldo para os meses seguintes. No modo extrato, o valor informado é a parcela em folha já apurada pelo programa.
- O desconto reduz exclusivamente o líquido a receber. As bases de IRRF, PSS, INSS e Funpresp são apuradas antes desse desconto.
