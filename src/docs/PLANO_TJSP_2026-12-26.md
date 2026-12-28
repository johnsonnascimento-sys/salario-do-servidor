# Plano: servidores do Tribunal de Justiça do Estado de São Paulo (TJSP)

Data: 26/12/2026. Estado: **plano aprovado em 26/12/2026, com as recomendações das decisões D-01 a D-11** (seção 12.3). Fases 1 a 11 concluídas. Abertura em `beta` autorizada em 27/12/2026, sem holerite real, com aviso mais forte (D-09). O andamento está na seção 9.14. Sem magistrados. Regras comuns em [PROJECT_RULES.md](../../PROJECT_RULES.md). Documento de apoio: [estudo do TJSP](tjsp/ESTUDO_TJSP_2026-12-26.md), que não é fonte primária.

Convenções deste documento:

- **(novo)** marca arquivo, função, chave ou comando que ainda não existe. O que não tem a marca existe no repositório no commit `a85f8c9`.
- Caminhos curtos: `modules/` é `src/services/agency/engine/modules/`; `calculadora/` é `src/components/Calculator/`; `config/` é `src/services/config/`.
- Pendências têm código `T-01`, `T-02`… Decisões têm código `D-01`, `D-02`…
- `1-A` é o padrão da referência 1, grau A: R$ 972,37.

---

## 1. Resumo

### O que será entregue

- Um simulador para os servidores do TJSP, com as 12 etapas do PJU, resultado, holerite salvo, PDF e Excel.
- Cargos efetivos (26 denominações, 39 tabelas, graus A a R) e cargos em comissão (25 classes, níveis 1 e 2).
- Folha mensal: padrão, GJ, parcela fixa, RETEJ, AQ, quinquênios, sexta-parte, gratificações, SPPREV ou INSS, SP-PREVCOM, IAMSPE e IRRF.
- 13º, terço de férias, abono de permanência, licença-prêmio em dinheiro, pensão alimentícia, auxílios e diligências do Oficial de Justiça.
- Abate-teto pronto, com a ativação desligada.

### Recomendação de arquitetura

**Caminho C, confirmado no código.** Uma folha própria para o servidor civil estadual, ativada pela chave `state_civil_payroll_rules` (novo), com as 12 etapas do PJU na tela. Os módulos paulistas neutros saem de dentro dos arquivos `military*` para arquivos comuns, e a PMESP continua com os mesmos resultados. O caminho federal do PJU não muda.

### O que depende de você

1. Aprovar este plano e as decisões da [seção 12.3](#123-decisões-para-o-usuário).
2. Conseguir dois holerites reais: Escrevente acima do grau A com AQ e Oficial de Justiça com AQ.
3. Enviar o pedido de informação da [seção 12.5](#125-pedido-de-informação-ao-tjsp).
4. Liberar os endereços da [seção 2.4](#24-endereços-bloqueados-nesta-sessão) no ambiente, antes da fase 1.
5. Autorizar cada migration em produção, a passagem para `beta` e, depois, para `active`.

---

## 2. Fontes

**Situação:** *Lida* = texto oficial aberto em 26 ou 27/12/2026, nos trechos aplicáveis. *A conferir* = só o estudo ou cópia de associação sustenta o dado. *Não localizada* = o endereço oficial não foi encontrado.

### 2.1 Leis e decretos

| Norma | Conteúdo para o simulador | Situação |
| --- | --- | --- |
| [LC 1.111/2010](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2010/compilacao-lei.complementar-1111-25.05.2010.html) | Plano de cargos. Arts. 5º e 6º (substituição e opção pelo cargo efetivo), 7º (5% por quinquênio e sexta-parte), 35 (GJ), 36 (Pesquisador e Estenotipista), 37 (RETEJ), 37-A e 37-B (AQ), 48 (inativos) | Lida |
| [LC 1.217/2013](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2013/lei.complementar-1217-12.11.2013.html) | Criação do AQ, nível 2 dos comissionados (art. 7º) e GDAC (art. 11) | Lida |
| [LC 1.273/2015](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2015/lei.complementar-1273-17.09.2015.html) | Oficial de Justiça na referência 7 e RETEJ de 31,74% | Lida |
| [LC 1.441/2026](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2026/lei.complementar-1441-05.05.2026.html) | AQ de 7,5%, 10%, 15% e 20%, desde 06/05/2026 | Lida |
| [LC 1.012/2007](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2007/compilacao-lei.complementar-1012-05.07.2007.html) | SPPREV: alíquotas e base (art. 8º), inativos (art. 9º), 13º (art. 10), abono (art. 11) | Lida |
| [LC 1.354/2020](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2020/lei.complementar-1354-06.03.2020.html) | Alíquotas progressivas e abono de permanência (art. 28) | Lida |
| [Lei 14.653/2011](https://www.al.sp.gov.br/repositorio/legislacao/lei/2011/lei-14653-22.12.2011.html) | Regime complementar; patrocínio até 7,5% (art. 30) | Lida |
| [Decreto-Lei 257/1970](https://www.al.sp.gov.br/repositorio/legislacao/decreto.lei/1970/compilacao-decreto.lei-257-29.05.1970.html) | IAMSPE: percentuais e base (art. 20 e § 3º) e permanência de 24 meses (art. 7º, § 8º) | Lida |
| [LC 644/1989](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1989/compilacao-lei.complementar-644-26.12.1989.html) e [Decreto 70.310/2025](https://www.al.sp.gov.br/repositorio/legislacao/decreto/2025/decreto-70310-29.12.2025.html) | 13º, avos, médias e antecipação de 50% | Lida |
| [LC 432/1985](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1985/compilacao-lei.complementar-432-18.12.1985.html) | Insalubridade. O texto só traz valores até 2012 | Lida |
| [LC 506/1987](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1987/compilacao-lei.complementar-506-27.01.1987.html) | Trabalho noturno | Lida |
| [Lei 10.261/1968](https://www.al.sp.gov.br/repositorio/legislacao/lei/1968/compilacao-lei-10261-28.10.1968.html) | Estatuto: férias, licença-prêmio, diárias | Lida em parte |
| [LC 1.361/2021](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2021/compilacao-lei.complementar-1361-21.10.2021.html) | Fim do reajuste automático da insalubridade. A conversão de licença-prêmio que ela cita vale para Secretarias e autarquias, não para o Tribunal | Lida em parte |
| [LC 1.437/2025](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2025/lei.complementar-1437-23.12.2025.html) | Fracionamento das férias | Lida |
| [Lei 15.270/2025](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm) | IRRF de 2026 e redutor. A tabela já está em `global_config` | Lida |

### 2.2 Atos e páginas do TJSP

| Fonte | Conteúdo | Situação |
| --- | --- | --- |
| [Anexo 03a, abril/2026](https://www.tjsp.jus.br/Download/Portal/CanaisComunicacao/Transparencia/ResCNJ102_Default/Anexo03a/rescnj215anexo03a202604.pdf) | 39 tabelas de cargos efetivos, **com os 18 graus**, desde 01/03/2026. Publica só o total, sem separar as parcelas | Lida |
| [Anexo 03b, abril/2026](https://www.tjsp.jus.br/Download/Portal/CanaisComunicacao/Transparencia/ResCNJ102_Default/Anexo03b/rescnj215anexo03b202604.pdf) | 25 classes em comissão, dois níveis, valor integral | Lida |
| [Regulamento Interno](https://www.tjsp.jus.br/Download/Portal/Biblioteca/Biblioteca/Legislacao/RegulamentoInternoServidoresTJSP.pdf) | Substituição (48–57), transporte (118–122), alimentação (123–127), diárias (128–135), gratificações (136–144) | Lida |
| [Comunicado SGP 87/2025](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4255&idVolume=4255&pagina=79#page=79) | Base padrão da SPPREV e opção pela base ampliada. Não cita o AQ pelo nome | Lida |
| [IRDR, Tema 40](https://www.tjsp.jus.br/NugepNac/Irdr/DetalheTema?codigoNoticia=63350&pagina=1) | Base do AQ: vencimento e décimos do cargo exercido. Não cita GJ, RETEJ nem grau | Lida |
| [Entendimentos em PUIL](https://www.tjsp.jus.br/Download/Portal/NugepNac/Precedentes/EntendimentosFirmadosPuil.pdf) | PUIL 052: base do quinquênio com verbas permanentes, sem as eventuais | Lida |
| [Relatório de Gestão 2026](https://www.tjsp.jus.br/download/Portal/RelatorioDeGestao/2026/relat%C3%B3rio%20de%20gest%C3%A3o%202026.pdf?d=639319025804713736) | Reajuste de 4,25%, implantação do AQ em junho, férias e 13º (pp. 111–112) | Lida |
| [NSCGJ, Tomo I](https://www.tjsp.jus.br/Corregedoria/Comunicados/NSCGJTomoICompilada) | Diligências: arts. 994 a 1.053 | Lida |
| [Resolução 1.014/2026](https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4424&idVolume=4424&pagina=1) | Percentuais da GJ, GDAC, Pesquisador e Estenotipista | Lida na edição oficial (DEJESP 4424, de 27/04/2026) |
| Portarias 10.841, 10.823, 10.855 e 10.854/2026 | Alimentação, transporte, saúde e creche | Lida no DEJESP |
| Portaria 10.809/2026 e Comunicado SGP 39/2026 | Férias em três períodos e antecipação do 13º | Lida no DEJESP |
| [Portaria 10.703/2025](https://www.tjsp.jus.br/atc/dejesp/consultaSimples.do?cdCaderno=10&cdVolume=4352&nuDiario=4352&nuSeqpagina=2) | Abono de permanência: restrições por cargo | Lida (DEJESP 4352, de 07/01/2026) |
| Comunicado SGP 94/2024, item 4 ([cópia da Apatej](https://www.apatej.org.br/wp-content/uploads/2024/12/COMUNICADO-No-94-2024-SGP-1.pdf#page=1)) | AQ na base dos quinquênios e da sexta-parte | A conferir: cópia lida; original não localizado |
| Tutorial da SGP, desmembramento da folha ([cópia da AOJESP](https://aojesp.org.br/wp-content/uploads/2025/08/componentes-dos-vencimentos-desmembramento-da-folha.pdf)) | Códigos e exemplo de R$ 11.025,00 | A conferir: cópia lida; o original exige o portal do TJSP |
| Portarias 10.579/2025 e 10.702/2025 | Representação do apoio a gabinete e eproc | Lida. Não fixam o percentual; os 100% vêm do Relatório de Gestão 2025 |
| Comunicados CG de diligências ([outubro/2026](https://portal.tjsp.jus.br/Corregedoria/Comunicados/Comunicado?codigoComunicado=84100&pagina=3)) | Cota e antecipação do mês | Lida (Comunicado CG 960/2026) |

### 2.3 Tabelas nacionais e estaduais

| Fonte | Conteúdo | Situação |
| --- | --- | --- |
| [SPPREV, tabela de 2026](https://do-api-publication-pdf.doe.sp.gov.br/v1/editions/9cfedd78-9fb5-4df4-aad3-7fbc627bc6e2#page=43) | Faixas de R$ 1.621,00, R$ 4.174,58 e R$ 8.475,55 | Lida (Portaria SPPREV-PRES 25/2026) |
| [INSS, tabela de 2026](https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal/tabela-de-contribuicao-mensal) | Comissionado sem vínculo | Lida. Igual a `rgps_tables` |
| UFESP | R$ 38,42 em 2026 e R$ 40,07 em 2027 | Já cadastrada na PMESP, com atos na migration `20261225030000_pm_sp_ufesp_official_acts.sql` |
| [Instrução SP-PREVCOM/TJ 01/2017](https://prevcom.com.br/Arquivo/tj.pdf/34033#page=1) | Marco de 23/06/2014 | Lida |
| [SGGD, insalubridade](https://www.sggd.sp.gov.br/sgp/normas_e_legislacao/policial) | R$ 785,67, R$ 392,81 e R$ 196,38 | A conferir no TJSP. A página recusa acesso automatizado; o Anexo 03a da área da saúde traz R$ 392,81 |
| Subsídio de ministro do STF | R$ 46.366,19, já em `constitutional_ceiling` | Já usada no projeto |

As fontes conferidas na fase 1, com endereço e vigência, estão em [FONTES_NORMATIVAS.md](tjsp/FONTES_NORMATIVAS.md). As demais referências estão no fim da [cópia do estudo](tjsp/ESTUDO_TJSP_2026-12-26.md).

### 2.4 Endereços bloqueados na sessão do plano

A rede do ambiente recusava: `esaj.tjsp.jus.br`, `portal.tjsp.jus.br`, `api.tjsp.jus.br`, `aojesp.org.br`, `www.apatej.org.br`, `www.assetj.org.br`, `www.assojubs.org.br`, `prevcom.com.br`, `www.gov.br` e `do-api-publication-pdf.doe.sp.gov.br`. Os endereços foram liberados antes da fase 1.

---

## 3. Arquitetura

### 3.1 Como o código está hoje

- `AgencyCalculationEngine.calculateTotal` desvia para `calculateMilitaryPayroll` quando existe `agencyConfig.militaryPayroll`. Os demais órgãos seguem o caminho federal.
- O caminho federal supõe GAJ, FC/CJ, valor de referência do AQ, PSS e Funpresp em boa parte dos módulos.
- Três arquivos federais estão no limite de 450 linhas ou acima dele: `AgencyCalculationEngine.ts` (446), `Calculator.tsx` (449) e `modules/deductionsCalculations.ts` (467). `src/services/exportService.ts` tem 449.
- A folha militar tem tipos, textos e memória próprios (RETP, CBPM, DEJEM, posto) e alíquota única de previdência. A PMESP está em `beta`, com holerites salvos.

### 3.2 Comparação

| Critério | A. Estender o PJU | B. Generalizar a folha militar | C. Folha civil estadual própria |
| --- | --- | --- | --- |
| Risco de regressão | Alto. Mexe na conta de PJU, JMU, CJF e MPU | Alto. Mexe em PMESP publicada | Baixo. Um desvio novo no motor; PMESP só na fase 3, com testes de igualdade |
| Encaixe das regras | Ruim. GJ sobre outro padrão, duas naturezas de parcela, 9 bases separadas e IAMSPE não existem no federal | Médio. Quinquênio, sexta-parte e 13º servem; previdência, AQ, comissão e auxílios não | Bom. Tipos pensados para as rubricas do TJSP |
| Duplicação | Baixa no papel, com muitos desvios | Baixa, com nomes militares para servidor civil | Média na tela; baixa no motor, pela extração |
| Limite de 450 linhas | Estoura motor, deduções, formulário e página | Apertado em `modules/militaryPayroll.ts` (417) e tipos | Atende, com arquivos novos e pequenos |
| Holerites salvos | Risco em todos os órgãos federais | Exige converter os da PMESP | Campo novo e opcional; os antigos não mudam |
| Comparador | Entra pelo ramo federal, com exceções | Entra pelo ramo militar, com exceções | Ramo próprio em `careerComparison.ts` |
| Próximo órgão civil paulista | Não ajuda | Ajuda pouco | Reaproveita a folha, trocando a configuração |
| Esforço | Médio no início, alto na manutenção | Alto | Médio a alto, em PRs pequenos |

### 3.3 Recomendação: C

A hipótese C se confirma. As 12 etapas do PJU cabem nela, porque a navegação já aceita uma lista própria de etapas: `CalculatorNavigation` recebe `sections`, e `MilitaryCalculator.tsx` é um exemplo funcionando.

Regras de construção:

1. **Motor.** Uma linha em `calculateTotal`, ao lado da militar: se houver `agencyConfig.stateCivilPayroll` (novo), chama `calculateStateCivilPayroll` (novo). O arquivo tem 446 linhas: cabem só o desvio e o import. Nada mais entra ali.
2. **Página.** `Calculator.tsx` tem 449 linhas. O ramo atual da folha militar passa a renderizar `StatePayrollCalculator.tsx` (novo), que escolhe entre `MilitaryCalculator` e `StateCivilCalculator` (novo). O total de linhas da página não cresce.
3. **Exportação.** `exportService.ts` tem 449 linhas. A chamada a `militaryAuditRows` passa por `statePayrollAuditRows` (novo), em arquivo próprio, sem crescer o serviço.
4. **Sem slug no código.** Nenhum teste por `tjsp`. Tudo é decidido pela presença da configuração e por `org_capabilities`.
5. **Sem número no código.** Alíquota, percentual, valor, limite e data vêm da configuração, com vigência e fonte. Falta de regra gera erro claro, nunca zero.
6. **Fora da folha do TJSP.** RETP, CBPM, DEJEM, GAJ, FC, GAE/GAS, PSS e Funpresp não entram como regra.

### 3.4 Modelo de cálculo

A peça central é a **natureza** de cada parcela. O contracheque do TJSP separa permanente, incorporada e não incorporada, e cada adicional repete essa separação.

1. Montar as parcelas fixas: padrão, GJ, parcela fixa, RETEJ, diferença do cargo em comissão e gratificações. Cada uma leva a natureza e as bases em que entra.
2. Calcular o AQ por natureza.
3. Calcular os quinquênios por natureza, com o AQ na base.
4. Calcular a sexta-parte por natureza, com AQ e quinquênios na base.
5. Somar cada base em separado: AQ, quinquênio, sexta-parte, SPPREV, IAMSPE, IRRF, 13º, férias e teto.
6. Aplicar SPPREV ou INSS, SP-PREVCOM, IAMSPE e IRRF.
7. Somar créditos isentos e outros descontos.

Nada do passo 3 ou 4 volta para o AQ. Uma opção em uma base não altera as outras. Cada rubrica fecha em centavos uma vez, pelo modo configurado.

### 3.5 Onde fica cada dado

| Camada | Conteúdo |
| --- | --- |
| `global_config` (já existe) | IRRF e redutor, dependente, `rgps_tables`, `minimum_wage`, `constitutional_ceiling`. Sem mudança |
| `power_config`, poder novo `JUDICIARIO_SP` (novo) | `salary_bases`, `adjustment_schedule`, `career_catalog`, `payroll_rules`, `remuneration_model`, `constitutional_ceiling_subcap`, `abate_teto_rules`, `abate_teto_activation` e as chaves novas `state_civil_payroll_rules` e `state_civil_positions` |
| `org_config`, órgão `tjsp` (novo) | Só `org_capabilities`, se preciso. `configuration` começa vazia |

A ficha fica em `supabase/catalogs/estadual/tjsp.json` (novo), com `sphere` e `branch` iguais a `estadual`.

### 3.6 Regras paulistas comuns

O plano da PMESP deixou esta revisão para a entrada do TJSP. Recomendação: **código comum, dados em cada poder**.

- **Código:** tempo de serviço, unidade fiscal, arredondamento, regras por vigência, IRRF estadual, avos do 13º, composição do 13º e do terço, pensão alimentícia e corte do teto saem para arquivos neutros `state*` (novo). Os arquivos `military*` passam a chamá-los.
- **Dados:** UFESP e insalubridade ficam em `MILITAR_SP` e em `JUDICIARIO_SP`. Um teste (novo) compara os dois cadastros e falha se divergirem no mesmo mês.
- **Por que não em `global_config`:** a seção 3 de `PROJECT_RULES.md` reserva essa camada a regras universais. Hoje, seria um número por ano para dois órgãos. Mover a UFESP da PMESP mudaria uma configuração publicada, sem ganho para quem usa.
- **Quando rever:** na entrada do terceiro órgão paulista. Aí vale propor uma camada por estado ou uma chave global por UF.

Diferenças que impedem uma regra única: o quinquênio da PMESP incide sobre padrão e RETP, e o do TJSP também sobre o AQ; a insalubridade fica fora do quinquênio no TJSP; o 13º tem listas de parcelas diferentes.

---

## 4. Matriz de reaproveitamento

**Classes:** *Usar* = como está. *Adaptar* = copiar a ideia ou ampliar com cuidado. *Extrair* = mover a parte neutra para arquivo comum (fase 3). *Não usar* = regra não serve.

### 4.1 Tela, resultado e exportação

| Peça | Arquivo real | Classe | Uso no TJSP |
| --- | --- | --- | --- |
| Cabeçalho, navegação, título da etapa | `calculadora/CalculatorHeader.tsx`, `CalculatorNavigation.tsx`, `CalculatorStepHeader.tsx` | Usar | Mesma aparência |
| Barra do celular, resumo lateral, rodapé, resultado | `MobileResultsBar.tsx`, `LivePayslipSidebar.tsx`, `ActionFooter.tsx`, `CalculatorResultStep.tsx` | Usar | Mesma experiência |
| 12 etapas | `calculatorSections.ts` (`CALCULATOR_STEP`, `CALCULATOR_SECTIONS`) | Usar a ordem e os ícones | Descrições próprias em `stateCivilSections.ts` (novo) |
| Casca da folha estadual | `MilitaryCalculator.tsx`, `militarySections.ts` | Adaptar | Modelo de `StateCivilCalculator.tsx` (novo) |
| Formulário federal | `DynamicPayrollForm.tsx` (442 linhas) | Não usar | Preso a GAJ, FC, PSS e Funpresp |
| Cards e editor | `CalculatorCardHeading.tsx`, `RubricEditorDialog.tsx`, `RemovedCardToast.tsx`, `FieldCalculator.tsx`, `styles.ts` | Usar | Cards do TJSP |
| Campos de AQ | `DynamicPayrollAQSection.tsx` | Adaptar | Mesma escolha por título, sem valor de referência nem treinamento |
| Campos de comissão | `CommissionProfileFields.tsx` | Adaptar | Classe, nível, origem e opção |
| Linhas do holerite | `src/utils/calculatorResultRows.ts`, `militaryPayslip.ts` | Adaptar | `stateCivilPayslip.ts` (novo) |
| Holerite salvo | `src/utils/calculatorState.ts`, `militarySnapshot.ts`, `src/hooks/useCalculator.ts` | Adaptar | `stateCivilSnapshot.ts` (novo) e campo opcional `stateCivil` |
| PDF e Excel | `src/services/exportService.ts`, `src/utils/exportHeader.ts` | Usar, com linhas próprias | Cabeçalho com cargo, referência, grau e lotação |
| Troca de órgão | `src/utils/orgSwitchSanitizer.ts` (`sanitizeStateForOrgSwitch`) | Adaptar | Descarta o que não existe no TJSP e avisa |

### 4.2 Do lado federal, no motor e na configuração

| Peça | Arquivo real | Classe | Motivo |
| --- | --- | --- | --- |
| Aritmética decimal | `src/services/agency/engine/decimalPrecision.ts` | Usar | Já arredonda e trunca em centavos |
| IRRF de carreira | `payrollIncomeTax.ts` (`calculateCareerIncomeTax`) | Usar | Tabela, redutor e memória |
| INSS do comissionado sem vínculo | `modules/commissionCalculations.ts` (`calculateCommissionInss`) | Adaptar | A 4b usa a mesma `rgps_tables` com aritmética exata: em R$ 1.621,00 a função federal dá 121,57, e o caso de borda exige 121,58 |
| Perfis de comissão federais | `modules/commissionContext.ts`, `src/types/commissionProfile.ts` | Não usar no motor | CJ com opção de 65% não existe no TJSP |
| Substituição federal | `modules/substitutionCalculations.ts` | Adaptar | Aproveitar períodos, divisor e isolamento por card; não a tabela de FC/CJ |
| AQ percentual | `config/orgCapabilities.ts` (`aq.mode: 'percentage'`, `titleOptions`) | Adaptar | Serve à tela; no motor, a base e as naturezas são outras |
| Alimentação e transporte | `modules/benefitsCalculations.ts` | Adaptar | Por dia, sem cota de 6% |
| Faixas etárias | `modules/healthPlanTierHelpers.ts` | Não usar | Trata desconto por beneficiário. O auxílio-saúde é crédito por idade |
| Previdência federal | `modules/pensionCalculations.ts`, `deductionsCalculations.ts` | Não usar | PSS e Funpresp têm base, teto e regimes próprios |
| Teto constitucional | `config/constitutionalCeiling.ts` (`resolveEffectiveConstitutionalCeiling`) | Usar | Já aceita `power_scope: "judiciario"` e percentual do teto federal |
| Vigência mensal | `config/monthlyRule.ts` (`resolveMonth`) | Usar | Exige uma versão que cubra o mês inteiro |
| IR-EA/RRA | `modules/irEaCalculations.ts` (`calculateIrEa`) | Usar, depois da primeira versão | Falta definir a SPPREV dos atrasados |
| Rubricas manuais | `modules/militaryManualRubrics.ts` e regra em `regras/RUBRICAS_MANUAIS.md` | Adaptar | Incidências do TJSP em cada rubrica |

### 4.3 Da PMESP

| Peça | Arquivo real em `modules/` | Classe | Observação |
| --- | --- | --- | --- |
| Tempo reconhecido | `militaryServiceTime.ts` (`resolveRecognizedServiceTime`, `parseUtcDate`) | Extrair | Já é neutra. `calculateMilitaryServiceTime` fica: trata insalubridade militar |
| UFESP | `militaryFiscalUnits.ts` (`resolveFiscalUnit`) | Extrair | Já é neutra. `resolveUbvForCompetence` fica na PMESP |
| IRRF legal ou simplificado | `militaryIncomeTax.ts` (`calculateMilitaryMonthlyIncomeTax`, `calculateMilitarySeparateIncomeTax`) | Extrair | Só o nome e um comentário são militares |
| Arredondamento | `militaryRounding.ts` (`closeRubricCents`) | Extrair | Generalizar o código da rubrica |
| Regra por vigência | `militaryRules.ts` (`requireRule`, `requireLimit`, `formatPercent`) | Extrair | `resolveResultsBonusRule` fica |
| Composição e avos do 13º | `militaryExtraComposition.ts`, `militaryThirteenthTwelfths.ts` | Extrair | Neutras, com tipos militares |
| 13º e terço | `militaryThirteenth.ts`, `militaryThirteenthVariables.ts`, `militaryVacation.ts` | Adaptar | O contexto e as parcelas são militares; o desenho serve |
| Pensão alimentícia | `militaryAlimony.ts` (`solveAlimony`, `alimonyShare`) | Extrair a conta | Textos e deduções ficam em cada folha |
| Corte do teto | `militaryCeiling.ts` (`calculateMilitaryCeiling`) | Extrair | O texto “CBPM” vira rótulo recebido |
| Abono de permanência | `militaryPermanence.ts` | Adaptar | Os avisos falam do militar. No TJSP a regra é outra |
| Licença-prêmio em dinheiro | `militaryLeaveCash.ts` | Adaptar | O Decreto 52.031/2007 e a parcela de 30 dias são da PM |
| Insalubridade | `militaryFixedRemuneration.ts` (`hazard_pay`) | Adaptar | Mesmos valores, outras incidências |
| Substituição | `militarySubstitution.ts` | Adaptar | Diferença por dia entre composições |
| Margem consignável | `militaryConsignableMargin.ts` | Não usar agora | Percentual do TJSP não confirmado (T-06) |
| Pendências | `militaryPendencies.ts` | Adaptar | “Líquido não definitivo” com o motivo |
| Dicionário e matriz | `src/docs/pm-sp/DICIONARIO_RUBRICAS.json`, `scripts/generate-pm-sp-matrix.mjs` | Adaptar | Script próprio: as colunas RETP e CBPM não servem |
| Subteto | chave `constitutional_ceiling_subcap` | Usar | `percentage_of_federal: 0.9025` |
| RETP, CBPM, DEJEM, inatividade militar | `militaryPayroll.ts`, `militaryExtraDuty.ts`, `militaryInactive.ts` | Não usar | Regras militares |

---

## 5. Matriz de rubricas

**S** = entra. **N** = não entra. **Op** = depende de opção ou dado do servidor. **P** = pendente, com o padrão entre parênteses. `(S)*` e `(N)*` = padrão adotado, com aviso na tela.

O 13º mostra se a parcela compõe a base. **1/12** = entra pela média do ano. Férias mostra a base do terço.

### 5.1 Créditos tributáveis

| Rubrica | Base e conta | Código | SPPREV | IAMSPE | IRRF | 13º | Férias | Teto | Situação |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Padrão | Referência e grau | a conferir | S | S | S | S | S | S | Lei lida; graus pelo Anexo 03a |
| GJ do cargo efetivo | % do 1-A, truncado | 004.800 | S | S | S | S | S | S | Percentual a conferir na Resolução 1.014/2026 |
| Parcela fixa da tabela geral | % do 1-A, truncado | a conferir | P (S)* | S | S | P (S)* | P (S)* | S | T-08 |
| Diferença de gabinete | Total de gabinete menos o total geral | a conferir | P (Op)* | S | S | P (S)* | P (S)* | S | T-08 |
| RETEJ | 31,74% do padrão, arredondado | a conferir | S | S | S | S | S | S | Lei lida. Já está no total publicado |
| Diferença do cargo em comissão | Total da classe menos o total do cargo efetivo | 004.900 (parte da GJ) | Op | S | S | P (S)* | P (S)* | S | T-11 |
| GDAC | 121,0% do 1-A | a conferir | P (S)* | S | S | P (S)* | P (S)* | S | T-14 |
| Pesquisador | 123,4% do 1-A | a conferir | P (S)* | S | S | P (S)* | P (S)* | S | T-14 |
| Estenotipista | 259,1% do 1-A | a conferir | P (S)* | S | S | P (S)* | P (S)* | S | T-14 |
| Representação (gabinete e eproc) | 100% do 1-A | a conferir | N, com Op | S | S | 1/12 | P (S)* | S | T-14 |
| AQ sobre parcelas permanentes | % do título | 009.825 | P (S)* | S | S | P (S)* | P (S)* | S | T-01, T-02, T-03, T-13 |
| AQ sobre incorporadas | % do título | 009.827 | P (S)* | S | S | P (S)* | P (S)* | S | Idem |
| AQ sobre não incorporadas | % do título | 009.826 e 009.828 | Op | S | S | P (S)* | P (S)* | S | Idem |
| Quinquênios | 5% por período, com o AQ na base | 009.823 e 009.824 | Segue a natureza da base | S | S | S | S | S | T-10 |
| Sexta-parte | 1/6 da base com AQ e quinquênios | 010.812 e 010.813 | Segue a natureza da base | S | S | S | S | S | T-10 |
| Insalubridade | Valor fixo por grau | a conferir | P (N)* | S | S | 1/12 | P (S)* | S | T-12 |
| Substituição | Diferença por dia | a conferir | N, com Op | S | S | 1/12 | Op: só com mais de um ano | S | Regulamento lido |
| Abono de permanência | Até o valor da SPPREV do mês | a conferir | N | S | S | P (N)* | P (N)* | P (fora da prévia)* | T-17 |
| 13º salário | LC 644/1989 | a conferir | S | S | S, em separado | — | N | Em separado | T-13 |
| Terço de férias | 1/3 da remuneração | a conferir | P (N)* | S | S, em separado | N | — | Em separado | T-13 |

### 5.2 Créditos isentos ou à parte

| Rubrica | Base e conta | SPPREV | IAMSPE | IRRF | 13º e férias | Teto | Situação |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Auxílio-alimentação | R$ 95,00 por dia trabalhado | N | N | N | N | N | Regulamento lido; valor a conferir |
| Auxílio-transporte | R$ 18,80 por dia presencial | N | N | N | N | N | Regulamento lido; valor a conferir |
| Auxílio-saúde | 10 faixas de idade | N | P (N)* | N | N | N | T-09 |
| Creche-escola e filho com deficiência | R$ 855,00 e R$ 1.282,50 | N | P (N)* | N | N | N | T-09 |
| Licença-prêmio e férias em dinheiro | Dias × remuneração ÷ 30 | N | P (N)* | N, com ressalva | N | P (fora da prévia)* | T-18 |
| Diligências do Oficial | Ressarcimento por cota ou valor informado | N | N | P (N)* | N | N | T-19. Fora do líquido da folha |

### 5.3 Descontos

| Rubrica | Conta | Deduz do IRRF | Situação |
| --- | --- | --- | --- |
| SPPREV | 11%, 12%, 14% e 16%, por faixa, arredondada só no total | S | Lei lida; faixas de 2026 a conferir |
| INSS | Comissionado sem cargo efetivo | S | Tabela já em `global_config` |
| SP-PREVCOM | Até 7,5% do que passa do teto do RGPS | S, até a alíquota do patrocinador | Lei lida; dedução pela Lei 9.532, art. 11, § 6º |
| IAMSPE | Titular 2% ou 3%; beneficiário 0,5% ou 1%; agregado 2% ou 3% | N | Lei lida. Com opção “não desconta” |
| IRRF | Tabela, dedução legal ou simplificada, redutor | — | Já em `global_config` |
| Pensão alimentícia | Percentual ou valor fixo | S, com título confirmado | Regra 4.3 de `PROJECT_RULES.md` |
| Abate-teto | Excesso sobre R$ 41.845,49 | Reduz as bases | T-07. Só prévia, desligado |

Regras de leitura:

- `Op: só com mais de um ano` vem do art. 51 do Regulamento Interno.
- “Fora da prévia” quer dizer: não soma no teto, e a prévia avisa.
- `P` nunca vira zero nem isenção em silêncio. Com padrão adotado, o resultado mostra aviso.
- O dicionário da fase 1 é a versão completa desta matriz. Se os dois divergirem, vale o dicionário.

---

## 6. Dados de configuração

### 6.1 Chaves

| Chave | Camada | Conteúdo |
| --- | --- | --- |
| `salary_bases` | poder | Padrões por **referência** e grau, como no Anexo da lei. Não são totais |
| `adjustment_schedule` | poder | Um período. Os padrões não mudam desde 2013; o reajuste vem pela GJ |
| `career_catalog` | poder | Rótulos das referências |
| `state_civil_positions` (novo) | poder | Cargos efetivos e em comissão: referência, jornada, escolaridade exigida, lotações, GJ, parcela fixa e total oficial |
| `state_civil_payroll_rules` (novo) | poder | Regras de cálculo, bases, faixas e textos |
| `constitutional_ceiling_subcap` | poder | `estadual`, `judiciario`, 90,25% |
| `abate_teto_rules`, `abate_teto_activation` | poder | Fase 9; ativação `enabled: false` |

Os tipos ficam em `src/types/stateCivilPayroll.ts` (novo). A validação administrativa entra em arquivo próprio (novo), chamado por `src/services/admin/remunerationConfigValidation.ts`.

### 6.2 Formato

Todo bloco com valor usa `versions`, com `valid_from`, `valid_to` e `source`, como em `MilitaryRuleVersion`. O reajuste cria uma versão. Nunca altera a anterior.

```json
{
  "state_civil_positions": {
    "versions": [{
      "valid_from": "2026-03-01",
      "valid_to": null,
      "source": "https://www.tjsp.jus.br/Download/Portal/CanaisComunicacao/Transparencia/ResCNJ102_Default/Anexo03a/rescnj215anexo03a202604.pdf",
      "positions": [
        {
          "id": "escrevente_tecnico_judiciario",
          "label": "Escrevente Técnico Judiciário",
          "kind": "efetivo",
          "reference": "5-CE",
          "weekly_hours": 40,
          "required_education": "medio",
          "workplaces": {
            "geral": { "gj_percent": 495.1, "fixed_percent": 0, "official_total_a": 6782.54 },
            "gabinete": { "gj_percent": 632.3, "fixed_percent": 43.4, "official_total_a": 8538.63 }
          }
        }
      ]
    }]
  },
  "state_civil_payroll_rules": {
    "qualification": {
      "rubrics": { "permanente": "009.825", "nao_incorporada": "009.826" },
      "grade_reference": { "default": "initial", "pending_id": "T-01" },
      "includes_retej": { "default": true, "pending_id": "T-02" },
      "versions": [{
        "valid_from": "2026-06-01",
        "valid_to": null,
        "rates": { "graduacao": 7.5, "especializacao": 10, "mestrado": 15, "doutorado": 20 },
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2026/lei.complementar-1441-05.05.2026.html"
      }]
    },
    "cents_rounding": {
      "default": "half_up",
      "truncate": ["gj", "parcela_fixa", "gdac", "pesquisador", "estenotipista"],
      "pending_id": "T-04"
    }
  }
}
```

### 6.3 Regras do formato

1. **Lista, não objeto, quando a ordem importa.** O banco não preserva a ordem das chaves. Cargos e lotações precisam de ordem explícita.
2. **O total oficial é conferência.** `official_total_a` (novo) não entra na conta. Um teste recompõe as tabelas e exige igualdade em todos os graus.
3. **Mês inteiro.** `resolveMonth` recusa versão que começa no meio do mês. O AQ novo vale desde 06/05/2026, mas a configuração começa em 06/2026, quando a folha o implantou. Maio fica fora da primeira versão.
4. **Rótulo neutro.** A parcela fixa aparece como “Outras parcelas da tabela”. O nome jurídico só entra quando o ato for confirmado.
5. **Pendência na configuração.** `pending_id` liga a regra ao aviso. Resolver a pendência é mudar a configuração, sem mexer na conta.
6. **Faixas da SPPREV em reais.** A faixa em UFESP é conferida em teste: 108,6563 × UFESP.

### 6.4 Arredondamento: o que as tabelas oficiais já provam

- **GJ e parcela fixa são truncadas.** Truncando, 24 das 24 tabelas de comissão fecham. Arredondando, só 13.
- **A RETEJ é arredondada.** No Oficial de Justiça, o arredondamento comum fecha os 18 graus. O truncamento fecha 7.
- **AQ, quinquênio, sexta-parte e descontos não têm prova.** Padrão: arredondamento comum, com aviso (T-04).

---

## 7. Tela

Componente `StateCivilCalculator.tsx` (novo), com as 12 etapas do PJU, na mesma ordem e com os mesmos ícones.

| Etapa | Aparece | Muda em relação ao PJU | Some |
| --- | --- | --- | --- |
| 1. Competência | Mês e ano, de 07/2026 em diante | Mês sem tabela completa não é oferecido. Avisa o motivo | Enquadramento por lei federal |
| 2. Dados básicos | Situação (efetivo, efetivo em comissão, só comissão), cargo com busca, lotação e grau. Em comissão: classe, nível e opção pelo cargo efetivo | Mostra padrão, GJ, parcela fixa e RETEJ, com o total oficial | Classe e padrão federais, FC/CJ, GAJ |
| 3. Adicional de Qualificação | Título e percentual. Em “Personalizar”: grau de referência e RETEJ | Só um título. Esconde o que não supera a escolaridade do cargo | AQ de treinamento e valor de referência |
| 4. Vantagens pessoais | Quinquênios por data de ingresso ou por quantidade, sexta-parte e décimos incorporados informados | Cálculo por natureza da parcela | VPNI e ATS federais |
| 5. Benefícios | Dias trabalhados e presenciais, idade para a saúde, creche-escola, filho com deficiência | Dois campos de dias. Presencial não passa do trabalhado | Desconto de 6%, plano de saúde como desconto |
| 6. Gratificações e licenças | RETEJ (só leitura), GDAC, Pesquisador, Estenotipista, representação, insalubridade, licença-prêmio em dinheiro | Cada card só aparece para cargo compatível | GAE, GAS, GAACTA, penosidade |
| 7. Previdência e abono | SPPREV com ou sem teto, opção pela base ampliada, SP-PREVCOM, IAMSPE (idade, beneficiários, agregados, “não desconta”), abono de permanência | INSS para quem só tem cargo em comissão | PSS, Funpresp e plano da PMESP |
| 8. Imposto de Renda | Dependentes, isenção informada, dedução legal ou simplificada | Memória com redutor | — |
| 9. Créditos eventuais | 13º, terço de férias, substituição, diligências do Oficial e rubricas avulsas | Diligências em quadro separado do salário | Horas extras e diárias calculadas |
| 10. Descontos | Pensão alimentícia, consignações informadas, faltas informadas e rubricas avulsas | — | Desconto de plano de saúde do órgão |
| 11. Observações | Texto livre | — | — |
| 12. Resultado | Créditos, descontos, bases, códigos de folha, pendências e avisos | “Líquido não definitivo” com a lista de motivos | — |

### Comportamento

- **Marco de 23/06/2014.** Pergunta em linguagem simples: “Sua previdência é limitada ao teto do INSS?”. O texto de ajuda explica o marco e a migração. O sistema não decide sozinho.
- **Diligências.** Total próprio: “Ressarcimento de diligências”. Não entra no líquido da folha nem nas bases.
- **Troca de cargo.** Remove só o que ficou incompatível e avisa.
- **Computador.** Navegação lateral e resumo ao vivo, como no PJU.
- **Celular.** Uma coluna, líquido fixo no rodapé, cards que abrem e fecham, sem rolagem lateral. Tabela de cargo e grau vira duas listas. Conferir em 360 px e 390 px.
- **Acessibilidade.** Rótulo em todo campo, foco preservado e aviso que não dependa só da cor.

---

## 8. Escopo

### 8.1 Primeira versão

- Servidor **ativo**: efetivo, efetivo em comissão e só comissionado.
- Competências de **07/2026** em diante, enquanto houver tabela oficial completa.
- Todas as rubricas da seção 5, com os avisos das pendências.
- Abate-teto em prévia, sem reduzir o líquido.
- Diligências com valor informado ou por cotas.

**Por que 07/2026:** é o primeiro mês com todos os valores atuais. AQ e alimentação entraram em junho; saúde e creche, em julho. Maio tem AQ partido no dia 6.

**2027:** a UFESP e o salário mínimo já são conhecidos. Faltam conferir as faixas da SPPREV, o INSS, o IRRF e o teto. Janeiro só abre com essas tabelas oficiais (T-15).

### 8.2 Para depois

| Item | Motivo |
| --- | --- |
| Meses anteriores a 07/2026 | Valores diferentes de auxílios e AQ partido em maio. Exige atos anteriores lidos |
| Aposentados e pensionistas | Outra base de SPPREV, isenção aos 65 anos, saúde do pensionista em 2027. Pede holerite próprio |
| IR-EA/RRA e diferenças retroativas | Falta a regra da SPPREV e do IAMSPE por competência |
| Diárias calculadas | Valor próprio não confirmado (T-06). Fica o valor informado |
| Margem consignável | Percentual do TJSP não confirmado (T-06) |
| Horas extras e banco de horas | O crédito em geral é em horas. Fica a rubrica avulsa |
| Trabalho noturno | Lei lida, mas a base do TJSP tem exclusões a conferir. Fica a rubrica avulsa |
| FAM e pecúnias por programa | Limites mudam a cada programa. Fica o valor informado |
| Produtividade e GDAP do Poupatempo | Valor vigente não confirmado |
| Desconto automático de faltas | Exige perda proporcional de auxílios. Fica o valor informado |
| Magistrados | Fora do pedido |

---

## 9. Fases

### 9.1 Modelo e esforço

| Fase | Entrega | Modelo | Esforço |
| --- | --- | --- | --- |
| 0 | Este plano | `opus` | `high` |
| 1 | Fontes: normas, tabelas do Anexo 03a com os graus A a R, dicionário de rubricas | `sonnet` | `high` |
| 2 | Catálogo, configuração e migrations, com o órgão em `coming_soon` | `sonnet` | `high` |
| 3 | Extração dos módulos paulistas comuns, com a PMESP idêntica | `opus` | `high` |
| 4 | Folha básica: padrão, GJ, parcela fixa, RETEJ, SPPREV, IAMSPE e IRRF | `opus` | `high` |
| 5 | Tela, holerite salvo, PDF e Excel | `sonnet` | `medium` |
| 6 | AQ, quinquênios, sexta-parte, comissão e substituição | `opus` | `high` |
| 7 | 13º, férias, abono de permanência e licença-prêmio em dinheiro | `opus` | `high` |
| 8 | Auxílios e diligências do Oficial de Justiça | `sonnet` | `medium` |
| 9 | Abate-teto, com a ativação desligada | `opus` | `high` |
| 10 | Busca, comparador, guias e textos de ajuda | `sonnet` | `medium` |
| 11 | Revisão independente dos cálculos, em sessões novas e com recálculo fora do motor | por subfase (9.12) | por subfase (9.12) |

Regras para todas:

- Cada fase roda em sessão própria. Envie os dois comandos, um por vez, e depois cole o texto.
- O modelo e o esforço já foram escolhidos aqui. A sessão não para para recomendar troca.
- Se um teste de cálculo falhar duas vezes pela mesma causa, suba o esforço uma vez, para `xhigh`, e registre no PR.
- Um PR por entrega (1a, 1b…). As partes mantêm o modelo e o esforço da fase. Uma entrega só começa com a anterior na `main`.
- Todo PR roda, no mínimo: `npm run typecheck`, `npm run validate:calculator-modules`, `npm run audit` e os testes listados. Quem muda motor ou configuração compartilhada roda `npm run test:all`.
- Todo módulo novo entra no registro `src/docs/modulos` e na página de regra, no mesmo PR.
- **Migration em produção só com autorização expressa sua.** O PR entrega o arquivo e o teste em banco limpo (`npm run test:clean-install`).
- Toda entrega de cálculo traz os campos da tela que a alimentam, a partir da fase 6. A fase 5 entrega a casca e os campos da folha básica.
- Ao terminar, atualizar o quadro “Andamento” no fim da seção 9.

### 9.2 Fase 1: fontes

```text
/model sonnet
```

```text
/effort high
```

```text
Leia AGENTS.md, PROJECT_RULES.md e src/docs/PLANO_TJSP_2026-12-26.md (seções 2, 5, 6 e 12). Execute a fase 1, entrega 1a; depois que o PR 1a entrar na main, a 1b. Só documentação e scripts de conferência: não altere o motor, a tela nem o banco. Não faça merge.
```

- **Objetivo:** ter toda regra e todo valor com fonte oficial e situação.
- **PR 1a, fontes e tabelas:**
  - `src/docs/tjsp/FONTES_NORMATIVAS.md` (novo), no modelo da PMESP;
  - `src/docs/tjsp/TABELAS_OFICIAIS.json` (novo), com as 39 tabelas e 18 graus do Anexo 03a e as 25 classes do 03b;
  - padrão, GJ, parcela fixa e RETEJ separados, com o total oficial ao lado;
  - `scripts/check-tjsp-tables.mjs` (novo), que recompõe cada total em centavos. Fica no projeto e roda na fase 2.
- **PR 1b, rubricas e pendências:**
  - `src/docs/tjsp/DICIONARIO_RUBRICAS.json` (novo), no formato da PMESP, com colunas AQ, ATS, sexta-parte, SPPREV, IAMSPE, IRRF, 13º, férias e teto;
  - `src/docs/tjsp/MATRIZ_INCIDENCIAS.md` (novo), gerada por `scripts/generate-tjsp-matrix.mjs` (novo), com os comandos `tjsp:matrix` e `tjsp:matrix:check` (novo);
  - `PENDENCIAS_HOMOLOGACAO.md`, `CENARIOS_REFERENCIA.json` e `PEDIDO_INFORMACAO_TJSP.md` (novo) na mesma pasta.
- **Atenção:** as linhas de Assistente Social e Psicólogo aparecem como “8J-CE-Jornada 6 horas”. O leitor automático de tabelas falha nelas.
- **Testes:** 702 totais do Anexo 03a (39 × 18) e 50 do 03b recompostos sem diferença; matriz em dia com o dicionário.
- **Aceite:** nenhuma linha sem fonte e situação. Nenhum valor só do estudo marcado como lido.
- **Risco:** transcrever errado. Mitigação: extração por script e conferência pelo total.
- **Depende de:** aprovação do plano e liberação dos endereços da seção 2.4, ou dos PDFs anexados por você.

### 9.3 Fase 2: catálogo, configuração e migrations

```text
/model sonnet
```

```text
/effort high
```

```text
Leia AGENTS.md, PROJECT_RULES.md, src/docs/PLANO_TJSP_2026-12-26.md (seções 3, 6, 9.3, 11 e 12) e src/docs/tjsp. Execute a fase 2, entrega 2a; depois do merge, a 2b. O órgão fica em coming_soon. Entregue as migrations, mas não aplique nada em produção sem minha autorização. Não faça merge.
```

- **Objetivo:** cadastrar poder, órgão, tabelas e regras, sem efeito para quem usa.
- **PR 2a, cadastro:**
  - `supabase/catalogs/estadual/tjsp.json` (novo), `status: "coming_soon"`, `display_order` 1010;
  - migration (nova) do poder `JUDICIARIO_SP` e do órgão, no modelo de `20261224140000_register_pm_sp_power_and_org.sql`;
  - migration (nova) das fichas em `normative_acts`, com vínculos *A conferir*.
- **PR 2b, regras:**
  - `src/types/stateCivilPayroll.ts` (novo);
  - `config/types.ts` e `config/mapEffectiveConfig.ts`: duas chaves novas, sem mudar as demais;
  - `src/types/config.ts`: campo opcional `stateCivilPayroll` (novo);
  - migration (nova) de `state_civil_positions` e `state_civil_payroll_rules`;
  - validação administrativa em arquivo novo;
  - `tests/fixtures/stateCivilConfig.ts` (novo), que monta a configuração a partir das migrations, como `tests/fixtures/militaryConfig.ts`.
- **Testes:** `npm run catalog:validate`, `test:org-catalog`, `test:catalog-pipeline`, `test:config`, `test:normative-catalog`, `test:clean-install` e `test:tjsp` (novo). Reaplicar a migration não muda nada. Conferir as faixas da SPPREV pela UFESP e a UFESP igual à da PMESP.
- **Aceite:** a configuração do banco limpo recompõe todos os totais oficiais. `ConfigService.getEffectiveConfig` com `tjsp` lança `OrgComingSoonError`. Os outros órgãos têm configuração efetiva idêntica.
- **Risco:** colisão com o exemplo `tjsp` já usado em `tests/orgCatalogAndCapabilities.test.ts` e `scripts/test-catalog-pipeline.mjs`. Trocar o slug do exemplo fictício, se preciso.
- **Depende de:** fase 1.

### 9.4 Fase 3: módulos paulistas comuns

```text
/model opus
```

```text
/effort high
```

```text
Leia AGENTS.md, PROJECT_RULES.md, src/docs/regras/REMUNERACAO_MILITAR.md e src/docs/PLANO_TJSP_2026-12-26.md (seções 3.6, 4.3 e 9.4). Execute a fase 3, entrega 3a; depois do merge, a 3b. É só extração: nenhum resultado, texto ou holerite da PMESP pode mudar. Grave a referência antes de mover qualquer linha. Não faça merge.
```

- **Objetivo:** tirar o que é neutro de dentro da folha militar, sem mudar um centavo.
- **Antes de tudo:** gravar em `tests/fixtures` (novo) o resultado completo da PMESP em uma grade de postos, quinquênios, insalubridade, 13º, férias e pensão. A comparação é do objeto inteiro, não só do líquido.
- **PR 3a, base:** em `modules/`, arquivos novos `stateServiceTime.ts`, `stateFiscalUnits.ts`, `stateRounding.ts`, `stateRuleVersions.ts` e `stateIncomeTax.ts`.
- **PR 3b, eventos:** arquivos novos `stateThirteenthTwelfths.ts`, `stateExtraComposition.ts`, `stateAlimony.ts` e `stateCeiling.ts`.
- **Como:** mover a função, trocar o tipo militar por um tipo mínimo e deixar no arquivo `military*` um repasse com o nome antigo. Não renomear chave de configuração, código de evento nem campo de holerite salvo.
- **Testes:** `npm run test:pm-sp`, `test:military`, `pm-sp:matrix:check`, `test:compare`, `test:payslip`, `test:exports` e `test:all`. Nenhum teste existente é alterado.
- **Aceite:** diferença zero contra a referência gravada. Nenhuma migration. Nenhum texto novo na PMESP.
- **Risco:** mudar arredondamento ou ordem de avisos. Mitigação: comparação do objeto inteiro.
- **Depende de:** aprovação do plano. Pode correr em paralelo com as fases 1 e 2. Precisa estar na `main` antes da 4.

### 9.5 Fase 4: folha básica

```text
/model opus
```

```text
/effort high
```

```text
Leia AGENTS.md, PROJECT_RULES.md, src/docs/PLANO_TJSP_2026-12-26.md (seções 3 a 6, 9.5, 10 e 12) e src/docs/tjsp. Execute a fase 4, entrega 4a; depois do merge, a 4b. Todo número vem da configuração. Regra pendente usa o padrão da seção 12.1 e gera aviso. O órgão continua em coming_soon. Não faça merge.
```

- **Objetivo:** calcular o mês de um servidor efetivo sem adicionais.
- **PR 4a, composição:**
  - em `modules/`, novos: `stateCivilPayroll.ts` (orquestra), `stateCivilFixedRemuneration.ts` e `stateCivilPendencies.ts`;
  - desvio em `AgencyCalculationEngine.ts`, com no máximo duas linhas;
  - campo opcional `stateCivil` (novo) em `engine/types.ts` e memória `stateCivilPayrollMemory` (novo);
  - página `src/docs/regras/REMUNERACAO_CIVIL_ESTADUAL.md` (novo), linha no índice de `PROJECT_RULES.md` e `src/docs/modulos/remuneracao_civil_estadual.json` (novo).
- **PR 4b, descontos:** novos `stateCivilPension.ts` (SPPREV, SP-PREVCOM e escolha do INSS), `stateCivilHealthContribution.ts` (IAMSPE) e IRRF pelo módulo comum da fase 3.
- **Testes:** `tests/tjspFolhaBasica.test.ts` (novo). Casos da seção 10.1 sem auxílios, faixas da SPPREV, com e sem teto, IAMSPE por idade e “não desconta”, SP-PREVCOM e redutor do IRRF.
- **Aceite:** todos os totais do Anexo 03a pelo motor. Líquidos da coluna “sem auxílios” em centavos exatos. Mês sem regra gera erro.
- **Risco:** misturar as bases. Mitigação: teste que muda uma opção e confere que as outras bases não mudam.
- **Depende de:** fases 2 e 3.

### 9.6 Fase 5: tela, holerite salvo, PDF e Excel

```text
/model sonnet
```

```text
/effort medium
```

```text
Leia AGENTS.md, PROJECT_RULES.md, src/docs/modulos/README.md e src/docs/PLANO_TJSP_2026-12-26.md (seções 3.3, 4.1, 7 e 9.6). Execute a fase 5, entrega 5a; depois do merge, a 5b. A tela só coleta dados e mostra o que o motor devolve. O órgão continua em coming_soon: valide com a configuração de teste, não com o banco. Não faça merge.
```

- **Objetivo:** usar a folha básica do início ao fim.
- **PR 5a, tela:**
  - novos em `calculadora/`: `StatePayrollCalculator.tsx`, `StateCivilCalculator.tsx`, `stateCivilSections.ts`, `StateCivilStepFields.tsx`, `StateCivilBasicSection.tsx` e `StateCivilPensionSection.tsx`;
  - novo adaptador `src/services/agency/adapters/stateCivilStateToParams.ts`, chamado por `stateToParams.ts`;
  - campo opcional `stateCivil` (novo) em `src/types/calculatorState.ts`;
  - `Calculator.tsx`, `useCalculatorResults.ts` e `mapCalculationResult.ts` com o ramo novo.
- **PR 5b, saída:** novos `src/utils/stateCivilPayslip.ts`, `stateCivilSnapshot.ts` e `statePayrollAuditRows.ts`; ajustes em `calculatorResultRows.ts`, `calculatorState.ts`, `exportHeader.ts`, `exportService.ts`, `useCalculator.ts`, `useCalculatorRestore.ts` e `orgSwitchSanitizer.ts`.
- **Testes:** `tests/stateCivilCalculator.test.tsx` (novo), `test:payslip`, `test:exports`, `test:loading`, `test:military` e `audit:design`. Imagens da tela em 1280, 390 e 360 px no PR.
- **Aceite:** 12 etapas navegáveis por teclado; holerite salvo reabre com as mesmas linhas mesmo se a configuração mudar; PDF e Excel fecham com a tela; nenhum arquivo passa de 450 linhas.
- **Risco:** `coming_soon` impede abrir pelo endereço normal. Usar a configuração de teste. Não criar atalho no código.
- **Depende de:** fase 4.

### 9.7 Fase 6: adicionais, comissão e substituição

```text
/model opus
```

```text
/effort high
```

```text
Leia AGENTS.md, PROJECT_RULES.md, src/docs/regras/ADICIONAL_QUALIFICACAO.md, VANTAGENS_PESSOAIS.md, SUBSTITUICAO_DE_FUNCAO.md e INSALUBRIDADE.md, e src/docs/PLANO_TJSP_2026-12-26.md (seções 3.4, 5, 9.7, 10 e 12). Execute a fase 6, uma entrega por PR, na ordem 6a, 6b, 6c. Não trate pendência como regra confirmada. Não faça merge.
```

- **Objetivo:** cobrir quem tem AQ, tempo de serviço, gratificação ou cargo em comissão.
- **PR 6a, adicionais:** novos `stateCivilQualification.ts`, `stateCivilServiceTime.ts` e `stateCivilGratifications.ts` (GDAC, Pesquisador, Estenotipista, representação e insalubridade), com cards nas etapas 3, 4 e 6.
- **PR 6b, comissão:** novo `stateCivilCommission.ts`: 25 classes, dois níveis, opção pelo cargo efetivo, base da SPPREV padrão ou ampliada, e INSS por `calculateCommissionInss`.
- **PR 6c, substituição:** novo `stateCivilSubstitution.ts`: diferença por dia, divisor na configuração, vários períodos e meses.
- **Testes:** `tests/tjspAdicionais.test.ts`, `tjspComissao.test.ts` e `tjspSubstituicao.test.ts` (novo). Tutorial da SGP inteiro, Oficial 7R, AQ de grau A e de grau R, com e sem RETEJ, 0, 1, 4 e 7 quinquênios, aniversário de 5 e 20 anos.
- **Aceite:** tutorial fecha por natureza: R$ 8.820,00 e R$ 2.205,00. Comissionado com origem 5A tem SPPREV de R$ 849,85. Trocar o padrão de uma pendência só exige mudar a configuração.
- **Risco:** o art. 37-A, § 4º, diz que nenhuma vantagem incide sobre o AQ (T-10). O aviso precisa estar visível.
- **Depende de:** fase 5.

### 9.8 Fase 7: 13º, férias, abono e licença-prêmio

```text
/model opus
```

```text
/effort high
```

```text
Leia AGENTS.md, PROJECT_RULES.md, src/docs/regras/DECIMO_TERCEIRO.md, FERIAS.md e PREVIDENCIA.md, e src/docs/PLANO_TJSP_2026-12-26.md (seções 5, 9.8, 10 e 12). Execute a fase 7, uma entrega por PR, na ordem 7a, 7b, 7c. O 13º e o terço são eventos separados da folha do mês, com base e imposto próprios. Não faça merge.
```

- **Objetivo:** calcular os eventos do ano e a pensão alimentícia.
- **PR 7a, 13º:** novo `stateCivilThirteenth.ts`: avos, permanentes, médias, maior valor entre média e dezembro, antecipação de 50% e acerto.
- **PR 7b, férias e abono:** novos `stateCivilVacation.ts` e `stateCivilPermanence.ts`: três períodos, terço inteiro ou proporcional, abono com a restrição por cargo.
- **PR 7c, licença-prêmio e pensão:** novo `stateCivilLeaveCash.ts` e pensão alimentícia pelo módulo comum, no mês, no 13º e nas férias.
- **Testes:** `tests/tjspEventos.test.ts` (novo): ano completo, ingresso no meio do ano, afastamento, 14 e 15 dias no mês, antecipação já recebida, férias partidas, abono de 100% e menor, pensão com e sem título.
- **Aceite:** cada evento tem linhas, bases e IRRF próprios. A antecipação não é descontada duas vezes. A folha do mês não muda quando o evento é incluído, salvo a pensão.
- **Risco:** repetir os erros da PMESP: 13º supondo ano inteiro e base decidida só pela lei. Todas as opções ficam visíveis em “Personalizar”.
- **Depende de:** fase 6.

### 9.9 Fase 8: auxílios e diligências

```text
/model sonnet
```

```text
/effort medium
```

```text
Leia AGENTS.md, PROJECT_RULES.md, src/docs/regras/AUXILIO_TRANSPORTE.md e INDENIZACAO_DE_TRANSPORTE.md, e src/docs/PLANO_TJSP_2026-12-26.md (seções 5.2, 7, 9.9, 10 e 12). Execute a fase 8, entrega 8a; depois do merge, a 8b. As diligências ficam fora do líquido da folha. Não faça merge.
```

- **Objetivo:** completar os créditos isentos e o quadro do Oficial de Justiça.
- **PR 8a, auxílios:** novo `stateCivilBenefits.ts`: alimentação, transporte, saúde, creche-escola e filho com deficiência.
- **PR 8b, diligências:** novo `stateCivilWarrantReimbursement.ts`: valor informado ou cotas (gratuitas, antecipação, pagas com e sem deslocamento, 95% da UFESP). Cota e antecipação do mês vêm da configuração; sem comunicado do mês, só valor informado.
- **Testes:** `tests/tjspAuxilios.test.ts` e `tjspDiligencias.test.ts` (novo). R$ 3.349,60 com 22 dias; 13 dias; presencial maior que trabalhado recusado; limites das 10 idades; diligência de R$ 109,50 e R$ 36,50 em 2026.
- **Aceite:** os líquidos completos da seção 10.1 fecham. Diligência não altera SPPREV, IAMSPE, IRRF nem o líquido da folha.
- **Risco:** virada de ano na UFESP. A data do depósito da guia define o valor.
- **Depende de:** fase 5. Pode vir antes da 7.

### 9.10 Fase 9: abate-teto desligado

```text
/model opus
```

```text
/effort high
```

```text
Leia AGENTS.md, PROJECT_RULES.md, src/docs/regras/TETO_REMUNERATORIO.md e src/docs/PLANO_TJSP_2026-12-26.md (seções 5, 9.10, 10 e 12). Execute a fase 9 em um PR. A ativação fica desligada: mostre a prévia sem reduzir o líquido. Não faça merge.
```

- **Objetivo:** ter a conta pronta e a regra documentada, sem efeito.
- **PR único:** novo `stateCivilCeilingParcels.ts`, corte por `stateCeiling.ts`, migration (nova) com `abate_teto_rules` e `abate_teto_activation` em `enabled: false`.
- **Testes:** `tests/tjspAbateTeto.test.ts` (novo) e `npm run test:abate-teto`: abaixo, igual e acima de R$ 41.845,49; parcela pendente fora da soma e avisada; 13º e férias em separado.
- **Aceite:** com a ativação desligada, o líquido é idêntico ao de antes. A prévia diz que é estimativa.
- **Risco:** classificar verba sem norma. Sem fonte, usar `pending`.
- **Depende de:** fase 7.

### 9.11 Fase 10: busca, comparador, guias e ajuda

```text
/model sonnet
```

```text
/effort medium
```

```text
Leia AGENTS.md, PROJECT_RULES.md (seções 2.0, 4.8, 7.1 e 7.2) e src/docs/PLANO_TJSP_2026-12-26.md (seções 9.11 e 11). Execute a fase 10, uma entrega por PR, na ordem 10a, 10b. Não escreva valores em reais nos guias. O órgão só muda de status com minha autorização. Não faça merge.
```

- **Objetivo:** a pessoa encontra o TJSP, compara e entende o resultado.
- **PR 10a, busca e comparador:** `catalogCareerAliases.ts`, `catalogCareerSelection.ts`, `careerComparison.ts`, `comparisonLabels.ts`, `comparisonUrl.ts` e `CompareColumnPicker.tsx`.
- **PR 10b, conteúdo:** guia `src/content/guias/remuneracao-servidor-tjsp.json` (novo), tabela `src/content/tabelas/tjsp.json` (novo), `src/content/registry.ts`, `LiveCareerTableBlock.tsx`, `LiveCalculatedExampleBlock.tsx` e textos de ajuda dos cards.
- **Testes:** `test:org-catalog`, `test:compare`, `validate:content`, `test:content` e `build`.
- **Aceite:** ver a seção 11. O TJSP só aparece no comparador depois de `beta`.
- **Risco:** “Oficial de Justiça” hoje leva ao cargo federal. A busca deve mostrar os dois cartões.
- **Depende de:** fases 6 a 9.

### 9.12 Fase 11: revisão independente

Dividida em cinco subfases, para caber na cota de uso. Cada uma roda em sessão nova, com o seu PR, e só começa com a anterior na `main`.

| Subfase | O que faz | Modelo | Esforço |
| --- | --- | --- | --- |
| 11a | Regras tiradas das normas e tabelas | `opus` | `high` |
| 11b | Script de recálculo e cenários | `sonnet` | `high` |
| 11c | Comparação com o motor e causa das divergências | `opus` | `xhigh` |
| 11d | Correções do motor, do cadastro e da tela | `opus` | `high` |
| 11e | Fichas de normas, relatório final e o que falta para o beta | `opus` | `high` |

Em cada sessão, envie os dois comandos, um por vez, e depois cole o texto da subfase seguido do bloco comum. Só a 11a usa o bloco comum. Os textos das outras já vêm completos.

**11a: regras**

```text
/model opus
```

```text
/effort high
```

```text
Execute a subfase 11a, parte da revisão independente do TJSP. A partir das normas e das tabelas oficiais (fontes na seção 2 do plano), escreva src/docs/tjsp/revisao/REGRAS.md com cada regra de cálculo, o ato, o dispositivo e a vigência, e liste o que a norma não responde. Não leia o código do motor, os testes nem os valores esperados.
```

**11b: recálculo**

Texto completo, sem o bloco comum: as seções 10 e 12 do plano trazem valores esperados e decisões do motor, que esta sessão não pode ver.

```text
/model sonnet
```

```text
/effort high
```

```text
Execute a subfase 11b, parte da revisão independente do TJSP. Só a partir de src/docs/tjsp/revisao/REGRAS.md e das tabelas oficiais, escreva um script em Python, sem importar o motor, e pelo menos 60 cenários: todos os cargos; graus A, G, M e R; com e sem excesso do teto; comissão, substituição, 13º, férias, abono, licença-prêmio, pensão, auxílios e diligências. Salve entradas e resultados. Se uma regra estiver ambígua, registre, não adivinhe.

LEITURA
- Leia AGENTS.md, PROJECT_RULES.md, REGRAS.md inteiro e, do plano src/docs/PLANO_TJSP_2026-12-26.md, só a seção 9.12.
- Não leia as seções 5, 6, 10 e 12 do plano nem as observações do quadro 9.14: trazem valores esperados e decisões do motor.
- Não leia o código do motor, os testes, as migrations e os seeds do TJSP, nem, em src/docs/tjsp: CENARIOS_REFERENCIA.json, MATRIZ_INCIDENCIAS.md, DICIONARIO_RUBRICAS.json, PENDENCIAS_HOMOLOGACAO.md, FONTES_NORMATIVAS.md e o ESTUDO.
- De TABELAS_OFICIAIS.json, use só os números; ignore as notas do autor.
- Se algo proibido aparecer por acidente, declare em RECALCULO.md.

ENTREGA, em src/docs/tjsp/revisao/
- recalculo.py: só biblioteca padrão, com Decimal. Cada função cita a regra (R-nn) que aplica.
- cenarios.json: entradas em termos do servidor (cargo, lotação, grau, quinquênios, título, dias, dependentes), sem nomes internos do motor.
- resultados.json: valor de cada rubrica, base e desconto, com a regra e a leitura usada.
- RECALCULO.md: como rodar, lista dos cenários, conferências feitas e dúvidas novas.

REGRAS DO RECÁLCULO
- Siga a seção 14 de REGRAS.md: competências de julho a dezembro de 2026; diligências, outubro de 2026.
- Primeiro, recomponha os totais oficiais de todos os cargos e reproduza os exemplos do tutorial da SGP que estão em REGRAS.md. Se algum não fechar no centavo, pare e investigue antes de seguir.
- Em cada lacuna (L-01 a L-21) que afete o cenário, calcule todas as leituras, com a letra, ou deixe a parcela fora e registre. Não escolha uma.
- Não multiplique todas as leituras entre si: varie uma lacuna por vez a partir de uma combinação de partida declarada. Ela serve só de referência, não de resposta certa.
- Inclua cenários sem lacuna de base, para separar erro de conta de dúvida da norma.
- Onde não houver regra de arredondamento (L-16), guarde também o valor sem arredondar.
- O excesso do teto é só informação: não tire do líquido.
- Se achar erro ou omissão em REGRAS.md, confira na norma citada e registre em RECALCULO.md. Não corrija em silêncio.
- Não rode o motor nem compare com ele: isso é a 11c.

COMUM
- Você não participou da implementação. Não use subagentes.
- Faça commit e push a cada etapa concluída.
- O TJSP continua em coming_soon. Migration em produção só com minha autorização. Não mude resultado da PMESP nem regrave a referência. O abate-teto continua desligado.
- Rode as checagens do PROJECT_RULES.md, sem abrir o conteúdo dos testes. O audit já falha na main por 5 hooks onde espera 4. Se o build parar por falta de VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY, use valores fictícios só naquele comando, declare isso no PR e depois restaure dist/index.html.
- Marque a 11b como concluída no quadro 9.14, editando só essa linha (localize com grep).
- Abra um PR. Não faça merge.
```

**11c: comparação**

Texto completo, sem o bloco comum.

```text
/model opus
```

```text
/effort xhigh
```

```text
Execute a subfase 11c, parte da revisão independente do TJSP. Rode no motor os cenários da 11b, compare rubrica a rubrica e ache a causa de cada diferença. Entregue src/docs/tjsp/revisao/DIVERGENCIAS.md. Não corrija o motor.

LEITURA
- Leia AGENTS.md, PROJECT_RULES.md, src/docs/regras/REMUNERACAO_CIVIL_ESTADUAL.md e, em src/docs/tjsp/revisao, REGRAS.md e RECALCULO.md inteiros. As entradas estão em cenarios.json e os números, em resultados.json.
- Do plano src/docs/PLANO_TJSP_2026-12-26.md, leia as seções 5, 6, 9.12, 10, 11 e 12 e o quadro 9.14.
- Nesta subfase você pode ler o motor, os testes, as migrations, os seeds e os demais arquivos de src/docs/tjsp. Nenhum deles prova uma regra: quem prova é a norma.

RODAR O MOTOR
- Escreva src/docs/tjsp/revisao/comparar.mjs, que lê cenarios.json, chama o motor oficial com a configuração versionada no repositório, como fazem os scripts de npm run test:tjsp, e grava motor.json. O comparador só traduz entradas e nomes de rubricas: não copie fórmula nem valor para ele.
- Documente a tradução de cada campo do cenário e de cada rubrica. Dado que o motor não aceita, ou parcela que ele não calcula, é "fora do motor": registre e não force uma entrada que imite o resultado.
- Antes de comparar tudo, confira a tradução nos cenários com sem_lacuna_de_base. Diferença neles é erro de tradução, de conta ou de premissa, não dúvida da norma.

COMPARAR
- Tolerância de 1 centavo por rubrica. Compare também bases e totais, e aponte rubrica que só exista de um lado.
- Compare primeiro com a partida, que é só referência. Depois descubra, para cada lacuna L-nn e D-nn, qual leitura o motor segue, pelos cenários em que só ela muda. Com essa combinação, rode todos de novo: o que sobrar é divergência.
- resultados.json varia uma lacuna por vez. Para combinar leituras, importe recalculo.py e passe o dicionário de leituras, sem mudar a PARTIDA gravada.
- Se o motor seguir leituras diferentes em cenários parecidos, isso é divergência.
- antecipacao_paga, no 13º, é dado do cenário.

CLASSIFICAR
- Cada diferença tem uma destas causas:
  1. erro do motor;
  2. erro do script;
  3. premissa do script (seção 5 de RECALCULO.md) ou premissa errada do plano;
  4. pendência com código (seção 12.1);
  5. leitura de lacuna que o motor adota sem pendência registrada;
  6. fora do motor;
  7. só arredondamento (L-16).
- Para as causas 1 a 3, cite a regra, o ato e o dispositivo e confira na norma. Sem prova, marque "não decidido" e diga o que falta.
- Erro do script: corrija recalculo.py só com base na norma, nunca para igualar o motor, em commit separado, com o valor antes e depois. Regrave resultados.json e compare de novo.

PRODUÇÃO
- Confira, só com SELECT, se a configuração do TJSP em produção é a do repositório, e liste as diferenças. Sem acesso, registre. Nenhuma escrita e nenhuma migration.

ENTREGA, em src/docs/tjsp/revisao/
- comparar.mjs e motor.json.
- DIVERGENCIAS.md, com:
  - como rodar e quantos cenários bateram;
  - as causas, da de maior efeito no líquido para a menor, com os cenários afetados, um exemplo com os dois valores, a classe, a prova e o que a 11d deve fazer;
  - uma tabela com cada L-nn e D-nn, a leitura que o motor segue e a pendência correspondente;
  - o que ficou fora do motor e o resultado da conferência em produção;
  - as perguntas para mim, com as opções e o efeito em reais de cada uma.
- Aceite: todo cenário bate ou tem cada diferença explicada.

COMUM
- Você não participou da implementação. Não use subagentes.
- Faça commit e push a cada etapa concluída.
- O TJSP continua em coming_soon. Migration em produção só com minha autorização. Não mude resultado da PMESP nem regrave a referência. O abate-teto continua desligado.
- Rode as checagens do PROJECT_RULES.md. O audit já falha na main por 5 hooks onde espera 4. Se o build parar por falta de VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY, use valores fictícios só naquele comando, declare isso no PR e depois restaure dist/index.html.
- Marque a 11c como concluída no quadro 9.14, editando só essa linha.
- Abra um PR. Não faça merge.
```

**11d: correções**

Texto completo, sem o bloco comum.

```text
/model opus
```

```text
/effort high
```

```text
Execute a subfase 11d, parte da revisão independente do TJSP. Corrija no motor, no cadastro e na tela o que DIVERGENCIAS.md apontou. As fichas de /admin/normas e o relatório final ficam para a 11e.

LEITURA
- Leia AGENTS.md, PROJECT_RULES.md, src/docs/regras/REMUNERACAO_CIVIL_ESTADUAL.md e src/docs/tjsp/PENDENCIAS_HOMOLOGACAO.md. Em src/docs/tjsp/revisao, leia DIVERGENCIAS.md inteiro, RECALCULO.md e as regras de REGRAS.md citadas em cada causa.
- Do plano src/docs/PLANO_TJSP_2026-12-26.md, leia as seções 5, 6, 9.12, 10, 11 e 12 e o quadro 9.14.
- Antes de mudar uma regra, siga a seção 6.1 do PROJECT_RULES.md: consulte a ficha do ato em /admin/normas (em produção, só com SELECT) e confira o dispositivo na fonte oficial. Se faltar a ficha de um ato que embasa a correção, cadastre-a como A conferir, por migration.

DECISÕES
- Valem as recomendações da seção 8 de DIVERGENCIAS.md, salvo resposta diferente minha. Onde a seção 3 sugerir outra coisa, vale a seção 8.
- Dúvida nova sobre a norma: me pergunte antes de mudar a conta e siga com o que não depende da resposta.

CORRIGIR, nesta ordem, com um commit por item
1. Diferença de comissão e de substituição (V-12 e V-17), em stateCivilCommission.ts e stateCivilSubstitution.ts. Compare o salário base em separado, com piso zero só nele, e abata dele os décimos já incorporados. V-04 e V-05 usam a mesma conta e não mudam: D04, E03 e C05 têm de dar o líquido de hoje. Décimos de GJ não abatem do salário base: separe os dois na tela ou avise.
2. Cadastro (V-08, V-13 e V-20), por migration nova. Auxiliar e Oficial de Gabinete Judiciário passam a exigir ensino médio. GDAC, Pesquisador, Estenotipista e insalubridade passam a option_off na SPPREV. Troque só o valor antigo: se o banco tiver outro, não sobrescreva. Não edite migration já aplicada. O fixture tests/fixtures/stateCivilConfig.ts hoje só acrescenta campos: faça-o aplicar a correção, porque os testes e o comparar.mjs dependem dele.
3. Substituição nos quinquênios e na sexta-parte (V-02). A tela pergunta se é designação em substituição ou substituição eventual. Na designação, a diferença entra nos dois adicionais, também na média do 13º (T04). Na eventual ou sem resposta, fica como hoje, com aviso.
4. Grau do AQ na substituição (V-15). Use o mesmo critério da nomeação. O padrão da T-01 não muda.
5. Graduação do Oficial de Justiça (V-09). Pergunte se o ingresso foi antes da exigência de curso superior; confira a data de corte na LC 1.273/2015. Se foi, aceite a graduação, com aviso.
6. Representação (V-06 e V-16). Crie um campo para a parte já incorporada e outro para o valor do contracheque, no lugar do valor fixo.
7. Avisos, sem mudar o resultado padrão:
   - V-01: o abono não cobre a SPPREV do 13º, com opção de incluir;
   - V-03 e V-10: a antecipação do 13º inclui a diferença de comissão e não é proporcional para quem entrou no ano;
   - V-04 e V-05: GJ menor e RETEJ na comissão;
   - L-13: abono de Enfermeiro e Executivo Público, cargos em extinção;
   - V-21: mandados remotos, plantão, acumulação e agrupamento fora das diligências. Complete também a lista "Não calculado" de REMUNERACAO_CIVIL_ESTADUAL.md.
8. Avalie um campo para a opção expressa da SP-PREVCOM sobre parcelas não incorporáveis (seção 6 do relatório). Se não fizer, registre como não calculado e diga o motivo.

NÃO MUDAR
- V-07, V-11, V-14, V-18 e V-19 ficam como estão.
- Não altere recalculo.py, cenarios.json nem resultados.json para igualar o motor.

TESTES
- Cada correção tem um teste que falha antes dela e passa depois. O exemplo do tutorial da SGP (2.184,08 + 301,84 + 201,23 = 2.687,15) é o teste da V-12.
- Rode de novo comparar.mjs e divergencias.py. Informe os dados novos na tradução. Os cenários de substituição são designação (código 011.002); crie um caso avulso para a eventual.
- Devem sumir V-02, V-06, V-08, V-09, V-12, V-13, V-16, V-17 e V-20. A V-15 muda só na substituição. Cenário sem nenhuma dessas causas fica com o mesmo líquido, centavo a centavo.
- Teste a migration em banco limpo e aplicada duas vezes.
- Holerite salvo antes da mudança reabre igual. Confira a tela no computador e no celular, o PDF, o Excel, o comparador e a estimativa do abate-teto.
- Rubrica nova entra também no dicionário, na matriz, em abate_teto_rules, nos nomes do comparador e no guia.

DOCUMENTOS
- DIVERGENCIAS.md: mantenha os valores da 11c e acrescente a situação de cada causa depois da 11d, com o líquido antes e depois de cada cenário que mudou.
- REGRAS.md: corrija R-08, R-21, L-04, L-09 e L-10 e registre a ressalva da substituição eventual em R-17C.
- PENDENCIAS_HOMOLOGACAO.md: dê código, de T-23 em diante, às leituras sem pendência que mudam o líquido (seção 4 do relatório).
- Atualize REMUNERACAO_CIVIL_ESTADUAL.md, o dicionário, a matriz e o CHANGELOG.md, este com ato, dispositivos e competências.

COMUM
- Você não participou da implementação. Não use subagentes.
- Faça commit e push a cada item concluído.
- O TJSP continua em coming_soon. Migration em produção só com minha autorização. Não mude resultado da PMESP nem regrave a referência. O abate-teto continua desligado.
- Rode as checagens do PROJECT_RULES.md, test:all e build. O audit já falha na main por 5 hooks onde espera 4. Se o build parar por falta de VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY, use valores fictícios só naquele comando, declare isso no PR e depois restaure dist/index.html.
- Marque a 11d como concluída no quadro 9.14, editando só essa linha.
- Abra um PR. Não faça merge. No fim, diga o que mudou no líquido, as perguntas abertas e a migration que espera autorização.
```

**11e: fichas e relatório final**

Texto completo, sem o bloco comum.

```text
/model opus
```

```text
/effort high
```

```text
Execute a subfase 11e, a última da revisão independente do TJSP. Revise as fichas do TJSP em /admin/normas, escreva o relatório final e diga o que falta para o beta. Não mude a conta do motor.

ANTES
- Confirme que a 11d está na main. Confira em produção, só com SELECT, se a migration dela foi aplicada. Se não foi, me peça autorização e siga com o que não depende dela.

LEITURA
- Leia AGENTS.md, PROJECT_RULES.md (em especial a seção 6.1), src/docs/regras/REMUNERACAO_CIVIL_ESTADUAL.md, os arquivos FONTES_NORMATIVAS.md e PENDENCIAS_HOMOLOGACAO.md de src/docs/tjsp e, em src/docs/tjsp/revisao, DIVERGENCIAS.md, RECALCULO.md e REGRAS.md.
- Do plano src/docs/PLANO_TJSP_2026-12-26.md, leia as seções 5, 6, 9.12, 10, 11 e 12 e o quadro 9.14.

FICHAS
- Em 27/12/2026 havia 32 atos e 38 vínculos do TJSP, todos como A conferir. Abra cada ato na fonte oficial e confira emissor, número, data, dispositivo, vigência, período de efeitos, link e a regra resumida.
- Cadastre o que falta. Compare com o catálogo os atos de FONTES_NORMATIVAS.md, de DIVERGENCIAS.md e dos campos source da configuração. Já se sabe que não têm vínculo do TJSP: LC 1.172/2012, LC 1.235/2014, Leis 14.783/2012 e 18.373/2025, Constituição Estadual (art. 115), Leis federais 8.212/1991 e 9.532/1997, Resolução CNJ 14/2006, Comunicados DICAR da UFESP, Portaria TJSP 10.592/2025, Regulamento Interno, NSCGJ, Provimento CG 3/2026 e Comunicados CG 243, 385, 407 e 774/2026.
- Ato já cadastrado para outro órgão só ganha o vínculo do TJSP. Norma nacional com vínculo global só ganha outro se a regra for própria do TJSP.
- Situação de cada vínculo:
  - Implementado: dispositivo lido na fonte, teste que passa e evidência no vínculo (migration, chave da configuração ou arquivo do motor);
  - Requer atualização: dispositivo conferido, mas o simulador não calcula ou calcula diferente. Diga o que falta;
  - A conferir: fonte oficial não aberta, só cópia de associação ou regra com pendência que mude o valor.
- Se só parte da regra tem pendência, separe em dois vínculos.
- Grave por migration nova, sem sobrescrever edição feita no painel. Teste em banco limpo e aplicada duas vezes.

CONFERÊNCIA FINAL
- Rode comparar.mjs e divergencias.py na versão da main. Toda diferença tem de ser zero ou ter pendência com código.
- Rode test:all, build, check-tjsp-tables.mjs e os casos da seção 10 do plano.
- Confira a tela no computador e no celular, em ambiente local, sem mudar o status versionado.
- Confira em produção, só com SELECT, se a configuração e as fichas são as do repositório.

HOLERITES
- Se eu enviar algum, compare rubrica a rubrica, em centavos, e diga quais pendências ele resolve. Se ele contrariar a conta, me mostre antes de qualquer mudança. No projeto, ele entra sem nome, CPF, matrícula ou dados bancários.
- Sem holerite, registre que nenhum foi conferido.

RELATÓRIO, em src/docs/tjsp/REVISAO_INDEPENDENTE.md
- Como a revisão foi feita, quantos cenários bateram e os limites dela.
- Cada causa V-nn: efeito, prova, decisão, correção, teste e PR. Inclua os erros do recálculo.
- As fichas, por situação, e o que falta em cada uma que não ficou Implementada.
- As pendências que mudam o líquido e o holerite ou ato que resolve cada uma.
- O que o simulador não calcula e o resultado da conferência em produção.
- Um quadro com cada critério do beta (seção 12.4): atendido ou não, o que falta e quem faz.

COMUM
- Você não participou da implementação. Não use subagentes.
- Faça commit e push a cada etapa concluída.
- O TJSP continua em coming_soon: a mudança para beta é decisão minha, em outro PR. Migration em produção só com minha autorização. Não mude resultado da PMESP nem regrave a referência. O abate-teto continua desligado.
- Rode as checagens do PROJECT_RULES.md. O audit já falha na main por 5 hooks onde espera 4. Se o build parar por falta de VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY, use valores fictícios só naquele comando, declare isso no PR e depois restaure dist/index.html.
- Atualize o CHANGELOG.md e marque a 11e como concluída no quadro 9.14, editando só essa linha.
- Abra um PR. Não faça merge.
```

**Bloco comum**, ao fim do texto da 11a:

```text
Leia AGENTS.md, PROJECT_RULES.md e src/docs/PLANO_TJSP_2026-12-26.md (seções 9.12, 10, 11 e 12). Você não participou da implementação. Faça commit e push a cada etapa concluída. Não use subagentes. O TJSP continua em coming_soon. Migration em produção só com minha autorização. Não mude resultado da PMESP nem regrave a referência. O abate-teto continua desligado. Rode as checagens do PROJECT_RULES.md e abra um PR; o audit já falha na main por 5 hooks onde espera 4. Não faça merge.
```

- **Objetivo:** achar erro que os testes do próprio autor não acham.
- **Como:** script separado em Python ou JavaScript, sem importar o motor. Pelo menos 60 cenários: todos os cargos, graus A, G, M e R, com e sem teto, comissão, eventos e auxílios.
- **Entrega final (11e):** relatório `src/docs/tjsp/REVISAO_INDEPENDENTE.md` (novo), com cada divergência, causa e correção; ajustes com teste.
- **Testes:** `npm run test:all`, `npm run build` e a comparação cenário a cenário.
- **Aceite:** diferença zero ou explicada por pendência com código. Todas as fichas de `/admin/normas` revistas. Holerites reais conferidos, se já existirem.
- **Risco:** repetir a premissa errada do plano. Por isso a leitura começa na norma.
- **Depende de:** fases 1 a 10; cada subfase, da anterior.

### 9.13 Ordem, dependências e ajustes

```text
1 → 2 ─┐
       ├→ 4 → 5 → 6 → 7 → 9 ─┐
3 ─────┘      └→ 8 ──────────┼→ 10 → 11 → beta
```

- A fase 3 pode correr junto com a 1 e a 2: não usa nada delas.
- A fase 8 pode vir antes da 7, para fechar os líquidos completos mais cedo.
- Nenhuma fase foi dispensada. A arquitetura C mantém todas.
- **Tabelas de 2027:** quando saírem, entram em PR próprio, com o modelo e o esforço da fase 2.

### 9.14 Andamento

| Entrega | Estado | PR | Observação |
| --- | --- | --- | --- |
| 0 | Concluída | #150 | |
| 1a | Concluída | #151 | Fontes e tabelas: 702 e 50 totais sem diferença. Achados em [FONTES_NORMATIVAS.md](tjsp/FONTES_NORMATIVAS.md), seção 5 |
| 1b | Concluída | #152 | Matriz de 31 rubricas. Antes da fase 6, decidir o AQ sobre GDAC e outras ([PENDENCIAS_HOMOLOGACAO.md](tjsp/PENDENCIAS_HOMOLOGACAO.md), seção 2) |
| 2a | Concluída | #153 | Cadastro com o órgão em `coming_soon` e 32 fichas com 38 vínculos *A conferir*. Migrations aplicadas em produção em 27/12/2026, com autorização |
| 2b | Concluída | #154 | Cargos, regras, tipos e validação; 752 totais oficiais recompostos. Migrations aplicadas em produção em 27/12/2026, com autorização |
| 3a | Concluída | #155 | Tempo reconhecido, unidades fiscais, centavos, vigências e IRRF em arquivos `state*`. PMESP igual à referência de 809 casos |
| 3b | Concluída | #156 | Avos do 13º, composição, conta da pensão e corte do teto em arquivos `state*`. Mesma referência da 3a, sem diferença |
| 4a | Concluída | #157 | Motor `stateCivil*` com as parcelas da tabela e os avisos de pendência: 752 totais oficiais recompostos. Ainda sem descontos |
| 4b | Concluída | #158 | SPPREV, INSS, SP-PREVCOM, IAMSPE e IRRF. Os nove líquidos “sem auxílios” em centavos exatos |
| 5a | Concluída | #159 | Tela com as 12 etapas da folha básica e casca comum à PMESP. As linhas do holerite (`stateCivilPayslip.ts`) vieram da 5b, porque o resumo e o resultado dependem delas. |
| 5b | Concluída | #160 | Holerite salvo que reabre igual, PDF, Excel e troca de órgão. “Limpar” passa a soltar o holerite reaberto, também na PMESP |
| 6a | Concluída | #161 | AQ, quinquênios, sexta-parte, décimos, gratificações e insalubridade. O AQ sobre gratificação sem regra é pergunta à pessoa, não suposição |
| 6b | Concluída | #162 | Efetivo em cargo em comissão: 25 classes, dois níveis, diferença, opção e base ampliada. O INSS de quem está só em comissão já vinha da 4b |
| 6c | Concluída | #163 | Substituição: diferença por dia, vários cargos, períodos e meses. O Regulamento não traz o divisor (A-8) |
| 7a | Concluída | #165 | 13º: antecipação, avos, médias e acerto, com bases e imposto próprios. Nova pendência T-21 (SP-PREVCOM sobre o 13º). Migration `20261228100000` aplicada em produção em 27/12/2026, com autorização |
| 7b | Concluída | #166 | Terço inteiro ou proporcional, em até três períodos, e abono com restrição por cargo. INSS sobre o terço sem ato (A-10). Migration `20261228110000` aplicada em produção em 27/12/2026, com autorização |
| 7c | Concluída | #167 | Licença-prêmio e férias em dinheiro, e pensão no mês, no 13º e nas férias. Nova pendência T-22 (base da pensão). Migration `20261228120000` aplicada em produção em 27/12/2026, com autorização |
| 8a | Concluída | #168 | Auxílios do mês como créditos isentos. Sem migration |
| 8b | Concluída | #169 | Diligências do Oficial de Justiça em quadro fora do líquido, com os comunicados de 02, 04, 08 e 10/2026. Migration `20261228130000` aplicada em produção em 27/12/2026, com autorização |
| 9 | Concluída | #170 | Abate-teto com a ativação desligada: só estimativa, líquido igual ao de antes. Matriz pela Resolução CNJ 14/2006 (A-13). Migration `20261228140000` aplicada em produção em 27/12/2026, com autorização |
| 10a | Concluída | #171 | Busca e comparador. O TJSP só entra no comparador em `beta`; hoje não aparece (testado). Sem migration |
| 10b | Concluída | #172 | Guia e tabela do TJSP, com valores só em blocos vivos, e ajuda dos cartões. Em `coming_soon`, os exemplos mostram só o aviso. Sem migration |
| 11a | Concluída | #175 | Regras com ato, dispositivo e vigência em [REGRAS.md](tjsp/revisao/REGRAS.md). 752 totais oficiais recompostos a partir dos PDFs. 21 lacunas da norma, com as leituras possíveis. Só documentação |
| 11b | Concluída | #177 | 179 cenários, com `recalculo.py`, `resultados.json` e `RECALCULO.md` em `src/docs/tjsp/revisao`. Totais oficiais e exemplos do tutorial fecharam. Sem comparação com o motor |
| 11c | Concluída | #179 | 177 cenários comparados: batem ou têm a diferença explicada em [DIVERGENCIAS.md](tjsp/revisao/DIVERGENCIAS.md). 21 causas, 5 delas erro do motor e uma em parte dos casos, para a 11d. 3 erros do recálculo corrigidos. Produção igual ao repositório. Motor sem alteração |
| 11d | Concluída | #181 | 9 causas corrigidas e avisos nas demais. 26 casos com líquido novo; os outros, iguais em centavos. T-23 a T-31 novas. Migration `20261229100000` aplicada em produção |
| 11e | Concluída | #183 | 54 atos e 102 vínculos: 53 Implementados, 40 A conferir e 9 que Requerem atualização. Relatório e quadro do beta em [REVISAO_INDEPENDENTE.md](tjsp/REVISAO_INDEPENDENTE.md). Falta um holerite real. T-32 nova. Migration `20261229110000` aplicada em produção |
| Beta | Concluída | #184 | Alternativa da D-09, escolhida pelo usuário em 27/12/2026: beta sem holerite real, com aviso mais forte na tela, no PDF, no Excel, no comparador e no guia. Nenhum cálculo muda. Migration `20261230100000` aplicada em produção depois do merge, com autorização |

**Migrations do TJSP em produção.** Aplicadas em 27/12/2026, com autorização do usuário. O nome é o mesmo do arquivo, mas a versão registrada em produção é outra. A `20261229110000` entrou em cinco partes, por causa do tamanho. O órgão segue em `coming_soon`.

| Arquivo em `supabase/migrations` | Nome em produção | Versão em produção |
| --- | --- | --- |
| `20261227100000` | `register_tjsp_power_and_org` | `20261227035041` |
| `20261227101000` | `tjsp_normative_catalog` | `20261227035148` |
| `20261227102000` | `tjsp_state_civil_payroll_rules` | `20261227035314` |
| `20261228100000` | `tjsp_thirteenth_rules` | `20261227184139` |
| `20261228110000` | `tjsp_vacation_permanence_rules` | `20261227184143` |
| `20261228120000` | `tjsp_leave_cash_alimony_rules` | `20261227184147` |
| `20261228130000` | `tjsp_warrant_notices` | `20261227184151` |
| `20261228140000` | `tjsp_abate_teto_rules` | `20261227184202` |
| `20261229100000` | `tjsp_revisao_corrections` | `20261227223413` |
| `20261229110000` | `tjsp_normative_review_1` a `_5` | `20261227234032`, `20261227234144`, `20261227234301`, `20261227234418` e `20261227234515` |
| `20261230100000` | `tjsp_publish_beta` | `20261228000628` |

---

## 10. Testes

Os casos abaixo foram recalculados em 26/12/2026 com um script fora do motor. Todos conferem com o estudo. **São contas, não holerites.**

### 10.1 Líquidos de 12/2026

Premissas: sem dependentes, teto do RGPS, IAMSPE de 2%, 22 dias presenciais, saúde de 29 a 33 anos, auxílios de R$ 3.349,60. A coluna “Sem auxílios” serve à fase 4.

| Perfil | Tributável | SPPREV | IRRF | IAMSPE | Sem auxílios | Líquido |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Escrevente 5A | 6.782,54 | 849,85 | 647,20 | 135,65 | 5.149,84 | 8.499,44 |
| Escrevente 5A, graduação | 7.291,23 | 921,07 | 835,23 | 145,82 | 5.389,11 | 8.738,71 |
| Escrevente 5A, especialização | 7.460,79 | 944,81 | 883,16 | 149,22 | 5.483,60 | 8.833,20 |
| Administrador 7A | 9.098,67 | 1.086,88 | 1.294,51 | 181,97 | 6.535,31 | 9.884,91 |
| Oficial de Justiça 7A | 10.276,04 | 1.086,88 | 1.618,29 | 205,52 | 7.365,35 | 10.714,95 |
| Oficial 7A, especialização | 11.303,64 | 1.086,88 | 1.900,88 | 226,07 | 8.089,81 | 11.439,41 |
| Assistente Social 8A, geral | 10.570,65 | 1.086,88 | 1.699,31 | 211,41 | 7.573,05 | 10.922,65 |
| Assistente Judiciário N1, origem 5A | 12.092,10 | 849,85 | 2.182,89 | 241,84 | 8.817,52 | 12.167,12 |
| Assistente Jurídico N1, origem 5A | 16.793,58 | 849,85 | 3.475,80 | 335,87 | 12.132,06 | 15.481,66 |

Os perfis com AQ supõem AQ na SPPREV e, no Oficial, RETEJ na base do AQ (T-02 e T-03). O redutor do IRRF é de R$ 75,56 no Escrevente 5A e de R$ 7,83 com graduação.

### 10.2 Adicionais

| Caso | Resultado |
| --- | --- |
| Tutorial da SGP: R$ 7.500,00, sendo R$ 6.000,00 permanentes; AQ de 5%; quatro quinquênios | AQ 375,00; quinquênios 1.575,00; sexta-parte 1.575,00; bruto **11.025,00** |
| Mesmo caso, por natureza | Permanentes 8.820,00 (AQ 300,00; 1.260,00; 1.260,00). Não incorporados 2.205,00 (75,00; 315,00; 315,00) |
| Oficial 7R, 20 anos, sem AQ | 11.402,02 + 2.280,40 + 2.280,40 = **15.962,82** |
| Escrevente 5R, graduação | 508,69 pelo grau A; 556,87 pelo grau R |
| Oficial 7A, especialização | 1.027,60 com RETEJ; 944,48 sem |

O tutorial usa AQ de 5%, anterior a 2026. O teste passa a alíquota do caso pela configuração de teste, não pela de produção.

### 10.3 Previdência e limites

| Caso | Resultado |
| --- | --- |
| SPPREV no teto do RGPS | 1.086,88 |
| SPPREV em R$ 1.621,00 e em R$ 4.174,58 | 178,31 e 484,74 |
| Segunda faixa da SPPREV em 2027, só projeção: 108,6563 × R$ 40,07 | 4.353,86, a confirmar na tabela oficial |
| SPPREV sem teto: R$ 8.820,00, R$ 11.025,00 e R$ 15.962,82 | 1.141,99; 1.494,79; 2.284,84 |
| Oficial 7A sem teto | 1.374,95 |
| SP-PREVCOM de 7,5%, Oficial 7A | 135,04 |
| INSS do comissionado só em comissão, no teto | 988,09 |
| Escrevente 5A com 13 dias presenciais | líquido 7.475,24 |
| Subteto de 2026 | 90,25% × 46.366,19 = 41.845,49 |
| Diligência com deslocamento, 2026 e 2027 | 109,50 e 114,20 |

Limites de borda:

- um centavo abaixo, no valor e um centavo acima de cada faixa de SPPREV, INSS e IRRF;
- redutor em R$ 5.000,00, R$ 5.000,01, R$ 7.350,00 e R$ 7.350,01;
- idade de 18, 19, 58 e 59 anos na saúde; 58 e 59 no IAMSPE;
- véspera e dia do quinquênio e da sexta-parte;
- 14 e 15 dias no avo do 13º;
- valor negativo, vazio e dia maior que o do mês recusados.

### 10.4 Vigências

- 06/2026 e anteriores não são oferecidos na primeira versão.
- 07 a 12/2026 usam a mesma tabela de vencimentos.
- 01/2027 só abre com SPPREV, INSS, IRRF e teto cadastrados. Sem isso, a tela diz o que falta.
- Duas versões no mesmo mês, versão sem fonte ou vigência partida geram erro.

### 10.5 Holerites salvos

- Holerite antigo de PJU, MPU, JMU, CJF e PMESP reabre sem mudança.
- Holerite do TJSP guarda entradas, linhas, memória e pendências do dia. Reabre igual depois de mudar a configuração.
- Editar um holerite antigo do TJSP recalcula e avisa.

### 10.6 Nada muda nos outros órgãos

Em todo PR de motor, configuração ou tela:

- PJU, JMU e CJF: `test:config`, `test:commission`, `test:pension`, `test:thirteenth`, `test:vacation`, `test:substitution`, `test:night-shift`, `test:abate-teto`;
- MPU: `test:mpu` e `test:health-plan`;
- PMESP: `test:pm-sp`, `test:military` e `pm-sp:matrix:check`;
- referência federal: `tests/federalIncomeTaxBaseline.test.ts` e `tests/pmSpEntrega0Baseline.test.ts`;
- comum: `test:payslip`, `test:exports`, `test:compare` e `test:all`.

O comando `test:tjsp` (novo) junta os testes do TJSP. `scripts/test-all.mjs` já roda todo arquivo `scripts/test-*.mjs`.

---

## 11. Impacto fora do motor

| Área | Mudança | Quando |
| --- | --- | --- |
| Catálogo | Ficha `supabase/catalogs/estadual/tjsp.json` (novo), aba Estadual, selo “Em breve” | Fase 2 |
| Busca | Cargos e siglas do TJSP em `ORG_CAREER_ALIASES`. “Escrevente” leva ao TJSP. “Oficial de Justiça” e “Assistente Social” mostram todos os órgãos que os têm | Fase 10 |
| Cargo pesquisado | `resolveCareerSelection` ganha um ramo para `stateCivilPayroll`. O mesmo nome escolhe cargos diferentes conforme o órgão aberto | Fase 10 |
| Hub do PJU | `catalogCalculatorGroups.ts` não muda. O TJSP não faz parte do PJU federal | — |
| Comparador | Ramo próprio, com linha para cada parcela. `test:compare` falha se sobrar valor em “Outros” | Fase 10, visível só em `beta` |
| Regra 7.2 | O texto diz que o regime previdenciário só vale para a folha federal. No TJSP também há teto do RGPS: atualizar a regra junto | Fase 10 |
| Guias e tabelas | Um guia e uma tabela, com valores só em blocos vivos | Fase 10 |
| Painel de normas | Fichas em `normative_acts`: *A conferir* na fase 2; *Implementado* só com teste e evidência | Fases 2 a 11 |
| Painel administrativo | Validação das duas chaves novas | Fase 2 |
| `PROJECT_RULES.md` | Linha no índice de regras e na seção 4.0, com a folha civil estadual | Fase 4 |
| Regras existentes | Links em AQ, 13º, férias, previdência, substituição, teto e insalubridade | Fases 6 a 9 |
| `CHANGELOG.md` | Entrada em todo PR que muda cálculo ou tela, com ato, dispositivo e competências. Este PR não altera o arquivo, por ordem expressa | Fase 1 em diante |

---

## 12. Pendências, decisões e liberação

### 12.1 Pontos em aberto

A última coluna traz campos novos de `state_civil_payroll_rules` (novo) ou o efeito esperado.

O padrão vale até chegar a evidência. **Pendência nunca vira zero nem isenção.** Todo aviso aparece no card e no resultado, e marca o líquido como não definitivo quando altera o valor.

| Código | Ponto | Comportamento padrão | Aviso na tela | Evidência que resolve | O que muda depois |
| --- | --- | --- | --- | --- | --- |
| T-01 | AQ de quem está acima do grau A | Calcular pelo grau A, com opção pelo grau atual. No 5R com graduação: 508,69 ou 556,87 | “AQ estimado pelo grau inicial. Confira a rubrica 009.825.” | Holerite de Escrevente acima do A com AQ, ou resposta do TJSP | `grade_reference` (novo) |
| T-02 | RETEJ na base do AQ | Incluir, com opção de retirar. No 7A: 1.027,60 ou 944,48 | “AQ estimado com a RETEJ na base.” | Holerite de Oficial com AQ | `includes_retej` (novo) |
| T-03 | SPPREV sobre o AQ | Incidir no AQ permanente, com campo para decisão judicial | “O comunicado da base previdenciária não cita o AQ pelo nome.” | Resposta 8 do TJSP lida na origem, ou holerite | Incidência do AQ |
| T-04 | Arredondamento | GJ e parcela fixa truncadas; RETEJ e demais rubricas arredondadas | “Pode haver diferença de centavos.” | Dois ou três holerites | `cents_rounding` (novo), por rubrica |
| T-05 | Padrões dos graus B a Q | **Resolvido na fonte.** O Anexo 03a traz os 18 graus | Nenhum, após a fase 1 | Conferência por script | Só a transcrição |
| T-06 | Diárias e margem consignável | Diária por valor informado. Margem fora da primeira versão | “Informe o valor pago. O TJSP não divulgou tabela confirmada.” | Ato do TJSP | Card com cálculo |
| T-07 | Abate-teto | Desligado. Só prévia | “O valor passa do limite. O corte não foi aplicado.” | Homologação e classificação das verbas | `abate_teto_activation` |
| T-08 | Parcela fixa e diferença de gabinete | Fixa da tabela geral como permanente. Excedente de gabinete como não incorporado, com opção na SPPREV | “Parcela sem fundamento confirmado. Fecha com a tabela oficial.” | Resolução da GJ e holerite de gabinete | Rótulo, natureza e base |
| T-09 | IAMSPE sobre saúde e creche | Não incide, como no estudo. O DL 257/1970, art. 20, § 3º, **não** lista essas verbas entre as exclusões | “O auxílio-saúde não foi incluído na base do IAMSPE. Confira o holerite.” | Qualquer holerite com auxílio-saúde | Base do IAMSPE |
| T-10 | Quinquênio e sexta-parte sobre o AQ | Incluir, com opção de retirar | “A folha inclui o AQ por orientação administrativa. A lei diz que nenhuma vantagem incide sobre ele.” | Comunicado 94/2024 na origem e holerite | Base dos adicionais |
| T-11 | Comissionado: parcelas, opção e AQ | Total da classe, separado em parte do cargo efetivo e diferença. AQ sobre as duas partes. Exige título acima do cargo efetivo e do cargo em comissão | “A divisão entre as parcelas é estimada.” | Holerite de comissionado com AQ | Natureza e base |
| T-12 | Insalubridade | Fora do quinquênio e da SPPREV; dentro do IAMSPE e do IRRF. Valor da tabela estadual | “A contribuição sobre a insalubridade é discutida. Confira o holerite.” | Holerite ou laudo com valor | Incidência |
| T-13 | Base do 13º e do terço | AQ e parcelas da tabela incluídos; terço sem SPPREV | “Confira a composição em Personalizar.” | Demonstrativo de 13º e de férias | Padrão de cada item |
| T-14 | GDAC, Pesquisador, Estenotipista e representação | As três primeiras entram nos quinquênios e na sexta-parte, por lei. A representação não entra. SPPREV conforme a seção 5 | “Reflexos estimados.” | Holerite de cada caso | Incidências |
| T-15 | Tabelas de 2027 | Mês não oferecido enquanto faltar tabela | “Aguardando a tabela oficial de 2027.” | Portarias de janeiro/2027 | Novas versões |
| T-16 | Regime complementar | A pessoa informa se está limitada ao teto | “O ingresso até 23/06/2014 e a continuidade de vínculo mudam a resposta.” | Instrução SP-PREVCOM/TJ na origem | Texto de ajuda |
| T-17 | Abono no 13º, no terço e no teto | Fora do 13º e do terço, com opção de incluir. Pendente no teto | “Há decisões que mandam incluir.” | Ato do TJSP ou decisão do servidor | Padrão da composição |
| T-18 | Licença-prêmio e férias em dinheiro | Dias informados × remuneração ÷ 30, ou valor informado. Sem IRRF quando não gozada por necessidade do serviço. Sem IAMSPE, com aviso | “O pagamento depende de programa e saldo.” | Comunicado do programa e holerite | Base e limites |
| T-19 | IRRF das diligências | Tratar como ressarcimento, sem IRRF, fora da folha | “O ressarcimento não entra no salário.” | Informe de rendimentos do Oficial | Tratamento fiscal |

Sobre os três pontos do AQ:

- **T-01:** o Comunicado 263/2015, item 10, fala em vencimentos iniciais. O Tema 40 não menciona grau.
- **T-02:** o art. 37, § 3º, da LC 1.111/2010 diz que a RETEJ integra os vencimentos para todos os efeitos. O art. 37-B usa os vencimentos equivalentes à base previdenciária. Os dois favorecem incluir. O acórdão da Apelação 1002538-45.2018.8.26.0053 fixou padrão e décimos, sem citar a RETEJ.
- **T-10:** a base legal contrária é o art. 37-A, § 4º. O que sustenta a inclusão é o Comunicado 94/2024 e o PUIL 052.

### 12.2 Diferenças encontradas

| Onde | Diferença | Tratamento |
| --- | --- | --- |
| Prompt × fonte oficial | O estudo só traz os graus A e R. O Anexo 03a traz todos | T-05 resolvido |
| Prompt × estudo | O prompt cita 009.825 e 009.826. O estudo cita também 009.827 (incorporadas) e 009.828 | Vale o estudo |
| Estudo × lei | O estudo cita 18, 19 ou “18–19” de setembro de 2018 para a RETEJ. A lei leva a 18/09/2018 | Sem efeito na primeira versão |
| Prompt × código | `militaryPermanence` e `militaryLeaveCash` não são neutros: citam normas e textos da PM | Adaptar, em vez de extrair |
| Prompt × código | Os perfis de comissão federais usam CJ com opção de 65% | Aproveitar só a tela |
| Prompt × código | O plano de saúde federal calcula desconto por beneficiário | Não aproveitar a conta |
| Prompt × tabela oficial | “Arredondamento não presumido”: GJ e parcela fixa truncam, e a RETEJ arredonda | Seção 6.4 |
| Estudo × lei | O estudo deixa saúde e creche fora do IAMSPE. A lei não as exclui | T-09 |
| Busca atual | “Oficial de Justiça” seleciona Analista federal | Fase 10 |

### 12.3 Decisões para o usuário

| Código | Decisão | Recomendação | Se for diferente |
| --- | --- | --- | --- |
| D-01 | Arquitetura | Caminho C | A ou B exigem refazer as seções 3, 4 e 9 |
| D-02 | Nomes | Poder `JUDICIARIO_SP`, órgão `tjsp`. Mudar depois exige migration, como na PMESP | Informar antes da fase 2 |
| D-03 | Regras paulistas comuns | Código comum; dados em cada poder, com teste de igualdade | Chave global por UF, com migration da PMESP |
| D-04 | Primeira competência | 07/2026 | Começar em 03/2026 exige os atos anteriores e tratar maio à parte |
| D-05 | Padrões do AQ | Grau A, com RETEJ, com SPPREV e com reflexo nos quinquênios, todos com aviso | Trocar a configuração |
| D-06 | Saúde e creche no IAMSPE | Fora da base, com aviso | Incluir reduz o líquido em 2% do auxílio |
| D-07 | Diligências | Quadro separado, fora do líquido da folha | Somar ao líquido confunde salário e ressarcimento |
| D-08 | Aposentados e pensionistas | Segunda etapa, após `active` ou com holerite | Incluir agora soma pelo menos duas entregas |
| D-09 | Publicação em `beta` | Só com um holerite real conferido, de qualquer cargo | Sem holerite, `beta` com aviso mais forte. **Escolhida pelo usuário em 27/12/2026** |
| D-10 | Pedido ao TJSP | Enviar já, antes da fase 6 | As pendências do AQ seguem como estimativa |
| D-11 | Rede do ambiente | Liberar os endereços da seção 2.4 | Você anexa os PDFs à sessão da fase 1 |

Se você aprovar o plano sem comentar, valem as recomendações.

### 12.4 Critérios de liberação

| Status | Critérios |
| --- | --- |
| `coming_soon` | Ficha válida, migrations testadas em banco limpo e aplicadas com sua autorização. O simulador não abre |
| `beta` | Fases 1 a 11 na `main`; `test:all` e `build` passando; todos os totais oficiais recompostos; casos da seção 10 exatos; pendências visíveis; um holerite real conferido (D-09); tela conferida no computador e no celular; sua autorização |
| `active` | Holerites de Escrevente acima do grau A com AQ e de Oficial de Justiça com AQ conferidos em centavos; mais um de comissionado; T-01, T-02, T-03, T-04 e T-08 a T-11 resolvidas; valores das portarias lidos na origem; nenhuma pendência que mude o líquido do caso comum; um ciclo de folha sem divergência aberta; sua autorização |

O abate-teto tem ativação própria. O órgão pode ficar `active` com ele desligado, desde que a prévia avise.

Os holerites entram no projeto **sem nome, CPF, matrícula ou dados bancários**.

### 12.5 Pedido de informação ao TJSP

Texto pronto para o Serviço de Informações ao Cidadão. Não informe dados de terceiros.

> **Assunto:** critérios gerais de cálculo da remuneração dos servidores
>
> Com base na Lei nº 12.527/2011, solicito os critérios gerais de cálculo abaixo, com a norma, o comunicado ou o manual que os fundamenta. Não peço dados pessoais nem o exame de caso individual.
>
> 1. **Base do Adicional de Qualificação (AQ).**
>    - a) O percentual incide sobre os vencimentos do grau inicial da carreira ou do grau em que o servidor está?
>    - b) Um exemplo sem identificação: qual é o valor da rubrica 009.825 de um Escrevente Técnico Judiciário no padrão 5R, com graduação e sem décimos?
> 2. **AQ do Oficial de Justiça.** A gratificação do Regime Especial de Trabalho Externo Judicial – RETEJ (LC nº 1.111/2010, art. 37) entra na base do AQ? Qual é o valor do AQ de um Oficial 7A com especialização e sem décimos?
> 3. **Previdência sobre o AQ.** Quais das rubricas 009.825, 009.826, 009.827 e 009.828 integram a base padrão da contribuição à SPPREV, conforme o Comunicado SGP nº 87/2025?
> 4. **Adicionais por tempo de serviço.** O AQ integra a base dos quinquênios e da sexta-parte de todos os servidores? Peço cópia do Comunicado SGP nº 94/2024 e do ato que concilia essa regra com o art. 37-A, § 4º, da LC nº 1.111/2010.
> 5. **Composição das tabelas do Anexo III-A e do Anexo III-B da Resolução CNJ nº 102/2009.**
>    - a) Além do padrão e da Gratificação Judiciária, quais parcelas formam o total das tabelas de gabinete e dos cargos em comissão?
>    - b) Qual é o fundamento legal, o percentual e o código de folha de cada uma?
>    - c) Quais são permanentes e quais são não incorporadas?
>    - d) Peço cópia da Resolução nº 1.014/2026 com todos os anexos.
> 6. **Cargo em comissão.** Para o servidor efetivo nomeado, como são separadas as parcelas do cargo efetivo e a diferença? Sobre quais delas incidem o AQ, os quinquênios e a sexta-parte?
> 7. **IAMSPE.** O auxílio-saúde e o auxílio creche-escola integram a base da contribuição do Decreto-Lei nº 257/1970, art. 20, § 3º?
> 8. **Arredondamento.** Quais rubricas são truncadas e quais são arredondadas na segunda casa decimal?
> 9. **13º salário e terço de férias.** O AQ, a gratificação de representação, a insalubridade e o abono de permanência integram essas bases? O terço sofre contribuição à SPPREV?
> 10. **Diárias.** Qual é o valor vigente da diária do servidor e o ato que o fixa?
> 11. **Margem consignável.** Quais são os percentuais aplicáveis aos servidores e a base de cálculo?
> 12. **Teto remuneratório.** Quais verbas ficam fora do limite de 90,25% do subsídio de Ministro do STF?
> 13. **Códigos.** Solicito a relação atual de códigos de vencimentos e descontos, com a descrição e as incidências de cada um.
>
> Se parte das informações couber a outro órgão, peço que ele seja indicado ou que o pedido seja encaminhado.

**Holerites que faltam**, por contato direto e sem dados pessoais: Escrevente acima do grau A com AQ; Oficial de Justiça com AQ. Ajudam também: gabinete, cargo em comissão com origem efetiva, 13º e férias.
