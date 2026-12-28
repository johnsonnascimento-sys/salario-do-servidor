# MPU: pendências para sair do beta

Atualizado em 28/12/2026. Entrega 3a do [plano de foco](../PLANO_FOCO_PJU_MPU_2026-12-28.md#71-mpu-fora-do-beta).

| Item | Situação |
| --- | --- |
| 1. Incidência de IR e previdência por verba no 13º e nas férias | Concluído. Migration aplicada em produção em 28/12/2026 (versão 20261228143823) |
| 2. Conferência com contracheques reais | Falta receber os contracheques |
| 3. Plan-Assiste, auxílio-moradia, GECC e diárias conforme as normas em vigor | Conferido em 28/12/2026. Ver a tabela abaixo |
| 4. Registro em `/admin/normas` e mudança para `active` | Depende do item 2 |

## Contracheques necessários

Sem nome, CPF, matrícula, banco nem conta. Basta uma lista com rubrica, valor, mês, cargo, padrão, regime previdenciário e dependentes.

| Mês | Analista | Técnico |
| --- | --- | --- |
| Comum, sem função | sim | sim |
| Comum, com FC ou CC | sim | sim |
| Férias | um dos dois | um dos dois |
| 13º (novembro) | um dos dois | um dos dois |

Ajuda muito que um deles tenha GAS, Perícia ou Projeto, e outro, abono de permanência, para conferir a previdência do 13º.

## Conferência com as normas

Textos compilados da [Biblioteca Digital do MPF](https://biblioteca.mpf.mp.br), lidos em 28/12/2026.

| Verba | Norma lida | Resultado |
| --- | --- | --- |
| Plan-Assiste | NC nº 34/2023 compilada, com as alterações até a NC nº 47/2026, e NC nº 49/2026 | Conferem as dez faixas, o Fundo Garantidor, a consignação de 8,5% e os limites por bimestre |
| Auxílio-moradia | Portaria nº 653/2013 compilada, com as alterações até a nº 7/2025 | Conferem os 25% e a fórmula do regime híbrido |
| GECC | Portaria nº 652/2012 compilada, com as alterações até a nº 170/2024 | Conferem os percentuais, o limite de 120 h mais 120 h e os limites de questões |
| Diárias | Portaria nº 41/2014 compilada, com as alterações até a nº 93/2026 | Conferem valores, teto de R$ 1.085,00, assessoramento de 60% e 80%, trecho de 15% e veículo próprio |
| GAS, Perícia e Projeto | Portarias nº 61/2016, nº 90/2019 e nº 346/2025 | Havia divergência na previdência, no 13º e nas férias. Corrigida, ver abaixo |

Limites desta conferência:

- O auxílio-moradia também aceita o CNE. A Portaria nº 653/2013, art. 2º, cita só CC-4 a CC-7; o CNE vem da regra geral para cargos de Natureza Especial (Lei nº 8.112/1990, art. 60-B, V).
- O maior vencimento básico usado na GECC (R$ 32.504,91) vem de portaria do MGI publicada no Diário Oficial, que não foi relida.
- Os acréscimos de contribuição do Plan-Assiste para casos especiais (NC nº 34/2023, art. 7º, §§ 1º e 2º) continuam fora do cálculo.

## Previdência sobre GAS, Perícia e Projeto

O 13º cobrava previdência sobre essas gratificações mesmo sem a opção da pessoa, ao contrário da folha mensal. As portarias do MPU resolvem a dúvida:

- **GAS:** só entra por opção do servidor ([Portaria nº 61/2016, art. 25](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/e0717d65-ac19-4726-83ef-f399171bd90e/content)). O 13º passa a seguir a opção da folha mensal.
- **Perícia e Projeto:** nunca entram na previdência nem servem de base para outra vantagem ([Portaria nº 90/2019, art. 13](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/2a3e440b-2e13-4cb8-bff6-f898aa830e8b/content); [Portaria nº 346/2025, art. 17](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/6b49aa6e-0243-46e7-b835-4aaae3c58268/content)). A opção de previdência fica bloqueada, e as duas começam desmarcadas no 13º e no terço de férias.

Exemplo: Analista C13, novembro de 2026, regime antigo, GAS de 35% sem a opção. A previdência do 13º cai R$ 667,36.

As correções valem em produção desde 28/12/2026. Falta confirmar em contracheque.

No PJU, a norma foi conferida em 28/12/2026 e o 13º também segue a opção, com a migration `20261230210000_pju_gratification_pension_option.sql`, aplicada em produção no mesmo dia ([regra 8](../regras/GAE_GAS.md)).

## Ponto de cálculo a decidir

### Previdência sobre o abono de permanência no 13º

O cadastro inclui o abono na base da previdência do 13º, como padrão de simulação. O art. 4º, § 1º, IX, da [Lei nº 10.887/2004](https://www2.camara.leg.br/legin/fed/lei/2004/lei-10887-18-junho-2004-532688-normaatualizada-pl.html) exclui o abono de permanência da base. Vale também para o PJU. Falta conferir como a folha trata o abono pago no 13º.
