# Penosidade

As regras comuns estão em [PROJECT_RULES.md](../../../PROJECT_RULES.md).

## Folha mensal e vínculos

O módulo apura o **Adicional de Atividade Penosa** na folha mensal integral para o **CJF**, com cobertura alinhada do simulador a partir de 02/2025. A base normativa são os arts. 61, IV, e 71 da [Lei nº 8.112/1990](https://www.planalto.gov.br/ccivil_03/leis/l8112cons.htm), a Resolução CNJ nº 557, de 30/04/2024, a Resolução CJF nº 953, de 20 de maio de 2025, e a [Resolução CJF nº 954, de 20 de maio de 2025](https://www.cjf.jus.br/publico/biblioteca/Res%20954-2025.pdf).

O motor aplica **20%** sobre a base configurada (`global_config.penosidade_pay`), habilitado por órgão em `org_config.configuration.penosidade_activation`:

- **Servidor efetivo:** usa o vencimento básico do cargo efetivo em Dados básicos.
- **Comissionado sem vínculo efetivo e requisitado de fora do PJU:** aplica, por analogia à regra de [Insalubridade](INSALUBRIDADE.md) prevista no art. 37, § 2º, da [Resolução CJF nº 4/2008](https://www.cjf.jus.br/publico/biblioteca/Res%20004-2008.pdf), o vencimento básico do último padrão do cargo de Analista Judiciário (referido na resolução como classe "C", padrão 15, correspondendo atualmente ao padrão **C13**). Para requisitado, usa-se o vencimento básico do cargo ou emprego de origem limitado ao C13; para exclusivo CJ, usa-se diretamente o C13.

O card oferece **Personalizar cálculo** (`OccupationalBaseCustomizer`) para ajustar a composição da base (mantendo o vencimento selecionado por padrão e permitindo inclusão opcional de GAJ, FC/CJ, AQ, GAE/GAS, abono ou rubricas manuais).

Cada folha aceita um lançamento de penosidade (`hardship`), sem bloquear o acúmulo com [insalubridade](INSALUBRIDADE.md) ou [periculosidade](PERICULOSIDADE.md). Rubricas manuais identificadas como penosidade são sinalizadas para revisão para evitar duplicidade.

## Incidências e memória

Nos termos do art. 4º da Resolução CJF nº 954/2025, o Adicional de Atividade Penosa **não se incorpora aos proventos de aposentadoria ou disponibilidade e não serve de base de cálculo para a contribuição previdenciária (PSS)**. Para novos lançamentos, o painel **Ajustar tributação** já inicia o PSS selecionado em **Sem incidência** (`hardshipNoPssOption: true`).

A verba integra a base mensal do Imposto de Renda (art. 36 do [Decreto nº 9.580/2018](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm)). Em **Configurar Funpresp**, o participante efetivo pode marcar **Incluir na base da Funpresp** para somar o adicional integral à base mensal compartilhada (art. 16, § 1º, da [Lei nº 12.618/2012](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12618.htm)). Para ocupante exclusivamente de cargo em comissão (`exclusive_cj`), o INSS é apurado na base mensal do cargo em comissão; para requisitado vinculado ao RGPS, o servidor confirma que o desconto documentado da folha já considera a parcela.

O crédito entra na base mensal do [abate-teto](TETO_REMUNERATORIO.md) conforme art. 2º, I, da [Resolução CNJ nº 14/2006](https://atos.cnj.jus.br/atos/detalhar/178). **Ver detalhamento do cálculo**, holerite, PDF e Excel apresentam a penosidade em separado usando a memória do motor.

A personalização da base oferece a [seleção individual de GAACTA e das duas licenças compensatórias para simulação](GAACTA_E_LICENCA_COMPENSATORIA.md#uso-em-bases-personalizadas-de-créditos-eventuais).

O IR de cada verba da base pode ser retirado na simulação, conforme [IR por verba da base](HORAS_EXTRAS.md#ir-por-verba-da-base).
