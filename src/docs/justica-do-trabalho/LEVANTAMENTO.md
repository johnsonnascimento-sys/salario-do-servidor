# Justiça do Trabalho: normas e pendências

Data: 28/12/2026. Entrega 4a do [plano](../PLANO_FOCO_PJU_MPU_2026-12-28.md). Ficha: `supabase/catalogs/pju/tst.json`. Atende TST, CSJT e os 24 TRTs.

## Normas

| Verba | Norma | Alcance | No simulador |
| --- | --- | --- | --- |
| Horas extras | [Resolução CSJT nº 101/2012; Ato Conjunto TST.CSJT.GP nº 63/2024](https://juslaboris.tst.jus.br/handle/20.500.12178/22417) | Ramo todo | Calcula |
| Adicional noturno | [Resolução CSJT nº 211/2017](https://juslaboris.tst.jus.br/handle/20.500.12178/121170) | Ramo todo | Calcula |
| GAACTA | [Resolução CSJT nº 458/2026; RA TST nº 2.921/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/272035) | 15% em todos. Datas e condições diferentes no TST e nos TRTs | Calcula, com aviso |
| Indenização de transporte | [Resolução CSJT nº 11/2005; Atos nº 39/2025 e nº 65/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/5350) | Ramo todo | Calcula |
| Diárias | [Resolução CSJT nº 124/2013](https://juslaboris.tst.jus.br/handle/20.500.12178/29159) | TRTs. O TST tem tabela própria | Calcula para os TRTs, com aviso |
| GECC | [Ato Conjunto CSJT.ENAMAT.GP nº 69/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/273604) | Ramo todo. O tribunal pode pagar menos | Calcula o máximo |
| Previdência da GAS | [Resolução CSJT nº 315/2021, art. 48](https://juslaboris.tst.jus.br/handle/20.500.12178/195974) | Ramo todo | Começa marcada |
| Adicional de qualificação | [Resolução CSJT nº 456/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/271995) | Igual ao PJU | Regra comum |
| Alimentação e pré-escolar | [Portaria Conjunta nº 1/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/260055) | Igual ao PJU | Regra comum |
| Substituição | [Resolução CSJT nº 165/2016](https://juslaboris.tst.jus.br/handle/20.500.12178/83793) | Ramo todo | Calcula por 30, não pelos dias do mês |
| Saúde | [Resolução CSJT nº 445/2026](https://juslaboris.tst.jus.br/handle/20.500.12178/267413) | Cada tribunal | Valor informado pela pessoa |
| Penosidade | [Ato CSJT.GP.SG.SEJUR nº 61/2025](https://juslaboris.tst.jus.br/handle/20.500.12178/254258) | Em estudo no CSJT | Desligada |

## Para sair do beta

Contracheques sem dados pessoais de pelo menos dois TRTs, de preferência com:

1. GAS, com a data de ingresso no cargo efetivo.
2. GAACTA de setembro de 2026 em diante e 13º com GAACTA.
3. Indenização de transporte de oficial de justiça.
4. Horas extras ou adicional noturno, inclusive de quem tem FC ou CJ.
5. Diárias, com o comprovante da viagem.
6. Substituição em mês de 28 ou 31 dias.

## Pontos em aberto

1. **Substituição pelos dias do mês.** O motor divide por 30.
2. **Diárias do TST.** Percentuais, adicional e prazo longo próprios. Exigem ficha separada ou escolha do tribunal.
3. **Limite de diárias.** O Ato Conjunto TST/CSJT/GP nº 1/2026 vale para 2026. Conferir o de 2027.
4. **FC e CJ no adicional noturno.** Nenhuma vedação encontrada.
5. **Não encontrados para o ramo todo:** auxílio-natalidade, insalubridade, periculosidade, auxílio-moradia e licença compensatória de servidor. Natalidade e adicionais usam a lei federal, como na Regra geral. Os outros ficam desligados.
6. **Tabelas do Ato CSJT nº 13/2026** (vencimentos): não conferidas.
7. **Sites não acessíveis no levantamento:** TRT4 e TRT9.
8. **GAACTA e teto nos TRTs.** A Resolução CSJT nº 458/2026 (art. 4º, § 1º) conta a verba no teto constitucional. O simulador não calcula abate-teto com GAACTA.
