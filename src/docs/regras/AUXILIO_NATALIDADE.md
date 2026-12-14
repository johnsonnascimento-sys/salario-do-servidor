# Auxílio-Natalidade

As regras comuns estão em [PROJECT_RULES.md](../../../PROJECT_RULES.md).

## Fundamento normativo e escopo

O módulo implementa o **Auxílio-Natalidade** de forma 100% data-driven, habilitado para a **JMU** e para a **Justiça Federal (CJF e TRFs)**:

- **JMU:** **Ato Normativo STM nº 613, de 3 de fevereiro de 2023** (publicado no BJM nº 05, de 10/02/2023, art. 17 e §§ 1º a 4º), e **art. 196 da Lei nº 8.112/1990**.
- **CJF e Justiça Federal de 1º e 2º graus:** **Resolução CJF nº 2, de 20 de fevereiro de 2008**, art. 5º e § 1º (com redação dada pela **Resolução CJF nº 542, de 2 de maio de 2019**).

A base monetária é mantida na regra global `global_config.federal_min_basic_salary_reference` (**menor vencimento básico da Administração Pública Federal**), com histórico versionado e validação administrativa equivalente à de `federal_max_basic_salary_reference` (GECC):

- **01/05/2023 a 31/03/2026:** **R$ 718,58** — Portaria SGPRT/MGI nº 2.100, de 10/05/2023 (DOU de 11/05/2023).
- **A partir de 01/04/2026:** **R$ 718,58** — Portaria SGP/MGI nº 3.887, de 06/05/2026 (DOU de 08/05/2026, arts. 2º e 4º).

## Entradas e comportamento na calculadora

- Disponível na etapa **Créditos Eventuais** (categoria *Indenizações e viagens*) quando `org_config.configuration.birth_allowance_rules.enabled === true`.
- Ao adicionar o card **Auxílio-Natalidade**, o contador de nascituros/adotandos inicia em **1** (mínimo **1**), com botões **−** e **+** e campo numérico inteiro no padrão visual de *Dependentes para IR*. Para excluir o auxílio da simulação, remove-se o card.
- A seleção do valor de referência considera a **competência da folha** selecionada. Como o art. 17, § 1º, estabelece que o valor oficial é o vigente na data de nascimento ou adoção do(a) filho(a), o simulador exibe aviso informativo sobre essa regra.
- Para o perfil **Cargo em Comissão sem vínculo efetivo**, o cálculo é liberado para fins de simulação com aviso normativo explícito informando que, nos termos do art. 17 do Ato Normativo STM nº 613/2023 (e art. 185 da Lei nº 8.112/1990), o benefício é devido apenas a servidor(a) titular de cargo efetivo (ativo ou aposentado).

## Fórmula e incidências

- **Fórmula (art. 17, caput e § 2º):**
  - 1 nascituro: `100%` do menor vencimento básico federal.
  - Parto ou adoção múltipla (`n >= 2`): acréscimo de `50%` (`additionalChildPercent`) por nascituro excedente:
    `valor = arredondar(menor_vencimento × (1 + (50 / 100) × (n - 1)))`
  - Exemplos com base R$ 718,58: 1 = R$ 718,58; 2 = R$ 1.077,87; 3 = R$ 1.437,16.
- **Incidências:** isento de Imposto de Renda (`ir: false`), sem contribuição previdenciária (`pss: false`), sem Funpresp (`funpresp: false`) e excluído do teto remuneratório constitucional (`ceiling: false`).
- **Pendência bloqueante:** caso a competência da folha não possua vigência única e confirmada em `birth_allowance_rules` ou em `federal_min_basic_salary_reference` (por exemplo, competências anteriores a 05/2023), o motor retorna `status: 'pending'` e impede resultado definitivo, salvamento e exportação.
