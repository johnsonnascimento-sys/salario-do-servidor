# Empréstimos consignados e margem consignável

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e os módulos relacionados quando a mudança os afetar.

## 1. Base normativa

- **Lei nº 14.509, de 27 de dezembro de 2022** (arts. 2º e 5º): estabelece o duplo teto para servidores públicos federais civis ativos e inativos (incluindo o PJU e o MPU):
  - **45%** da base de incidência para consignações facultativas, divididos legalmente em **35%** para empréstimos e demais descontos autorizados, **5%** exclusivos para cartão de crédito consignado e **5%** exclusivos para cartão consignado de benefício.
  - **70%** de trava global, somando descontos obrigatórios e facultativos.
- **MP nº 1.355/2026**: perdeu eficácia em 31/08/2026 (Ato Declaratório CN nº 89/2026), restabelecendo integralmente o teto legal de 45%.
- **Decreto nº 8.690/2016** (referência operacional federal) e atos próprios dos tribunais do PJU (ex.: **CNJ PP nº 0004746-37.2020.2.00.0000**, **Resolução CSJT nº 199/2017**): admitem a exclusão de planos de saúde do cômputo da margem facultativa de 45%, mantendo-os apenas na trava global de 70%.

## 2. Configuração data-driven

Os parâmetros oficiais vêm exclusivamente de `global_config` na chave `consignable_margin` (migration `20270101210000_global_config_consignable_margin.sql`):

- `facultative_rate`: `0.45`
- `global_cap_rate`: `0.70`
- `slices`: `{ loans: 0.35, credit_card: 0.05, benefit_card: 0.05 }`
- `default_health_plan_mode`: `"global_only"`
- `source`: referência legal da Lei nº 14.509/2022.

Nenhum percentual oficial fica hardcoded na UI. Se `consignable_margin` estiver ausente em runtime, o motor retorna `status: 'pending'` para o cálculo da margem e mantém a dedução dos empréstimos informados.

## 3. Fórmulas e composição padrão

1. **Base de incidência ($B$):** soma dos créditos selecionados.
   - **Marcados por padrão:** Vencimento/Subsídio, GAJ, FC/CJ/CNE, Remuneração de origem, AQ Título, AQ Treinamento, Gratificação Específica (GAE/GAS), VPNI e ATS.
   - **Desmarcados por padrão (disponíveis em Personalizar Cálculo):** Abono de Permanência, Horas Extras, Substituição, Adicional Noturno, Adicionais Ocupacionais, GECC, GAACTA, Licença Compensatória, 13º Salário, Férias (1/3), auxílios/indenizações, diárias e cards manuais de Crédito (`tipo: 'C'`).
2. **Descontos obrigatórios ($O$):** entram apenas na trava global de 70%.
   - **Marcados por padrão:** IRRF mensal, Previdência oficial (PSS / INSS mensal), Pensão Alimentícia e Abate-Teto.
   - **Disponíveis em Personalizar Cálculo:** cards manuais de Débito (`tipo: 'D'`) e valor adicional livre.
3. **Outros descontos facultativos ($F$):** cada item pode ser configurado como `'none'` (não considerar), `'global_only'` (apenas nos 70%) ou `'both'` (nos 45% e nos 70%).
   - **Padrão:** Plano de Saúde (`global_only`) e Funpresp (`global_only`).
   - Um card manual de Débito marcado como obrigatório no Bloco 2 é automaticamente excluído do Bloco 3 para evitar dupla contagem.
4. **Limites e folgas (calculados em centavos):**
   - `facultativeLimit = B × facultativeRate` (padrão 45%, editável na UI para mais ou para menos; novas simulações/cards abrem sempre em 45%; holerites salvos preservam o percentual editado).
   - `globalLimit = B × globalCapRate` (70% fixo pela norma).
   - `facultativeUsed = loansTotal + otherFacultative45`
   - `globalUsed = mandatoryTotal + loansTotal + otherFacultative45 + otherFacultativeGlobalOnly`
   - `facultativeAvailable = facultativeLimit - facultativeUsed`
   - `globalAvailable = globalLimit - globalUsed`
   - `effectiveAvailable = min(facultativeAvailable, globalAvailable)`

## 4. Impacto no contracheque e margem negativa

1. Cada empréstimo lançado no card **Empréstimos** reduz efetivamente o líquido da folha e gera linha própria (`type: 'D'`) no Resultado, no PDF e no Excel (`EMPRÉSTIMO CONSIGNADO — <DESCRIÇÃO>` ou `EMPRÉSTIMO CONSIGNADO #N`).
2. Quando o novo módulo está ativo, o campo escalar legado `state.emprestimos` não é somado em `discounts` (`stateToParams.ts`) nem exibido como linha duplicada em `calculatorResultRows.ts`.
3. Ultrapassar 45% ou 70% gera alertas visuais e avisos na memória de exportação **sem bloquear** o cálculo da folha. A limitação administrativa em folha não extingue o saldo devedor.
