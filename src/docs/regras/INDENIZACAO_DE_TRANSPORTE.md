# Indenização de transporte

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) para as regras comuns.

Quando a mudança afetar a apuração das viagens, consulte [Diárias](DIARIAS.md).

## Fluxo compartilhado

Na JMU e na Justiça Federal, o card aceita quantidade, períodos ou dias avulsos. Só o modo ativo entra no cálculo. Quantidade e períodos usam o mês de serviço previsto para a folha. Dias avulsos permitem lançar datas de vários meses, até esse mês de serviço, para simular o pagamento acumulado. O motor aplica o valor, o divisor, o limite e a política de vigência de cada mês, soma os valores mensais em centavos e mantém um único crédito. Os períodos incluem início e fim, e cada data conta uma vez. Datas inválidas ou incompletas impedem o resultado definitivo. No modo avulso, um mês selecionado sem regra disponível também bloqueia a apuração. Ao alternar o modo, navegar ou reabrir, preservar as seleções. Memória e exportações registram as datas e a apuração de cada mês.

## Indenização de Transporte na JMU

1. A indenização do ATN STM nº 212/2017 alcança o Oficial de Justiça Avaliador Federal e o servidor designado ad hoc, inclusive de cargo diverso. O usuário informa os dias elegíveis de diligência externa, excluídos afastamentos e impedimentos; diversas diligências no mesmo dia contam uma vez.
2. Valor integral e divisor são configurados por órgão e vigência. O cálculo usa o valor integral multiplicado pelos dias elegíveis limitados ao divisor, dividido pelo divisor, com arredondamento apenas no resultado. O ATN STM nº 596/2022 fixou R$ 2.075,88 desde sua publicação em 21/10/2022; o ATN STM nº 935/2026 fixou R$ 2.168,46 desde sua publicação em 13/02/2026; o ATN STM nº 1026/2026 fixou R$ 2.281,00 desde sua publicação no Boletim da Justiça Militar em 18/12/2026, revogando o ATN STM nº 935/2026. Não se presume valor para período anterior ao cadastro. Na JMU, quando a vigência de novo valor começar durante a competência, a simulação usa o valor atualizado para o mês todo, com alerta informando a data efetiva e que o tratamento é uma convenção de simulação, sem afirmar retroatividade legal. A política é configurada por órgão; meses sem versão vigente ao final permanecem indisponíveis.
3. A simulação não substitui a comprovação e atestação exigidas pelo art. 3º do ATN nº 212/2017. Diárias no mesmo mês não excluem automaticamente toda a indenização: o usuário exclui os dias impedidos. Não se aplicam desconto de auxílio-alimentação, incidências de IR, PSS e Funpresp, nem inclusão em bases remuneratórias. O crédito integra o Holerite e não o bloco de Diárias.
4. Em `org_config.configuration.transport_indemnity.versions`, `validFrom` e `validTo` representam os limites históricos de vigência; valor integral, divisor e incidências integram cada versão. Novas versões preservam as anteriores. A ausência de configuração ou de vigência aplicável não presume regras da JMU para outro órgão.
## Indenização de Transporte no CJF e na Justiça Federal

1. **Regência e Beneficiários:** A indenização de transporte na Justiça Federal é disciplinada pela Resolução CJF nº 4/2008 (Capítulo IV, arts. 54 a 58) e portarias de reajuste do Presidente do CJF (art. 58). É destinada exclusivamente a servidores ocupantes do cargo de Analista Judiciário, Área Judiciária, especialidade Oficial de Justiça Avaliador Federal (Portaria CJF nº 182/2026), não se aplicando a extensão a oficiais ad hoc da JMU.
2. **Competência do Serviço e Mês de Pagamento:** Conforme o art. 56 da Resolução CJF nº 4/2008, o pagamento é realizado no mês seguinte ao da execução do serviço externo. A folha define a competência de pagamento e o mês anterior é a referência padrão de serviço (inclusive na virada de ano, como serviço em 12/2025 pago na folha de 01/2026). Para simular pagamento acumulado no modo por dias avulsos, esse mês é o limite mais recente. Cada mês de serviço selecionado tem apuração própria e aparece na memória da folha, na visualização e na exportação.
3. **Cálculo e Parâmetros:** O valor integral é devido a partir de 20 dias de serviço externo no mês; abaixo de 20 dias, aplica-se 1/20 por dia elegível (art. 55, caput e § 1º). Dias além do divisor são limitados ao valor integral. A fração diária mantém precisão intermediária com arredondamento em centavos apenas no resultado final.
4. **Vigência e Efeitos Financeiros:** As portarias do CJF distinguem a data de publicação no DOU (vigência do ato formal) da data de efeitos financeiros retroativos a 1º de janeiro. A Portaria CJF nº 43/2025 fixou R$ 2.289,21 (DOU 13/02/2025, efeitos a 01/01/2025). A Portaria CJF nº 182/2026 fixou R$ 2.391,30 (DOU 08/04/2026, efeitos a 01/01/2026). Períodos sem regra cadastrada (como serviço em 2024) permanecem explicitamente indisponíveis, sem presunção de valores históricos. Competências simuladas antes da publicação informam a data de publicação e a retroatividade dos efeitos financeiros.
5. **Comprovação, Exclusões e Incidências:** Excluem-se férias, licenças e afastamentos, ainda que de efetivo exercício (art. 56, parágrafo único). Diárias no mês excluem apenas os dias coincidentes, sem zerar os demais dias elegíveis (art. 55, § 2º). É vedado suprimento de fundos ou uso de veículo oficial para a finalidade (art. 57). O pagamento depende de atestação pelo titular da unidade (art. 56). A verba é isenta de IR (Decreto nº 9.580/2018, art. 35, I, 'e'), PSS (Lei nº 10.887/2004, art. 4º, § 1º, III) e Funpresp-Jud, não sofre desconto de auxílio-alimentação e integra o Holerite como crédito único fora do bloco de Diárias.

## Indenização de Transporte na Justiça do Trabalho

[Resolução CSJT nº 11/2005](https://juslaboris.tst.jus.br/handle/20.500.12178/5350): integral a partir de 20 dias, 1/20 por dia abaixo disso, paga no mês seguinte ao serviço. Valores: R$ 2.289,21 desde 01/03/2025 ([Ato nº 39/2025](https://juslaboris.tst.jus.br/handle/20.500.12178/249176)) e R$ 2.391,30 desde 29/05/2026 ([Ato nº 65/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/267349)). O valor mudou no meio de maio de 2026: o motor não divide o mês e pede a conferência com o tribunal.

## Mandados na Justiça Eleitoral

A Resolução TSE nº 23.527/2017 (arts. 6º e 8º) paga um valor por mandado, fixado por cada tribunal. O card de indenização não aparece. A pessoa lança o valor em **Adicionar crédito avulso**.

## Indenização de Transporte no TJDFT

1. **Regra.** Valor mensal fixo, com menos 1/30 por dia de licença, férias ou falta, seja qual for o tamanho do mês (Resolução nº 5/1992, art. 3º, com a [Resolução nº 7/2001](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/resolucoes-do-conselho-especial/2001/00007.html)).
2. **Cadastro.** `transport_indemnity.dayCount: 'absence'`. A pessoa informa os dias **não trabalhados**, só por quantidade. Zero dias dá o valor integral. Nos demais órgãos, o campo segue com dias de serviço externo.
3. **Troca de órgão.** Os dias voltam a zero quando o sentido da contagem muda.
4. **Valores.** R$ 2.289,21 de 05/2025 a 12/2025 ([Portaria Conjunta nº 41/2025](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-conjuntas-gpr-e-cg/2025/portaria-conjunta-41-de-14-05-2025)) e R$ 2.391,30 em 2026, com a correção pelo IPCA da Portaria Conjunta nº 84/2025. Folhas de 2027 ficam indisponíveis até sair o novo ato.
5. **Falta confirmar** em que folha o mês é pago. O motor usa o mês da folha.

## Indenização de Transporte no STJ

Desligada, por decisão do responsável pelo projeto em 28/12/2026. A [Resolução nº 3/1999](https://bdjur.stj.jus.br/handle/2011/8063) prevê a verba, mas o último valor encontrado é de 2002 (R$ 500,55).

## Indenização de Transporte no STF

Desligada, por decisão do responsável pelo projeto em 29/12/2026. A [IN nº 96/2009](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/1814) prevê a verba, mas o ato com o valor não foi encontrado.
