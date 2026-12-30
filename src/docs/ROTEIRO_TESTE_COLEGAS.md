# Roteiro de teste com colegas

## Convite

Oi! Você pode testar um simulador de salário comigo? Leva alguns minutos. Não precisa saber usar o site: queremos conhecer as dificuldades. Use apenas os dados fictícios do roteiro.

## Antes de começar

Não use nem anote nome, CPF, matrícula ou contracheque real. Quem acompanha apresenta uma tarefa por vez, não ensina o caminho nem ajuda durante a tarefa e anota onde a pessoa parou. Peça que a pessoa conte o que está pensando e o que esperava encontrar. Se ela não conseguir continuar, encerre a tarefa e registre o ponto. Não há respostas de participantes neste documento.

## Tarefas

1. **Recém-ingresso, no celular:** você é uma pessoa recém-ingressa na Justiça do Trabalho, técnica A1, em dezembro de 2026, sem função, qualificação ou dependentes, no regime limitado ao teto do INSS e sem Funpresp. Descubra o líquido estimado.
2. **Servidor experiente:** reproduza o contracheque fictício abaixo e encontre o líquido. Use dezembro de 2026, Justiça do Trabalho (TST), cargo técnico, padrão A1, sem função, sem adicional de qualificação, sem dependentes, regime sem limite do teto do INSS, sem Funpresp e sem outras verbas ou descontos.
3. **Oficial de justiça:** simule dezembro de 2026 na Justiça do Trabalho para analista A1, no regime sem limite do teto do INSS, sem função, sem adicional de qualificação, sem dependentes e sem Funpresp, e inclua a Gratificação de Atividade Externa (GAE).
4. **Quem fez hora extra:** simule dezembro de 2026 na Justiça do Trabalho para técnico A1, no regime sem limite do teto do INSS, sem função, sem adicional de qualificação, sem dependentes e sem Funpresp, e inclua uma hora e meia de hora extra feita em dia útil.
5. **Concurseiro:** compare técnico A1 e analista A1 na Justiça do Trabalho, sem função, sem adicional de qualificação, sem dependentes e no regime sem limite do teto do INSS. Diga qual é o líquido de cada um e a diferença entre eles.

### Contracheque fictício para a tarefa 2

| Parcela | Valor |
|---|---:|
| Vencimento básico | R$ 4.073,63 |
| Gratificação de Atividade Judiciária (GAJ) | R$ 5.703,08 |
| Auxílio-alimentação | R$ 1.860,51 |
| Total de créditos | R$ 11.637,22 |
| Plano de Seguridade Social (PSS) | R$ 1.176,75 |
| Imposto de renda retido na fonte | R$ 1.456,26 |
| Total de descontos | R$ 2.633,01 |
| **Líquido** | **R$ 9.004,21** |

Valores obtidos do motor com a configuração congelada em `tests/fixtures/pju-config-2026-12-29.json` e o catálogo TST. A tela é conferida pela referência da entrega 0. Os valores podem mudar se as tabelas forem atualizadas; nesse caso, atualize o exemplo após nova conferência.

## Gabarito para quem acompanha

Não mostre à pessoa. Se o valor dela for diferente, não corrija durante a tarefa: anote o valor e pergunte se ela confia nele.

| Tarefa | Líquido esperado | Conferência |
|---|---:|---|
| 1 | R$ 9.140,99 | Sem o limite do teto do INSS, seria R$ 9.004,21 |
| 2 | R$ 9.004,21 | Todas as linhas iguais às do contracheque fictício |
| 3 | R$ 14.281,23 | Sem a GAE, seria R$ 12.865,08 |
| 4 | R$ 9.083,96 | Hora extra de R$ 109,99, a 50%. Sem ela, seria R$ 9.004,21 |
| 5 | R$ 9.004,21 e R$ 12.865,08 | O analista recebe R$ 3.860,87 a mais |

Valores conferidos no motor e na tela em 29/12/2026, com a mesma configuração congelada do contracheque fictício. O comparador não pede o mês e usa a data do dia: antes de cada rodada de testes, refaça a tarefa 5 e atualize o gabarito se o valor tiver mudado.

## Ficha por tarefa

Copie uma ficha para cada tarefa, sem identificar a pessoa:

- Tarefa:
- Terminou sozinha? Sim / Não
- Líquido encontrado:
- Igual ao gabarito? Sim / Não
- Se não, a pessoa percebeu que o valor estava errado? Sim / Não
- Tempo:
- Onde travou ou parou:
- O que esperava encontrar:
- Comentário:
