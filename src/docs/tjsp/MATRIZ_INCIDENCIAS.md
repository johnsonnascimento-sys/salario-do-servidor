<!-- ARQUIVO GERADO AUTOMATICAMENTE por scripts/generate-tjsp-matrix.mjs. -->
<!-- NÃO EDITAR MANUALMENTE: altere src/docs/tjsp/DICIONARIO_RUBRICAS.json e rode o gerador. -->

# Matriz de incidências: TJSP (fase 1, entrega 1b)

**Gerado a partir de:** `src/docs/tjsp/DICIONARIO_RUBRICAS.json` (schema `1.0.0`, commit base `dd3b422`).  
**Validação:** `npm run tjsp:matrix:check`.  
**Fontes:** [FONTES_NORMATIVAS.md](FONTES_NORMATIVAS.md). **Pendências:** [PENDENCIAS_HOMOLOGACAO.md](PENDENCIAS_HOMOLOGACAO.md).

> **Governança:** visualização de revisão. Não substitui `/admin/normas`, `*_config` nem o `AgencyCalculationEngine`.

**Legenda:** `S` entra · `N` não entra · `Op` depende de opção ou dado do servidor · `1/12` entra pela média do ano · `NC (S)*` e `NC (N)*` não confirmado, com o padrão adotado e aviso na tela · `NC` não confirmado e sem padrão. `NC` **nunca** equivale a zero ou isenção.
A coluna AQ diz se a parcela entra na base do AQ. Os códigos de folha vêm do tutorial da SGP, lido só em cópia (T25).

## 1. Rubricas

| Rubrica | Código | AQ | ATS | 6ª parte | SPPREV | IAMSPE | IRRF | 13º | Férias | Teto | Incorp. | Ficha |
| --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| Padrão de vencimento | 001.001 | S | S | S | S | S | S | S | S | S | S | L02, L01 (Lida) |
| Gratificação Judiciária do cargo efetivo | 004.800 | S | S | S | S | S | S | S | S | S | S | T03, L01 (Lida) |
| Outras parcelas da tabela (parcela fixa) | NC | NC (S)* | NC (S)* | NC (S)* | NC (S)* | S | S | NC (S)* | NC (S)* | S | NC (S)* | T01 (Lida) |
| Diferença de lotação em gabinete | NC | NC (S)* | NC (S)* | NC (S)* | NC (N)* | S | S | NC (S)* | NC (S)* | S | NC (N)* | T01 (Lida) |
| Regime Especial de Trabalho Externo Judicial | 004.856 | NC (S)* | S | S | S | S | S | S | S | S | S | L01, L03 (Lida) |
| Décimos de cargo incorporados (valor informado) | 003.xxx | S | S | S | S | S | S | S | S | S | S | T20, L07 (Lida) |
| Diferença de cargo em comissão | 004.900 / 011.xxx | NC (S)* | NC (S)* | NC (S)* | Op | S | S | NC (S)* | NC (S)* | S | N | L01, T02 (Lida) |
| Gratificação pelo Desempenho de Atividades Cartorárias | 004.925 | NC | S | S | Op | S | S | NC (S)* | NC (S)* | S | NC (N)* | T03, L02 (Lida) |
| Gratificação de Pesquisador | 004.920 | NC | S | S | Op | S | S | NC (S)* | NC (S)* | S | NC (N)* | T03, L01 (Lida) |
| Gratificação de Estenotipista | 004.918 | NC | S | S | Op | S | S | NC (S)* | NC (S)* | S | NC (N)* | T03, L01 (Lida) |
| Gratificação de representação (gabinete e eproc) | 005.840 | NC | NC (N)* | NC (N)* | Op | S | S | 1/12 | NC (S)* | S | N | T19, T12, T14 (Lida) |
| Gratificação de representação incorporada (valor informado) | 005.001 | NC | S | S | S | S | S | S | S | S | S | T25, L07 (Lida) |
| AQ sobre parcelas permanentes | 009.825 | N | NC (S)* | NC (S)* | NC (S)* | S | S | NC (S)* | NC (S)* | S | N | L04, L01, T25 (Lida) |
| AQ sobre parcelas não incorporadas | 009.826 | N | NC (S)* | NC (S)* | NC (N)* | S | S | NC (S)* | NC (S)* | S | N | L04, L01, T25 (Lida) |
| AQ por decisão judicial sobre parcelas incorporadas | 009.827 | N | NC (S)* | NC (S)* | NC (S)* | S | S | NC (S)* | NC (S)* | S | N | L04, L01, T25 (Lida) |
| AQ por decisão judicial sobre parcelas não incorporadas | 009.828 | N | NC (S)* | NC (S)* | NC (N)* | S | S | NC (S)* | NC (S)* | S | N | L04, L01, T25 (Lida) |
| Quinquênios sobre verbas permanentes | 009.823 | N | N | S | S | S | S | S | S | S | S | L01, T21, T25 (Lida) |
| Quinquênios sobre verbas não incorporadas | 009.824 | N | N | NC (S)* | Op | S | S | NC (S)* | NC (S)* | S | NC (N)* | L01, T21, T25 (Lida) |
| Sexta-parte sobre verbas permanentes | 010.812 | N | N | N | S | S | S | S | S | S | S | L01, T21, T25 (Lida) |
| Sexta-parte sobre verbas não incorporadas | 010.813 | N | N | N | Op | S | S | NC (S)* | NC (S)* | S | NC (N)* | L01, T21, T25 (Lida) |
| Adicional de insalubridade | 012.081 a 012.083 | N | NC (N)* | NC (N)* | Op | S | S | 1/12 | NC (S)* | S | NC (N)* | L12, L15, E05 (A conferir) |
| Diferença por substituição eventual | NC | NC | NC (N)* | NC (N)* | Op | S | S | 1/12 | Op | S | N | T17, L01, T02 (Lida) |
| Designação em substituição ou em cargo vago | 011.001 / 011.002 | NC | S | S | Op | S | S | 1/12 | Op | S | N | T25, T17, L01, T02 (Lida) |
| Abono de permanência | NC | N | N | N | N | S | S | NC (N)* | NC (N)* | NC (N)* | N | T11, L07, L08 (Lida) |
| 13º salário | NC | N | N | N | S | S | S | N | N | NC (S)* | N | L11, T09 (Lida) |
| Terço constitucional de férias | NC | N | N | N | NC (N)* | S | S | N | N | NC (S)* | N | L14, T09, L05 (Lida) |
| Auxílio-alimentação | NC | N | N | N | N | N | NC (N)* | N | N | NC (N)* | N | T06, T17 (Lida) |
| Auxílio-transporte | NC | N | N | N | N | N | NC (N)* | N | N | NC (N)* | N | T05, T04, T17 (Lida) |
| Auxílio-saúde | NC | N | N | N | NC (N)* | NC (N)* | NC (N)* | N | NC (N)* | NC (N)* | NC (N)* | T08 (Lida) |
| Auxílio creche-escola | NC | N | N | N | NC (N)* | NC (N)* | NC (N)* | N | NC (N)* | NC (N)* | NC (N)* | T07 (Lida) |
| Auxílio a filho com deficiência | NC | N | N | N | NC (N)* | NC (N)* | NC (N)* | N | NC (N)* | NC (N)* | NC (N)* | T07 (Lida) |
| Licença-prêmio e férias em dinheiro | NC | N | N | N | NC (N)* | NC (N)* | NC (N)* | N | N | NC (N)* | N | L14, T09 (A conferir) |
| Ressarcimento de diligências do Oficial de Justiça | NC | N | N | N | NC (N)* | NC (N)* | NC (N)* | N | N | NC (N)* | N | T22, T23, E04 (Lida) |

## 2. Incidências que dependem de opção ou dado

| Rubrica | Campo | Dado decisório | Sem o dado |
| --- | --- | --- | --- |
| Diferença de cargo em comissão | SPPREV | Opção pela base de contribuição (Comunicado SGP 87/2025). | Aplicar a base padrão (sem a opção) e mostrar a premissa. |
| Gratificação pelo Desempenho de Atividades Cartorárias | SPPREV | Opção pela base de contribuição (Comunicado SGP 87/2025). | Aplicar a base padrão (sem a opção) e mostrar a premissa. |
| Gratificação de Pesquisador | SPPREV | Opção pela base de contribuição (Comunicado SGP 87/2025). | Aplicar a base padrão (sem a opção) e mostrar a premissa. |
| Gratificação de Estenotipista | SPPREV | Opção pela base de contribuição (Comunicado SGP 87/2025). | Aplicar a base padrão (sem a opção) e mostrar a premissa. |
| Gratificação de representação (gabinete e eproc) | SPPREV | Opção pela base de contribuição (Comunicado SGP 87/2025). | Aplicar a base padrão (sem a opção) e mostrar a premissa. |
| Quinquênios sobre verbas não incorporadas | SPPREV | Opção pela base de contribuição (Comunicado SGP 87/2025). | Aplicar a base padrão (sem a opção) e mostrar a premissa. |
| Sexta-parte sobre verbas não incorporadas | SPPREV | Opção pela base de contribuição (Comunicado SGP 87/2025). | Aplicar a base padrão (sem a opção) e mostrar a premissa. |
| Adicional de insalubridade | SPPREV | Opção pela base de contribuição (Comunicado SGP 87/2025). | Aplicar a base padrão (sem a opção) e mostrar a premissa. |
| Diferença por substituição eventual | SPPREV | Opção pela base de contribuição (Comunicado SGP 87/2025). | Aplicar a base padrão (sem a opção) e mostrar a premissa. |
| Diferença por substituição eventual | Férias | Tempo de percepção da diferença. | Não incluir e avisar. |
| Designação em substituição ou em cargo vago | SPPREV | Opção pela base de contribuição (Comunicado SGP 87/2025). | Aplicar a base padrão (sem a opção) e mostrar a premissa. |
| Designação em substituição ou em cargo vago | Férias | Tempo de percepção da diferença. | Não incluir e avisar. |

## 3. Não confirmado

| Pendência | Rubrica | Campo | Padrão | O que falta |
| --- | --- | --- | :---: | --- |
| T-02 | Regime Especial de Trabalho Externo Judicial | AQ | S | O art. 37, § 3º, favorece incluir; falta holerite de Oficial com AQ. |
| T-03 | AQ sobre parcelas permanentes | SPPREV | S | Padrão adotado: incide. O art. 37-A, § 4º (não se incorpora) com a LC 1.012, art. 8º, § 1º, item 8, pesa contra; falta a resposta do TJSP ou holerite. |
| T-03 | AQ sobre parcelas não incorporadas | SPPREV | N | Padrão: fora da base, com a opção pela base ampliada. Falta ato ou holerite. |
| T-03 | AQ por decisão judicial sobre parcelas incorporadas | SPPREV | S | Padrão adotado: incide. O art. 37-A, § 4º (não se incorpora) com a LC 1.012, art. 8º, § 1º, item 8, pesa contra; falta a resposta do TJSP ou holerite. |
| T-03 | AQ por decisão judicial sobre parcelas não incorporadas | SPPREV | N | Padrão: fora da base, com a opção pela base ampliada. Falta ato ou holerite. |
| T-07 | 13º salário | Teto | S | Limite aplicado em separado; falta ato do TJSP. |
| T-07 | Terço constitucional de férias | Teto | S | Limite aplicado em separado; falta ato do TJSP. |
| T-07 | Auxílio-alimentação | Teto | N | A CF, art. 37, § 11 (EC 135/2024), exige lei nacional para excluir parcela indenizatória; falta ler a regra de transição. |
| T-07 | Auxílio-transporte | Teto | N | A CF, art. 37, § 11 (EC 135/2024), exige lei nacional para excluir parcela indenizatória; falta ler a regra de transição. |
| T-07 | Auxílio-saúde | Teto | N | A CF, art. 37, § 11 (EC 135/2024), exige lei nacional para excluir parcela indenizatória; falta ler a regra de transição. |
| T-07 | Auxílio creche-escola | Teto | N | A CF, art. 37, § 11 (EC 135/2024), exige lei nacional para excluir parcela indenizatória; falta ler a regra de transição. |
| T-07 | Auxílio a filho com deficiência | Teto | N | A CF, art. 37, § 11 (EC 135/2024), exige lei nacional para excluir parcela indenizatória; falta ler a regra de transição. |
| T-08 | Outras parcelas da tabela (parcela fixa) | AQ | S | Nome jurídico, natureza e ato da parcela não confirmados. |
| T-08 | Outras parcelas da tabela (parcela fixa) | ATS | S | Nome jurídico, natureza e ato da parcela não confirmados. |
| T-08 | Outras parcelas da tabela (parcela fixa) | 6ª parte | S | Nome jurídico, natureza e ato da parcela não confirmados. |
| T-08 | Outras parcelas da tabela (parcela fixa) | SPPREV | S | Nome jurídico, natureza e ato da parcela não confirmados. |
| T-08 | Outras parcelas da tabela (parcela fixa) | 13º | S | Nome jurídico, natureza e ato da parcela não confirmados. |
| T-08 | Outras parcelas da tabela (parcela fixa) | Férias | S | Nome jurídico, natureza e ato da parcela não confirmados. |
| T-08 | Outras parcelas da tabela (parcela fixa) | Incorporação | S | Falta o ato que institui a parcela. |
| T-08 | Diferença de lotação em gabinete | AQ | S | Falta o ato e o código de folha do excedente de gabinete. |
| T-08 | Diferença de lotação em gabinete | ATS | S | Falta o ato e o código de folha do excedente de gabinete. |
| T-08 | Diferença de lotação em gabinete | 6ª parte | S | Falta o ato e o código de folha do excedente de gabinete. |
| T-08 | Diferença de lotação em gabinete | SPPREV | N | Padrão: não incorporado, com opção pela base ampliada. Falta holerite de gabinete. |
| T-08 | Diferença de lotação em gabinete | 13º | S | Falta o ato e o código de folha do excedente de gabinete. |
| T-08 | Diferença de lotação em gabinete | Férias | S | Falta o ato e o código de folha do excedente de gabinete. |
| T-08 | Diferença de lotação em gabinete | Incorporação | N | Natureza do excedente não confirmada. |
| T-09 | Auxílio-saúde | SPPREV | N | Não está nas exclusões do art. 8º, § 1º; falta ato que trate a natureza. |
| T-09 | Auxílio-saúde | IAMSPE | N | O DL 257/1970, art. 20, § 3º, não lista a verba entre as exclusões. |
| T-09 | Auxílio-saúde | Incorporação | N | Falta ato sobre a natureza. |
| T-09 | Auxílio creche-escola | SPPREV | N | Não está nas exclusões do art. 8º, § 1º; falta ato que trate a natureza. |
| T-09 | Auxílio creche-escola | IAMSPE | N | O DL 257/1970, art. 20, § 3º, não lista a verba entre as exclusões. |
| T-09 | Auxílio creche-escola | Incorporação | N | Falta ato sobre a natureza. |
| T-09 | Auxílio a filho com deficiência | SPPREV | N | Não está nas exclusões do art. 8º, § 1º; falta ato que trate a natureza. |
| T-09 | Auxílio a filho com deficiência | IAMSPE | N | O DL 257/1970, art. 20, § 3º, não lista a verba entre as exclusões. |
| T-09 | Auxílio a filho com deficiência | Incorporação | N | Falta ato sobre a natureza. |
| T-10 | AQ sobre parcelas permanentes | ATS | S | A lei veda vantagem sobre o AQ (art. 37-A, § 4º); a inclusão vem do Comunicado 94/2024, lido só em cópia. |
| T-10 | AQ sobre parcelas permanentes | 6ª parte | S | Mesma base do quinquênio: falta o Comunicado 94/2024 na origem. |
| T-10 | AQ sobre parcelas não incorporadas | ATS | S | A lei veda vantagem sobre o AQ (art. 37-A, § 4º); a inclusão vem do Comunicado 94/2024, lido só em cópia. |
| T-10 | AQ sobre parcelas não incorporadas | 6ª parte | S | Mesma base do quinquênio: falta o Comunicado 94/2024 na origem. |
| T-10 | AQ por decisão judicial sobre parcelas incorporadas | ATS | S | A lei veda vantagem sobre o AQ (art. 37-A, § 4º); a inclusão vem do Comunicado 94/2024, lido só em cópia. |
| T-10 | AQ por decisão judicial sobre parcelas incorporadas | 6ª parte | S | Mesma base do quinquênio: falta o Comunicado 94/2024 na origem. |
| T-10 | AQ por decisão judicial sobre parcelas não incorporadas | ATS | S | A lei veda vantagem sobre o AQ (art. 37-A, § 4º); a inclusão vem do Comunicado 94/2024, lido só em cópia. |
| T-10 | AQ por decisão judicial sobre parcelas não incorporadas | 6ª parte | S | Mesma base do quinquênio: falta o Comunicado 94/2024 na origem. |
| T-11 | Diferença de cargo em comissão | AQ | S | Falta holerite de comissionado com origem efetiva. |
| T-11 | Diferença de cargo em comissão | ATS | S | Falta holerite de comissionado com origem efetiva. |
| T-11 | Diferença de cargo em comissão | 6ª parte | S | Falta holerite de comissionado com origem efetiva. |
| T-11 | Diferença de cargo em comissão | 13º | S | Falta holerite de comissionado com origem efetiva. |
| T-11 | Diferença de cargo em comissão | Férias | S | Falta holerite de comissionado com origem efetiva. |
| T-11 | Quinquênios sobre verbas não incorporadas | 6ª parte | S | O exemplo da SGP inclui; lido só em cópia. |
| T-11 | Quinquênios sobre verbas não incorporadas | Incorporação | N | Falta o ato sobre a parte não incorporada. |
| T-11 | Sexta-parte sobre verbas não incorporadas | Incorporação | N | Falta o ato sobre a parte não incorporada. |
| T-11 | Diferença por substituição eventual | AQ | — | Nenhum ato lido trata o AQ sobre a diferença de substituição. |
| T-11 | Diferença por substituição eventual | ATS | N | O tutorial da folha não trata da substituição eventual. Fica fora no padrão adotado, também quando a pessoa não diz o tipo; falta holerite. |
| T-11 | Diferença por substituição eventual | 6ª parte | N | O tutorial da folha não trata da substituição eventual. Fica fora no padrão adotado, também quando a pessoa não diz o tipo; falta holerite. |
| T-11 | Designação em substituição ou em cargo vago | AQ | — | Nenhum ato lido trata o AQ sobre a diferença de substituição. |
| T-12 | Adicional de insalubridade | ATS | N | Padrão: fora. Falta holerite ou laudo com valor. |
| T-12 | Adicional de insalubridade | 6ª parte | N | Padrão: fora. Falta holerite ou laudo com valor. |
| T-12 | Adicional de insalubridade | Incorporação | N | Regra de incorporação não confirmada. |
| T-13 | Gratificação de representação (gabinete e eproc) | Férias | S | Falta demonstrativo de férias. |
| T-13 | AQ sobre parcelas permanentes | 13º | S | Falta demonstrativo de 13º. |
| T-13 | AQ sobre parcelas permanentes | Férias | S | Falta demonstrativo de férias. |
| T-13 | AQ sobre parcelas não incorporadas | 13º | S | Falta demonstrativo de 13º. |
| T-13 | AQ sobre parcelas não incorporadas | Férias | S | Falta demonstrativo de férias. |
| T-13 | AQ por decisão judicial sobre parcelas incorporadas | 13º | S | Falta demonstrativo de 13º. |
| T-13 | AQ por decisão judicial sobre parcelas incorporadas | Férias | S | Falta demonstrativo de férias. |
| T-13 | AQ por decisão judicial sobre parcelas não incorporadas | 13º | S | Falta demonstrativo de 13º. |
| T-13 | AQ por decisão judicial sobre parcelas não incorporadas | Férias | S | Falta demonstrativo de férias. |
| T-13 | Quinquênios sobre verbas não incorporadas | 13º | S | Falta demonstrativo de 13º e de férias. |
| T-13 | Quinquênios sobre verbas não incorporadas | Férias | S | Falta demonstrativo de 13º e de férias. |
| T-13 | Sexta-parte sobre verbas não incorporadas | 13º | S | Falta demonstrativo de 13º e de férias. |
| T-13 | Sexta-parte sobre verbas não incorporadas | Férias | S | Falta demonstrativo de 13º e de férias. |
| T-13 | Adicional de insalubridade | Férias | S | Falta demonstrativo de férias. |
| T-13 | Terço constitucional de férias | SPPREV | N | Padrão: sem SPPREV; falta demonstrativo de férias. |
| T-13 | Auxílio-saúde | Férias | N | Falta demonstrativo de férias. |
| T-13 | Auxílio creche-escola | Férias | N | Falta demonstrativo de férias. |
| T-13 | Auxílio a filho com deficiência | Férias | N | Falta demonstrativo de férias. |
| T-14 | Gratificação pelo Desempenho de Atividades Cartorárias | AQ | — | O plano não fixa padrão e nenhum ato lido trata o AQ sobre esta gratificação. |
| T-14 | Gratificação pelo Desempenho de Atividades Cartorárias | 13º | S | Falta demonstrativo de 13º e de férias. |
| T-14 | Gratificação pelo Desempenho de Atividades Cartorárias | Férias | S | Falta demonstrativo de 13º e de férias. |
| T-14 | Gratificação pelo Desempenho de Atividades Cartorárias | Incorporação | N | Regra de incorporação não confirmada. |
| T-14 | Gratificação de Pesquisador | AQ | — | O plano não fixa padrão e nenhum ato lido trata o AQ sobre esta gratificação. |
| T-14 | Gratificação de Pesquisador | 13º | S | Falta demonstrativo de 13º e de férias. |
| T-14 | Gratificação de Pesquisador | Férias | S | Falta demonstrativo de 13º e de férias. |
| T-14 | Gratificação de Pesquisador | Incorporação | N | Regra de incorporação não confirmada. |
| T-14 | Gratificação de Estenotipista | AQ | — | O plano não fixa padrão e nenhum ato lido trata o AQ sobre esta gratificação. |
| T-14 | Gratificação de Estenotipista | 13º | S | Falta demonstrativo de 13º e de férias. |
| T-14 | Gratificação de Estenotipista | Férias | S | Falta demonstrativo de 13º e de férias. |
| T-14 | Gratificação de Estenotipista | Incorporação | N | Regra de incorporação não confirmada. |
| T-14 | Gratificação de representação (gabinete e eproc) | AQ | — | O plano não fixa padrão e nenhum ato lido trata o AQ sobre a representação. |
| T-14 | Gratificação de representação (gabinete e eproc) | ATS | N | Representação não entra no padrão adotado; falta holerite. |
| T-14 | Gratificação de representação (gabinete e eproc) | 6ª parte | N | Representação não entra no padrão adotado; falta holerite. |
| T-14 | Gratificação de representação incorporada (valor informado) | AQ | — | Nenhum ato lido trata o AQ sobre a representação incorporada. |
| T-17 | Abono de permanência | 13º | N | Há decisões que mandam incluir; falta ato do TJSP. |
| T-17 | Abono de permanência | Férias | N | Há decisões que mandam incluir; falta ato do TJSP. |
| T-17 | Abono de permanência | Teto | N | Pendente: fora da prévia do teto, com aviso. |
| T-18 | Licença-prêmio e férias em dinheiro | SPPREV | N | Indenização fora da base no padrão adotado; falta ato. |
| T-18 | Licença-prêmio e férias em dinheiro | IAMSPE | N | Sem IAMSPE no padrão adotado, com aviso. |
| T-18 | Licença-prêmio e férias em dinheiro | IRRF | N | Sem IRRF quando não gozada por necessidade do serviço; falta leitura das súmulas 125 e 136 do STJ. |
| T-18 | Licença-prêmio e férias em dinheiro | Teto | N | Fora da prévia do teto, com aviso. |
| T-19 | Ressarcimento de diligências do Oficial de Justiça | SPPREV | N | Ressarcimento fora da folha no padrão adotado. |
| T-19 | Ressarcimento de diligências do Oficial de Justiça | IAMSPE | N | Ressarcimento fora da folha no padrão adotado. |
| T-19 | Ressarcimento de diligências do Oficial de Justiça | IRRF | N | Tratado como ressarcimento; falta informe de rendimentos. |
| T-19 | Ressarcimento de diligências do Oficial de Justiça | Teto | N | Fora do teto no padrão adotado. |
| T-20 | Auxílio-alimentação | IRRF | N | O art. 6º, I, isenta alimentação e transporte fornecidos gratuitamente; falta o ato que trate o pagamento em dinheiro. |
| T-20 | Auxílio-transporte | IRRF | N | O art. 6º, I, isenta alimentação e transporte fornecidos gratuitamente; falta o ato que trate o pagamento em dinheiro. |
| T-20 | Auxílio-saúde | IRRF | N | O art. 6º, I, isenta alimentação e transporte fornecidos gratuitamente; falta o ato que trate o pagamento em dinheiro. |
| T-20 | Auxílio creche-escola | IRRF | N | O art. 6º, I, isenta alimentação e transporte fornecidos gratuitamente; falta o ato que trate o pagamento em dinheiro. |
| T-20 | Auxílio a filho com deficiência | IRRF | N | O art. 6º, I, isenta alimentação e transporte fornecidos gratuitamente; falta o ato que trate o pagamento em dinheiro. |

## 4. Descontos

| Desconto | Conta | Deduz do IRRF | Fontes | Situação | Pendência |
| --- | --- | --- | --- | --- | --- |
| Contribuição ao RPPS/SPPREV | 11%, 12%, 14% e 16% por faixa (R$ 1.621,00; R$ 4.174,58; R$ 8.475,55), arredondada só no total. | Sim | E01, L07, L08 | Lida |  |
| Comissionado sem cargo efetivo | 7,5%, 9%, 12% e 14% até R$ 8.475,55. | Sim | E02 | Lida |  |
| Previdência complementar | Até 7,5% do que passa do teto do RGPS. | Sim, até a alíquota do patrocinador (7,5%) | L09, L19, E03 | Lida | T-16 |
| Assistência médica | Titular 2% ou 3% (59 anos); beneficiário 0,5% ou 1%; agregado 2% ou 3%. | Não | L10 | Lida |  |
| Imposto de renda na fonte | Tabela mensal de global_config, dedução legal ou simplificada e redutor da Lei 15.270. | — | L16, L18 | Lida |  |
| Pensão alimentícia | Percentual ou valor fixo (PROJECT_RULES, 4.3). | Sim, com título confirmado | L18 | Lida |  |
| Abate-teto | Excesso sobre R$ 41.845,49. Só prévia, desligado. | Reduz as bases | L17, E06 | A conferir | T-07 |

## 5. Fundamento de cada célula

| Rubrica | Campo | Marca | Regra | Fontes | Situação |
| --- | --- | :---: | --- | --- | --- |
| Padrão de vencimento | AQ | S | Vencimento (padrão ou salário-base) do cargo exercido. | L01, T20 | Lida |
| Padrão de vencimento | ATS | S | Vencimento e verbas permanentes formam a base do quinquênio. | L01, T21 | Lida |
| Padrão de vencimento | 6ª parte | S | Vencimento e verbas permanentes formam a base da sexta-parte. | L01, T21 | Lida |
| Padrão de vencimento | SPPREV | S | Vencimento e vantagens permanentes formam a base de contribuição. | L07 | Lida |
| Padrão de vencimento | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Padrão de vencimento | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Padrão de vencimento | 13º | S | Parcela percebida em caráter permanente compõe a remuneração integral (art. 1º, § 1º). | L11 | Lida |
| Padrão de vencimento | Férias | S | Compõe o salário normal das férias, sobre o qual se calcula o terço. | L17, T09 | Lida |
| Padrão de vencimento | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Padrão de vencimento | Incorporação | S | Vantagem permanente: integra a remuneração e a base previdenciária. | L07 | Lida |
| Gratificação Judiciária do cargo efetivo | AQ | S | Os vencimentos equivalentes à base previdenciária incluem a GJ (art. 37-B). | L01, T20 | Lida |
| Gratificação Judiciária do cargo efetivo | ATS | S | Vencimento e verbas permanentes formam a base do quinquênio. | L01, T21 | Lida |
| Gratificação Judiciária do cargo efetivo | 6ª parte | S | Vencimento e verbas permanentes formam a base da sexta-parte. | L01, T21 | Lida |
| Gratificação Judiciária do cargo efetivo | SPPREV | S | Vencimento e vantagens permanentes formam a base de contribuição. | L07 | Lida |
| Gratificação Judiciária do cargo efetivo | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Gratificação Judiciária do cargo efetivo | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Gratificação Judiciária do cargo efetivo | 13º | S | Parcela percebida em caráter permanente compõe a remuneração integral (art. 1º, § 1º). | L11 | Lida |
| Gratificação Judiciária do cargo efetivo | Férias | S | Compõe o salário normal das férias, sobre o qual se calcula o terço. | L17, T09 | Lida |
| Gratificação Judiciária do cargo efetivo | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Gratificação Judiciária do cargo efetivo | Incorporação | S | Vantagem permanente: integra a remuneração e a base previdenciária. | L07 | Lida |
| Outras parcelas da tabela (parcela fixa) | AQ | NC (S)* | Nome jurídico, natureza e ato da parcela não confirmados. | T01 | A conferir |
| Outras parcelas da tabela (parcela fixa) | ATS | NC (S)* | Nome jurídico, natureza e ato da parcela não confirmados. | T01 | A conferir |
| Outras parcelas da tabela (parcela fixa) | 6ª parte | NC (S)* | Nome jurídico, natureza e ato da parcela não confirmados. | T01 | A conferir |
| Outras parcelas da tabela (parcela fixa) | SPPREV | NC (S)* | Nome jurídico, natureza e ato da parcela não confirmados. | T01 | A conferir |
| Outras parcelas da tabela (parcela fixa) | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Outras parcelas da tabela (parcela fixa) | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Outras parcelas da tabela (parcela fixa) | 13º | NC (S)* | Nome jurídico, natureza e ato da parcela não confirmados. | T01 | A conferir |
| Outras parcelas da tabela (parcela fixa) | Férias | NC (S)* | Nome jurídico, natureza e ato da parcela não confirmados. | T01 | A conferir |
| Outras parcelas da tabela (parcela fixa) | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Outras parcelas da tabela (parcela fixa) | Incorporação | NC (S)* | Falta o ato que institui a parcela. | T01 | A conferir |
| Diferença de lotação em gabinete | AQ | NC (S)* | Falta o ato e o código de folha do excedente de gabinete. | T01, T19 | A conferir |
| Diferença de lotação em gabinete | ATS | NC (S)* | Falta o ato e o código de folha do excedente de gabinete. | T01, T19 | A conferir |
| Diferença de lotação em gabinete | 6ª parte | NC (S)* | Falta o ato e o código de folha do excedente de gabinete. | T01, T19 | A conferir |
| Diferença de lotação em gabinete | SPPREV | NC (N)* | Padrão: não incorporado, com opção pela base ampliada. Falta holerite de gabinete. | L07, T01 | A conferir |
| Diferença de lotação em gabinete | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Diferença de lotação em gabinete | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Diferença de lotação em gabinete | 13º | NC (S)* | Falta o ato e o código de folha do excedente de gabinete. | T01, T19 | A conferir |
| Diferença de lotação em gabinete | Férias | NC (S)* | Falta o ato e o código de folha do excedente de gabinete. | T01, T19 | A conferir |
| Diferença de lotação em gabinete | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Diferença de lotação em gabinete | Incorporação | NC (N)* | Natureza do excedente não confirmada. | T01 | A conferir |
| Regime Especial de Trabalho Externo Judicial | AQ | NC (S)* | O art. 37, § 3º, favorece incluir; falta holerite de Oficial com AQ. | L01 | A conferir |
| Regime Especial de Trabalho Externo Judicial | ATS | S | Quinquênio incide sobre a RETEJ (art. 37, § 2º). | L01, L03 | Lida |
| Regime Especial de Trabalho Externo Judicial | 6ª parte | S | Sexta-parte incide sobre a RETEJ (art. 37, § 2º). | L01, L03 | Lida |
| Regime Especial de Trabalho Externo Judicial | SPPREV | S | Vencimento e vantagens permanentes formam a base de contribuição. | L07 | Lida |
| Regime Especial de Trabalho Externo Judicial | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Regime Especial de Trabalho Externo Judicial | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Regime Especial de Trabalho Externo Judicial | 13º | S | Parcela percebida em caráter permanente compõe a remuneração integral (art. 1º, § 1º). | L11 | Lida |
| Regime Especial de Trabalho Externo Judicial | Férias | S | Compõe o salário normal das férias, sobre o qual se calcula o terço. | L17, T09 | Lida |
| Regime Especial de Trabalho Externo Judicial | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Regime Especial de Trabalho Externo Judicial | Incorporação | S | Vantagem permanente: integra a remuneração e a base previdenciária. | L07 | Lida |
| Décimos de cargo incorporados (valor informado) | AQ | S | Tema 40: os décimos constitucionais incorporados compõem a base. | L01, T20 | Lida |
| Décimos de cargo incorporados (valor informado) | ATS | S | Vencimento e verbas permanentes formam a base do quinquênio. | L01, T21 | Lida |
| Décimos de cargo incorporados (valor informado) | 6ª parte | S | Vencimento e verbas permanentes formam a base da sexta-parte. | L01, T21 | Lida |
| Décimos de cargo incorporados (valor informado) | SPPREV | S | Vencimento e vantagens permanentes formam a base de contribuição. | L07 | Lida |
| Décimos de cargo incorporados (valor informado) | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Décimos de cargo incorporados (valor informado) | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Décimos de cargo incorporados (valor informado) | 13º | S | Gratificação incorporada compõe a remuneração integral (art. 1º, § 1º, item 4). | L11 | Lida |
| Décimos de cargo incorporados (valor informado) | Férias | S | Compõe o salário normal das férias, sobre o qual se calcula o terço. | L17, T09 | Lida |
| Décimos de cargo incorporados (valor informado) | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Décimos de cargo incorporados (valor informado) | Incorporação | S | Vantagem permanente: integra a remuneração e a base previdenciária. | L07 | Lida |
| Diferença de cargo em comissão | AQ | NC (S)* | Falta holerite de comissionado com origem efetiva. | T25 | A conferir |
| Diferença de cargo em comissão | ATS | NC (S)* | Falta holerite de comissionado com origem efetiva. | T25 | A conferir |
| Diferença de cargo em comissão | 6ª parte | NC (S)* | Falta holerite de comissionado com origem efetiva. | T25 | A conferir |
| Diferença de cargo em comissão | SPPREV | Op | Parcela de cargo em comissão fora da base padrão; entra com a opção pela base ampliada. | L07, T16 | Lida |
| Diferença de cargo em comissão | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Diferença de cargo em comissão | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Diferença de cargo em comissão | 13º | NC (S)* | Falta holerite de comissionado com origem efetiva. | T25 | A conferir |
| Diferença de cargo em comissão | Férias | NC (S)* | Falta holerite de comissionado com origem efetiva. | T25 | A conferir |
| Diferença de cargo em comissão | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Diferença de cargo em comissão | Incorporação | N | Parcela de cargo em comissão é opcional na base e não se incorpora. | L07 | Lida |
| Gratificação pelo Desempenho de Atividades Cartorárias | AQ | NC | O plano não fixa padrão e nenhum ato lido trata o AQ sobre esta gratificação. | T20, L01 | A conferir |
| Gratificação pelo Desempenho de Atividades Cartorárias | ATS | S | Quinquênio e sexta-parte incidem (LC 1.217, art. 11, § 2º). | L02 | Lida |
| Gratificação pelo Desempenho de Atividades Cartorárias | 6ª parte | S | Quinquênio e sexta-parte incidem (LC 1.217, art. 11, § 2º). | L02 | Lida |
| Gratificação pelo Desempenho de Atividades Cartorárias | SPPREV | Op | Não incorporada no anexo do tutorial da SGP: fora da base padrão; entra com a opção pela base ampliada. | L07, T16, T25 | Lida |
| Gratificação pelo Desempenho de Atividades Cartorárias | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Gratificação pelo Desempenho de Atividades Cartorárias | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Gratificação pelo Desempenho de Atividades Cartorárias | 13º | NC (S)* | Falta demonstrativo de 13º e de férias. | L11 | A conferir |
| Gratificação pelo Desempenho de Atividades Cartorárias | Férias | NC (S)* | Falta demonstrativo de 13º e de férias. | L11 | A conferir |
| Gratificação pelo Desempenho de Atividades Cartorárias | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Gratificação pelo Desempenho de Atividades Cartorárias | Incorporação | NC (N)* | Regra de incorporação não confirmada. | L07 | A conferir |
| Gratificação de Pesquisador | AQ | NC | O plano não fixa padrão e nenhum ato lido trata o AQ sobre esta gratificação. | T20, L01 | A conferir |
| Gratificação de Pesquisador | ATS | S | Quinquênio e sexta-parte incidem (LC 1.111, art. 36, § 3º). | L01 | Lida |
| Gratificação de Pesquisador | 6ª parte | S | Quinquênio e sexta-parte incidem (LC 1.111, art. 36, § 3º). | L01 | Lida |
| Gratificação de Pesquisador | SPPREV | Op | Não incorporada no anexo do tutorial da SGP: fora da base padrão; entra com a opção pela base ampliada. | L07, T16, T25 | Lida |
| Gratificação de Pesquisador | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Gratificação de Pesquisador | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Gratificação de Pesquisador | 13º | NC (S)* | Falta demonstrativo de 13º e de férias. | L11 | A conferir |
| Gratificação de Pesquisador | Férias | NC (S)* | Falta demonstrativo de 13º e de férias. | L11 | A conferir |
| Gratificação de Pesquisador | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Gratificação de Pesquisador | Incorporação | NC (N)* | Regra de incorporação não confirmada. | L07 | A conferir |
| Gratificação de Estenotipista | AQ | NC | O plano não fixa padrão e nenhum ato lido trata o AQ sobre esta gratificação. | T20, L01 | A conferir |
| Gratificação de Estenotipista | ATS | S | Quinquênio e sexta-parte incidem (LC 1.111, art. 36, § 3º). | L01 | Lida |
| Gratificação de Estenotipista | 6ª parte | S | Quinquênio e sexta-parte incidem (LC 1.111, art. 36, § 3º). | L01 | Lida |
| Gratificação de Estenotipista | SPPREV | Op | Não incorporada no anexo do tutorial da SGP: fora da base padrão; entra com a opção pela base ampliada. | L07, T16, T25 | Lida |
| Gratificação de Estenotipista | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Gratificação de Estenotipista | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Gratificação de Estenotipista | 13º | NC (S)* | Falta demonstrativo de 13º e de férias. | L11 | A conferir |
| Gratificação de Estenotipista | Férias | NC (S)* | Falta demonstrativo de 13º e de férias. | L11 | A conferir |
| Gratificação de Estenotipista | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Gratificação de Estenotipista | Incorporação | NC (N)* | Regra de incorporação não confirmada. | L07 | A conferir |
| Gratificação de representação (gabinete e eproc) | AQ | NC | O plano não fixa padrão e nenhum ato lido trata o AQ sobre a representação. | T20 | A conferir |
| Gratificação de representação (gabinete e eproc) | ATS | NC (N)* | Representação não entra no padrão adotado; falta holerite. | T21 | A conferir |
| Gratificação de representação (gabinete e eproc) | 6ª parte | NC (N)* | Representação não entra no padrão adotado; falta holerite. | T21 | A conferir |
| Gratificação de representação (gabinete e eproc) | SPPREV | Op | Gratificação não incorporada fora da base padrão; entra com a opção pela base ampliada. | L07, T16 | Lida |
| Gratificação de representação (gabinete e eproc) | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Gratificação de representação (gabinete e eproc) | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Gratificação de representação (gabinete e eproc) | 13º | 1/12 | Entra por 1/12 da média do ano (art. 1º, § 2º, item 3). | L11 | Lida |
| Gratificação de representação (gabinete e eproc) | Férias | NC (S)* | Falta demonstrativo de férias. | T09 | A conferir |
| Gratificação de representação (gabinete e eproc) | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Gratificação de representação (gabinete e eproc) | Incorporação | N | Não incorporada: depende de designação e pode cessar. | L07 | Lida |
| Gratificação de representação incorporada (valor informado) | AQ | NC | Nenhum ato lido trata o AQ sobre a representação incorporada. | T20 | A conferir |
| Gratificação de representação incorporada (valor informado) | ATS | S | O tutorial da folha põe as representações incorporadas na base de ATS. | T25, L01 | Lida |
| Gratificação de representação incorporada (valor informado) | 6ª parte | S | O tutorial da folha põe as representações incorporadas na base de sexta-parte. | T25, L01 | Lida |
| Gratificação de representação incorporada (valor informado) | SPPREV | S | Vencimento e vantagens permanentes formam a base de contribuição. | L07 | Lida |
| Gratificação de representação incorporada (valor informado) | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Gratificação de representação incorporada (valor informado) | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Gratificação de representação incorporada (valor informado) | 13º | S | Gratificação incorporada compõe a remuneração integral (art. 1º, § 1º, item 4). | L11 | Lida |
| Gratificação de representação incorporada (valor informado) | Férias | S | Compõe o salário normal das férias, sobre o qual se calcula o terço. | L17, T09 | Lida |
| Gratificação de representação incorporada (valor informado) | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Gratificação de representação incorporada (valor informado) | Incorporação | S | Vantagem permanente: integra a remuneração e a base previdenciária. | L07 | Lida |
| AQ sobre parcelas permanentes | AQ | N | O AQ não incide sobre si mesmo (art. 37-A, § 4º). | L01 | Lida |
| AQ sobre parcelas permanentes | ATS | NC (S)* | A lei veda vantagem sobre o AQ (art. 37-A, § 4º); a inclusão vem do Comunicado 94/2024, lido só em cópia. | T24, L01 | A conferir |
| AQ sobre parcelas permanentes | 6ª parte | NC (S)* | Mesma base do quinquênio: falta o Comunicado 94/2024 na origem. | T24, L01 | A conferir |
| AQ sobre parcelas permanentes | SPPREV | NC (S)* | Padrão adotado: incide. O art. 37-A, § 4º (não se incorpora) com a LC 1.012, art. 8º, § 1º, item 8, pesa contra; falta a resposta do TJSP ou holerite. | L01, L07, T16 | A conferir |
| AQ sobre parcelas permanentes | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| AQ sobre parcelas permanentes | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| AQ sobre parcelas permanentes | 13º | NC (S)* | Falta demonstrativo de 13º. | L11 | A conferir |
| AQ sobre parcelas permanentes | Férias | NC (S)* | Falta demonstrativo de férias. | T09 | A conferir |
| AQ sobre parcelas permanentes | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| AQ sobre parcelas permanentes | Incorporação | N | Não se incorpora para nenhum efeito (art. 37-A, § 4º). | L01 | Lida |
| AQ sobre parcelas não incorporadas | AQ | N | O AQ não incide sobre si mesmo (art. 37-A, § 4º). | L01 | Lida |
| AQ sobre parcelas não incorporadas | ATS | NC (S)* | A lei veda vantagem sobre o AQ (art. 37-A, § 4º); a inclusão vem do Comunicado 94/2024, lido só em cópia. | T24, L01 | A conferir |
| AQ sobre parcelas não incorporadas | 6ª parte | NC (S)* | Mesma base do quinquênio: falta o Comunicado 94/2024 na origem. | T24, L01 | A conferir |
| AQ sobre parcelas não incorporadas | SPPREV | NC (N)* | Padrão: fora da base, com a opção pela base ampliada. Falta ato ou holerite. | L07, T16 | A conferir |
| AQ sobre parcelas não incorporadas | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| AQ sobre parcelas não incorporadas | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| AQ sobre parcelas não incorporadas | 13º | NC (S)* | Falta demonstrativo de 13º. | L11 | A conferir |
| AQ sobre parcelas não incorporadas | Férias | NC (S)* | Falta demonstrativo de férias. | T09 | A conferir |
| AQ sobre parcelas não incorporadas | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| AQ sobre parcelas não incorporadas | Incorporação | N | Não se incorpora para nenhum efeito (art. 37-A, § 4º). | L01 | Lida |
| AQ por decisão judicial sobre parcelas incorporadas | AQ | N | O AQ não incide sobre si mesmo (art. 37-A, § 4º). | L01 | Lida |
| AQ por decisão judicial sobre parcelas incorporadas | ATS | NC (S)* | A lei veda vantagem sobre o AQ (art. 37-A, § 4º); a inclusão vem do Comunicado 94/2024, lido só em cópia. | T24, L01 | A conferir |
| AQ por decisão judicial sobre parcelas incorporadas | 6ª parte | NC (S)* | Mesma base do quinquênio: falta o Comunicado 94/2024 na origem. | T24, L01 | A conferir |
| AQ por decisão judicial sobre parcelas incorporadas | SPPREV | NC (S)* | Padrão adotado: incide. O art. 37-A, § 4º (não se incorpora) com a LC 1.012, art. 8º, § 1º, item 8, pesa contra; falta a resposta do TJSP ou holerite. | L07, T16 | A conferir |
| AQ por decisão judicial sobre parcelas incorporadas | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| AQ por decisão judicial sobre parcelas incorporadas | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| AQ por decisão judicial sobre parcelas incorporadas | 13º | NC (S)* | Falta demonstrativo de 13º. | L11 | A conferir |
| AQ por decisão judicial sobre parcelas incorporadas | Férias | NC (S)* | Falta demonstrativo de férias. | T09 | A conferir |
| AQ por decisão judicial sobre parcelas incorporadas | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| AQ por decisão judicial sobre parcelas incorporadas | Incorporação | N | Não se incorpora para nenhum efeito (art. 37-A, § 4º). | L01 | Lida |
| AQ por decisão judicial sobre parcelas não incorporadas | AQ | N | O AQ não incide sobre si mesmo (art. 37-A, § 4º). | L01 | Lida |
| AQ por decisão judicial sobre parcelas não incorporadas | ATS | NC (S)* | A lei veda vantagem sobre o AQ (art. 37-A, § 4º); a inclusão vem do Comunicado 94/2024, lido só em cópia. | T24, L01 | A conferir |
| AQ por decisão judicial sobre parcelas não incorporadas | 6ª parte | NC (S)* | Mesma base do quinquênio: falta o Comunicado 94/2024 na origem. | T24, L01 | A conferir |
| AQ por decisão judicial sobre parcelas não incorporadas | SPPREV | NC (N)* | Padrão: fora da base, com a opção pela base ampliada. Falta ato ou holerite. | L07, T16 | A conferir |
| AQ por decisão judicial sobre parcelas não incorporadas | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| AQ por decisão judicial sobre parcelas não incorporadas | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| AQ por decisão judicial sobre parcelas não incorporadas | 13º | NC (S)* | Falta demonstrativo de 13º. | L11 | A conferir |
| AQ por decisão judicial sobre parcelas não incorporadas | Férias | NC (S)* | Falta demonstrativo de férias. | T09 | A conferir |
| AQ por decisão judicial sobre parcelas não incorporadas | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| AQ por decisão judicial sobre parcelas não incorporadas | Incorporação | N | Não se incorpora para nenhum efeito (art. 37-A, § 4º). | L01 | Lida |
| Quinquênios sobre verbas permanentes | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Quinquênios sobre verbas permanentes | ATS | N | O quinquênio não incide sobre si nem sobre a sexta-parte. | L01 | Lida |
| Quinquênios sobre verbas permanentes | 6ª parte | S | O quinquênio permanente compõe a base da sexta-parte. | L01, T21 | Lida |
| Quinquênios sobre verbas permanentes | SPPREV | S | Vencimento e vantagens permanentes formam a base de contribuição. | L07 | Lida |
| Quinquênios sobre verbas permanentes | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Quinquênios sobre verbas permanentes | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Quinquênios sobre verbas permanentes | 13º | S | Parcela percebida em caráter permanente compõe a remuneração integral (art. 1º, § 1º). | L11 | Lida |
| Quinquênios sobre verbas permanentes | Férias | S | Compõe o salário normal das férias, sobre o qual se calcula o terço. | L17, T09 | Lida |
| Quinquênios sobre verbas permanentes | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Quinquênios sobre verbas permanentes | Incorporação | S | Vantagem permanente: integra a remuneração e a base previdenciária. | L07 | Lida |
| Quinquênios sobre verbas não incorporadas | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Quinquênios sobre verbas não incorporadas | ATS | N | O quinquênio não incide sobre si nem sobre a sexta-parte. | L01 | Lida |
| Quinquênios sobre verbas não incorporadas | 6ª parte | NC (S)* | O exemplo da SGP inclui; lido só em cópia. | T25 | A conferir |
| Quinquênios sobre verbas não incorporadas | SPPREV | Op | Adicional sobre parcela não incorporada fora da base padrão; entra com a opção pela base ampliada. | L07, T16 | Lida |
| Quinquênios sobre verbas não incorporadas | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Quinquênios sobre verbas não incorporadas | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Quinquênios sobre verbas não incorporadas | 13º | NC (S)* | Falta demonstrativo de 13º e de férias. | L11 | A conferir |
| Quinquênios sobre verbas não incorporadas | Férias | NC (S)* | Falta demonstrativo de 13º e de férias. | L11 | A conferir |
| Quinquênios sobre verbas não incorporadas | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Quinquênios sobre verbas não incorporadas | Incorporação | NC (N)* | Falta o ato sobre a parte não incorporada. | T25 | A conferir |
| Sexta-parte sobre verbas permanentes | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Sexta-parte sobre verbas permanentes | ATS | N | O quinquênio não incide sobre si nem sobre a sexta-parte. | L01 | Lida |
| Sexta-parte sobre verbas permanentes | 6ª parte | N | A sexta-parte não incide sobre si. | L01 | Lida |
| Sexta-parte sobre verbas permanentes | SPPREV | S | Vencimento e vantagens permanentes formam a base de contribuição. | L07 | Lida |
| Sexta-parte sobre verbas permanentes | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Sexta-parte sobre verbas permanentes | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Sexta-parte sobre verbas permanentes | 13º | S | Parcela percebida em caráter permanente compõe a remuneração integral (art. 1º, § 1º). | L11 | Lida |
| Sexta-parte sobre verbas permanentes | Férias | S | Compõe o salário normal das férias, sobre o qual se calcula o terço. | L17, T09 | Lida |
| Sexta-parte sobre verbas permanentes | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Sexta-parte sobre verbas permanentes | Incorporação | S | Vantagem permanente: integra a remuneração e a base previdenciária. | L07 | Lida |
| Sexta-parte sobre verbas não incorporadas | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Sexta-parte sobre verbas não incorporadas | ATS | N | O quinquênio não incide sobre si nem sobre a sexta-parte. | L01 | Lida |
| Sexta-parte sobre verbas não incorporadas | 6ª parte | N | A sexta-parte não incide sobre si. | L01 | Lida |
| Sexta-parte sobre verbas não incorporadas | SPPREV | Op | Adicional sobre parcela não incorporada fora da base padrão; entra com a opção pela base ampliada. | L07, T16 | Lida |
| Sexta-parte sobre verbas não incorporadas | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Sexta-parte sobre verbas não incorporadas | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Sexta-parte sobre verbas não incorporadas | 13º | NC (S)* | Falta demonstrativo de 13º e de férias. | L11 | A conferir |
| Sexta-parte sobre verbas não incorporadas | Férias | NC (S)* | Falta demonstrativo de 13º e de férias. | L11 | A conferir |
| Sexta-parte sobre verbas não incorporadas | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Sexta-parte sobre verbas não incorporadas | Incorporação | NC (N)* | Falta o ato sobre a parte não incorporada. | T25 | A conferir |
| Adicional de insalubridade | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Adicional de insalubridade | ATS | NC (N)* | Padrão: fora. Falta holerite ou laudo com valor. | L12, L07 | A conferir |
| Adicional de insalubridade | 6ª parte | NC (N)* | Padrão: fora. Falta holerite ou laudo com valor. | L12, L07 | A conferir |
| Adicional de insalubridade | SPPREV | Op | Parcela de local de trabalho, não incorporada: fora da base padrão; entra com a opção pela base ampliada (LC 1.012, art. 8º, §§ 1º e 2º). | L07, T16, T25 | Lida |
| Adicional de insalubridade | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Adicional de insalubridade | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Adicional de insalubridade | 13º | 1/12 | Entra por 1/12 da média do ano (art. 1º, § 2º, item 12). | L11 | Lida |
| Adicional de insalubridade | Férias | NC (S)* | Falta demonstrativo de férias. | T09 | A conferir |
| Adicional de insalubridade | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Adicional de insalubridade | Incorporação | NC (N)* | Regra de incorporação não confirmada. | L12 | A conferir |
| Diferença por substituição eventual | AQ | NC | Nenhum ato lido trata o AQ sobre a diferença de substituição. | T20 | A conferir |
| Diferença por substituição eventual | ATS | NC (N)* | O tutorial da folha não trata da substituição eventual. Fica fora no padrão adotado, também quando a pessoa não diz o tipo; falta holerite. | T25, T21 | A conferir |
| Diferença por substituição eventual | 6ª parte | NC (N)* | O tutorial da folha não trata da substituição eventual. Fica fora no padrão adotado, também quando a pessoa não diz o tipo; falta holerite. | T25, T21 | A conferir |
| Diferença por substituição eventual | SPPREV | Op | Diferença por substituição fora da base padrão; entra com a opção pela base ampliada. | L07, T16 | Lida |
| Diferença por substituição eventual | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Diferença por substituição eventual | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Diferença por substituição eventual | 13º | 1/12 | Diferença por substituição entra por 1/12 da média do ano (art. 1º, § 2º, item 11). | L11 | Lida |
| Diferença por substituição eventual | Férias | Op | Só com mais de um ano de percepção (Regulamento, art. 51). | T17 | Lida |
| Diferença por substituição eventual | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Diferença por substituição eventual | Incorporação | N | Diferença temporária não se incorpora. | L07 | Lida |
| Designação em substituição ou em cargo vago | AQ | NC | Nenhum ato lido trata o AQ sobre a diferença de substituição. | T20 | A conferir |
| Designação em substituição ou em cargo vago | ATS | S | O tutorial da folha põe na base de ATS os códigos de diferença de cargo em comissão iniciados por 011. | T25, L01 | Lida |
| Designação em substituição ou em cargo vago | 6ª parte | S | O tutorial da folha põe na base de sexta-parte os códigos de diferença de cargo em comissão iniciados por 011. | T25, L01 | Lida |
| Designação em substituição ou em cargo vago | SPPREV | Op | Diferença por substituição fora da base padrão; entra com a opção pela base ampliada. | L07, T16 | Lida |
| Designação em substituição ou em cargo vago | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Designação em substituição ou em cargo vago | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Designação em substituição ou em cargo vago | 13º | 1/12 | Entra por 1/12 da média do ano (art. 1º, § 2º, item 11), com os quinquênios e a sexta-parte sobre a média. | L11 | Lida |
| Designação em substituição ou em cargo vago | Férias | Op | Só com mais de um ano de percepção (Regulamento, art. 51). | T17 | Lida |
| Designação em substituição ou em cargo vago | Teto | S | Entra no limite: vantagens de qualquer natureza. | L17 | Lida |
| Designação em substituição ou em cargo vago | Incorporação | N | Diferença temporária não se incorpora. | L07 | Lida |
| Abono de permanência | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Abono de permanência | ATS | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Abono de permanência | 6ª parte | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Abono de permanência | SPPREV | N | O abono de permanência está excluído da base (art. 8º, § 1º, item 9). | L07 | Lida |
| Abono de permanência | IAMSPE | S | Entra na retribuição total mensal: toda parcela percebida a qualquer título. | L10 | Lida |
| Abono de permanência | IRRF | S | Rendimento tributável: a tributação não depende do nome da parcela. | L18, L16 | Lida |
| Abono de permanência | 13º | NC (N)* | Há decisões que mandam incluir; falta ato do TJSP. | L11, L07 | A conferir |
| Abono de permanência | Férias | NC (N)* | Há decisões que mandam incluir; falta ato do TJSP. | L07 | A conferir |
| Abono de permanência | Teto | NC (N)* | Pendente: fora da prévia do teto, com aviso. | L17 | A conferir |
| Abono de permanência | Incorporação | N | Não integra o cálculo de benefício previdenciário. | L07 | Lida |
| 13º salário | AQ | N | É calculado a partir do AQ; não compõe a base dele. | T20 | Lida |
| 13º salário | ATS | N | Parcela eventual: fora da base. | T21 | Lida |
| 13º salário | 6ª parte | N | Parcela eventual: fora da base. | T21 | Lida |
| 13º salário | SPPREV | S | O 13º entra na incidência das contribuições (art. 10). | L07 | Lida |
| 13º salário | IAMSPE | S | O 13º integra a retribuição total (art. 20, § 3º). | L10 | Lida |
| 13º salário | IRRF | S | Tributável e calculado em separado. | L18, L16 | Lida |
| 13º salário | 13º | N | Não compõe o próprio 13º; o terço de férias fica fora dele (art. 1º, § 4º, item 3). | L11 | Lida |
| 13º salário | Férias | N | Não compõe a base do terço. | L17 | Lida |
| 13º salário | Teto | NC (S)* | Limite aplicado em separado; falta ato do TJSP. | L17 | A conferir |
| 13º salário | Incorporação | N | Parcela anual ou eventual. | L11 | Lida |
| Terço constitucional de férias | AQ | N | É calculado a partir do AQ; não compõe a base dele. | T20 | Lida |
| Terço constitucional de férias | ATS | N | Parcela eventual: fora da base. | T21 | Lida |
| Terço constitucional de férias | 6ª parte | N | Parcela eventual: fora da base. | T21 | Lida |
| Terço constitucional de férias | SPPREV | NC (N)* | Padrão: sem SPPREV; falta demonstrativo de férias. | L07 | A conferir |
| Terço constitucional de férias | IAMSPE | S | O terço integra a retribuição total (art. 20, § 3º). | L10 | Lida |
| Terço constitucional de férias | IRRF | S | Tributável e calculado em separado. | L18, L16 | Lida |
| Terço constitucional de férias | 13º | N | Não compõe o próprio 13º; o terço de férias fica fora dele (art. 1º, § 4º, item 3). | L11 | Lida |
| Terço constitucional de férias | Férias | N | Não compõe a base do terço. | L17 | Lida |
| Terço constitucional de férias | Teto | NC (S)* | Limite aplicado em separado; falta ato do TJSP. | L17 | A conferir |
| Terço constitucional de férias | Incorporação | N | Parcela anual ou eventual. | L11 | Lida |
| Auxílio-alimentação | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Auxílio-alimentação | ATS | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Auxílio-alimentação | 6ª parte | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Auxílio-alimentação | SPPREV | N | Excluído da base (art. 8º, § 1º, item 5). | L07 | Lida |
| Auxílio-alimentação | IAMSPE | N | Excluída a diária ou ajuda de custo de alimentação (art. 20, § 3º). | L10, T17 | Lida |
| Auxílio-alimentação | IRRF | NC (N)* | O art. 6º, I, isenta alimentação e transporte fornecidos gratuitamente; falta o ato que trate o pagamento em dinheiro. | L18 | A conferir |
| Auxílio-alimentação | 13º | N | Indenização e verba estranha à remuneração ficam fora (art. 1º, § 4º). | L11 | Lida |
| Auxílio-alimentação | Férias | N | Só é pago em dia trabalhado. | T06 | Lida |
| Auxílio-alimentação | Teto | NC (N)* | A CF, art. 37, § 11 (EC 135/2024), exige lei nacional para excluir parcela indenizatória; falta ler a regra de transição. | L17 | A conferir |
| Auxílio-alimentação | Incorporação | N | Indenizatório. | T17 | Lida |
| Auxílio-transporte | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Auxílio-transporte | ATS | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Auxílio-transporte | 6ª parte | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Auxílio-transporte | SPPREV | N | Excluído da base (art. 8º, § 1º, item 2). | L07 | Lida |
| Auxílio-transporte | IAMSPE | N | Excluído (art. 20, § 3º). | L10, T17 | Lida |
| Auxílio-transporte | IRRF | NC (N)* | O art. 6º, I, isenta alimentação e transporte fornecidos gratuitamente; falta o ato que trate o pagamento em dinheiro. | L18 | A conferir |
| Auxílio-transporte | 13º | N | Excluído (art. 1º, § 4º, item 6). | L11 | Lida |
| Auxílio-transporte | Férias | N | Só é pago em dia presencial. | T04 | Lida |
| Auxílio-transporte | Teto | NC (N)* | A CF, art. 37, § 11 (EC 135/2024), exige lei nacional para excluir parcela indenizatória; falta ler a regra de transição. | L17 | A conferir |
| Auxílio-transporte | Incorporação | N | Indenizatório. | T17 | Lida |
| Auxílio-saúde | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Auxílio-saúde | ATS | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Auxílio-saúde | 6ª parte | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Auxílio-saúde | SPPREV | NC (N)* | Não está nas exclusões do art. 8º, § 1º; falta ato que trate a natureza. | L07 | A conferir |
| Auxílio-saúde | IAMSPE | NC (N)* | O DL 257/1970, art. 20, § 3º, não lista a verba entre as exclusões. | L10 | A conferir |
| Auxílio-saúde | IRRF | NC (N)* | O art. 6º, I, isenta alimentação e transporte fornecidos gratuitamente; falta o ato que trate o pagamento em dinheiro. | L18 | A conferir |
| Auxílio-saúde | 13º | N | Indenização e verba estranha à remuneração ficam fora (art. 1º, § 4º). | L11 | Lida |
| Auxílio-saúde | Férias | NC (N)* | Falta demonstrativo de férias. | T09 | A conferir |
| Auxílio-saúde | Teto | NC (N)* | A CF, art. 37, § 11 (EC 135/2024), exige lei nacional para excluir parcela indenizatória; falta ler a regra de transição. | L17 | A conferir |
| Auxílio-saúde | Incorporação | NC (N)* | Falta ato sobre a natureza. | L07 | A conferir |
| Auxílio creche-escola | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Auxílio creche-escola | ATS | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Auxílio creche-escola | 6ª parte | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Auxílio creche-escola | SPPREV | NC (N)* | Não está nas exclusões do art. 8º, § 1º; falta ato que trate a natureza. | L07 | A conferir |
| Auxílio creche-escola | IAMSPE | NC (N)* | O DL 257/1970, art. 20, § 3º, não lista a verba entre as exclusões. | L10 | A conferir |
| Auxílio creche-escola | IRRF | NC (N)* | O art. 6º, I, isenta alimentação e transporte fornecidos gratuitamente; falta o ato que trate o pagamento em dinheiro. | L18 | A conferir |
| Auxílio creche-escola | 13º | N | Indenização e verba estranha à remuneração ficam fora (art. 1º, § 4º). | L11 | Lida |
| Auxílio creche-escola | Férias | NC (N)* | Falta demonstrativo de férias. | T09 | A conferir |
| Auxílio creche-escola | Teto | NC (N)* | A CF, art. 37, § 11 (EC 135/2024), exige lei nacional para excluir parcela indenizatória; falta ler a regra de transição. | L17 | A conferir |
| Auxílio creche-escola | Incorporação | NC (N)* | Falta ato sobre a natureza. | L07 | A conferir |
| Auxílio a filho com deficiência | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Auxílio a filho com deficiência | ATS | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Auxílio a filho com deficiência | 6ª parte | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Auxílio a filho com deficiência | SPPREV | NC (N)* | Não está nas exclusões do art. 8º, § 1º; falta ato que trate a natureza. | L07 | A conferir |
| Auxílio a filho com deficiência | IAMSPE | NC (N)* | O DL 257/1970, art. 20, § 3º, não lista a verba entre as exclusões. | L10 | A conferir |
| Auxílio a filho com deficiência | IRRF | NC (N)* | O art. 6º, I, isenta alimentação e transporte fornecidos gratuitamente; falta o ato que trate o pagamento em dinheiro. | L18 | A conferir |
| Auxílio a filho com deficiência | 13º | N | Indenização e verba estranha à remuneração ficam fora (art. 1º, § 4º). | L11 | Lida |
| Auxílio a filho com deficiência | Férias | NC (N)* | Falta demonstrativo de férias. | T09 | A conferir |
| Auxílio a filho com deficiência | Teto | NC (N)* | A CF, art. 37, § 11 (EC 135/2024), exige lei nacional para excluir parcela indenizatória; falta ler a regra de transição. | L17 | A conferir |
| Auxílio a filho com deficiência | Incorporação | NC (N)* | Falta ato sobre a natureza. | L07 | A conferir |
| Licença-prêmio e férias em dinheiro | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Licença-prêmio e férias em dinheiro | ATS | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Licença-prêmio e férias em dinheiro | 6ª parte | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Licença-prêmio e férias em dinheiro | SPPREV | NC (N)* | Indenização fora da base no padrão adotado; falta ato. | L07 | A conferir |
| Licença-prêmio e férias em dinheiro | IAMSPE | NC (N)* | Sem IAMSPE no padrão adotado, com aviso. | L10 | A conferir |
| Licença-prêmio e férias em dinheiro | IRRF | NC (N)* | Sem IRRF quando não gozada por necessidade do serviço; falta leitura das súmulas 125 e 136 do STJ. | L18 | A conferir |
| Licença-prêmio e férias em dinheiro | 13º | N | Indenização e verba estranha à remuneração ficam fora (art. 1º, § 4º). | L11 | Lida |
| Licença-prêmio e férias em dinheiro | Férias | N | Não é remuneração de férias. | L17 | Lida |
| Licença-prêmio e férias em dinheiro | Teto | NC (N)* | Fora da prévia do teto, com aviso. | L17 | A conferir |
| Licença-prêmio e férias em dinheiro | Incorporação | N | Indenizatório. | T09 | Lida |
| Ressarcimento de diligências do Oficial de Justiça | AQ | N | Fora do vencimento e dos décimos, que formam a base do AQ. | T20 | Lida |
| Ressarcimento de diligências do Oficial de Justiça | ATS | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Ressarcimento de diligências do Oficial de Justiça | 6ª parte | N | Não é vencimento nem verba permanente. | L01, T21 | Lida |
| Ressarcimento de diligências do Oficial de Justiça | SPPREV | NC (N)* | Ressarcimento fora da folha no padrão adotado. | L07 | A conferir |
| Ressarcimento de diligências do Oficial de Justiça | IAMSPE | NC (N)* | Ressarcimento fora da folha no padrão adotado. | L10 | A conferir |
| Ressarcimento de diligências do Oficial de Justiça | IRRF | NC (N)* | Tratado como ressarcimento; falta informe de rendimentos. | L18 | A conferir |
| Ressarcimento de diligências do Oficial de Justiça | 13º | N | Indenização e verba estranha à remuneração ficam fora (art. 1º, § 4º). | L11 | Lida |
| Ressarcimento de diligências do Oficial de Justiça | Férias | N | Não é remuneração de férias. | L17 | Lida |
| Ressarcimento de diligências do Oficial de Justiça | Teto | NC (N)* | Fora do teto no padrão adotado. | L17 | A conferir |
| Ressarcimento de diligências do Oficial de Justiça | Incorporação | N | Ressarcimento de despesa. | T22 | Lida |

## 6. Situação das fontes citadas

| Fonte | Situação |
| --- | --- |
| L01 | Lida |
| L02 | Lida |
| L03 | Lida |
| L07 | Lida |
| L10 | Lida |
| L11 | Lida |
| L12 | Lida |
| L16 | Lida |
| L17 | Lida em parte |
| L18 | Lida em parte |
| T01 | Lida |
| T04 | Lida |
| T06 | Lida |
| T09 | Lida |
| T16 | Lida |
| T17 | Lida |
| T19 | Lida |
| T20 | Lida |
| T21 | Lida |
| T22 | Lida |
| T24 | A conferir |
| T25 | A conferir |
