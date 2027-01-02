# Empréstimos consignados e margem consignável

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e os módulos relacionados quando a mudança os afetar.

## 1. Base normativa

- **Lei nº 14.509, de 27 de dezembro de 2022** (arts. 2º, 3º e 5º): estabelece o duplo teto para servidores públicos federais civis ativos e inativos (incluindo o PJU e o MPU):
  - **45%** da base de incidência para consignações facultativas, com **5%** reservados exclusivamente ao cartão de crédito consignado e **5%** ao cartão consignado de benefício. Os **35%** para empréstimos e demais facultativos são o que resta; a lei não escreve esse número.
  - **70%** de trava global, somando descontos obrigatórios e facultativos. A vedação a novas consignações começa ao **alcançar** o limite (art. 5º).
- **MP nº 1.355/2026**: perdeu eficácia em 31/08/2026 (Ato Declaratório CN nº 89/2026), restabelecendo integralmente o teto legal de 45%. Entre 19/05 e 31/08/2026 a margem era de 40%; nas competências de maio a agosto de 2026 o card avisa e não muda o cálculo.
- **Decreto nº 8.690/2016**: referência operacional do Executivo federal.
- **Resolução CSJT nº 199/2017** (arts. 3º, 5º, 6º, 8º e 9º, redação até a Resolução nº 399/2024), **Portaria CNMP-PRESI nº 131/2015** e **Portaria PGR/MPU nº 39/2014** (arts. 3º, 4º, 7º e 8º): classificam como obrigatório o custeio parcial de benefícios e como facultativa a pensão alimentícia voluntária; só a judicial é obrigatória.
  - **Funpresp:** só o CSJT separa a contribuição normal (obrigatória) da facultativa (consome a margem). CNMP e MPU tratam como obrigatória a contribuição da Lei nº 12.618/2012, sem essa divisão. O card aplica a regra do CSJT a todos, por ser a mais conservadora.
  - **Plano de saúde fora dos 45%:** o CSJT alcança planos de qualquer natureza; CNMP e MPU, só o Plan-Assiste. A Lei nº 14.509/2022 não trata do tema. O PP CNJ nº 0004746-37.2020.2.00.0000 não pôde ser conferido na fonte.
  - **Substituição e GECC fora da base:** exclusão expressa só no CSJT. Para os demais, e para o abono de permanência, é escolha conservadora do projeto.
- **Não conferidos:** atos próprios de STM, CJF, TSE, STF, STJ e TJDFT.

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
   - **Marcados por padrão:** IRRF mensal, Previdência oficial (PSS / INSS mensal), parte mensal da Pensão Alimentícia judicial (ou sem resposta sobre o título), Abate-Teto, contribuição normal à Funpresp e cota-parte do auxílio-transporte (custeio parcial de benefício).
   - **Disponíveis em Personalizar Cálculo:** cards manuais de Débito (`tipo: 'D'`) e valor adicional livre.
   - O IRRF mensal conta inteiro, inclusive sobre créditos tributados fora da base (hora extra, substituição, abono e outros). Quando isso ocorre, o card e a exportação avisam.
3. **Outros descontos facultativos ($F$):** cada item pode ser configurado como `'none'` (não considerar), `'global_only'` (apenas nos 70%) ou `'both'` (nos 45% e nos 70%).
   - **Padrão:** Plano de Saúde (`global_only`) e parcela facultativa da Funpresp, com aportes em folha (`both`).
   - Pensão Alimentícia voluntária: `both`. As partes do 13º e das férias ficam fora, como o imposto dessas verbas.
   - Desconto avulso sem escolha explícita fica fora da conta e gera aviso com a quantidade e o valor. “Não considerar” é uma escolha e encerra o aviso. O botão do aviso abre a personalização e leva ao primeiro desconto avulso ainda sem classificação.
   - Um card manual de Débito marcado como obrigatório no Bloco 2 é automaticamente excluído do Bloco 3 para evitar dupla contagem.
4. **Limites e folgas (calculados em centavos):**
   - `facultativeLimit = B × facultativeRate` (padrão 45%, editável na UI para mais ou para menos; novas simulações/cards abrem sempre em 45%; holerites salvos preservam o percentual editado). Abaixo da soma das reservas dos cartões, a estimativa fica pendente até ajustar o percentual e os consignados lançados continuam na folha.
   - `globalLimit = B × globalCapRate` (70% fixo pela norma). A comparação usa o limite exato e a exibição descarta a fração de centavo.
   - Cada consignado lançado tem um tipo: empréstimo (padrão), cartão de crédito ou cartão de benefício.
   - `creditCardSlice` e `benefitCardSlice`: `B × 5%` cada, usados só pelo respectivo cartão. Se arredondar as duas reservas ultrapassar o teto em um centavo, esse centavo é retirado da reserva do cartão de benefício.
   - `loansSlice.limit = facultativeLimit - reservas dos cartões` (35% no padrão); `loansSlice.used = empréstimos + otherFacultative45`. Sem `slices` na configuração, não há reserva e tudo usa o teto facultativo.
   - `facultativeUsed = loansTotal + otherFacultative45`
   - `globalUsed = mandatoryTotal + loansTotal + otherFacultative45 + otherFacultativeGlobalOnly`
   - `facultativeAvailable = facultativeLimit - facultativeUsed`
   - `globalAvailable = globalLimit - globalUsed`
   - `effectiveAvailable` é a menor folga entre a fatia de empréstimos, o teto facultativo e a trava global. Para novas parcelas, a trava admite somente valores em centavos estritamente abaixo do limite exato. O card indica quanto ainda cabe, se a margem zerou ou em quanto foi excedida. O resumo também explica qual dos três limites determina a margem.

## 4. Impacto no contracheque e margem negativa

1. Cada empréstimo lançado no card **Empréstimos** reduz efetivamente o líquido da folha e gera linha própria (`type: 'D'`) no Resultado, no PDF e no Excel (`EMPRÉSTIMO CONSIGNADO — <DESCRIÇÃO>` ou `EMPRÉSTIMO CONSIGNADO #N`).
2. Quando o novo módulo está ativo, o campo escalar legado `state.emprestimos` não é somado em `discounts` (`stateToParams.ts`) nem exibido como linha duplicada em `calculatorResultRows.ts`.
3. Cartões têm rótulo próprio nas linhas do Resultado, do PDF e do Excel.
4. Ultrapassar a reserva de um cartão gera aviso, não erro: a lei reserva os 5% ao cartão, mas não diz se o excesso pode usar o restante da margem.
5. Ultrapassar a margem de empréstimos ou o teto facultativo, ou alcançar os 70%, gera alertas visuais e avisos na memória de exportação **sem bloquear** o cálculo da folha. A limitação administrativa em folha não extingue o saldo devedor.
