# Auxílio-Moradia

As regras comuns estão em [PROJECT_RULES.md](../../../PROJECT_RULES.md).

## Fundamento normativo e escopo

O módulo implementa o **Auxílio-Moradia** de forma 100% data-driven a partir de `power_config.housing_allowance_rules`, `org_config.configuration.housing_allowance_rules` e `org_capabilities.housingAllowance`, habilitado para o **MPU**:

- **Lei nº 8.112/1990, arts. 60-A a 60-E:** requisitos gerais de deslocamento, comprovação de despesa, teto de 25% do cargo em comissão ocupado e vedações de acumulação.
- **[Portaria PGR/MPU nº 653, de 18 de setembro de 2013, compilada](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/2c93e860-fd21-4164-a51d-8f648fde18eb/content):** disciplina o auxílio-moradia aos servidores do MPU ocupantes de cargos em comissão elegíveis (`CC-4` a `CC-7` e `CNE`).
- **[Portaria PGR/MPU nº 7, de 3 de fevereiro de 2025 (Anexo I)](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/d16c5694-6b24-43ad-a263-faba76793b02/content):** regulamenta o pagamento parcial do auxílio-moradia aos servidores do MPU em regime híbrido de trabalho.

## Entradas e comportamento na calculadora

- Disponível na etapa **Créditos Eventuais** (categoria *Indenizações e viagens*) quando `housingAllowance.enabled === true`.
- O usuário escolhe a modalidade (`Regime híbrido` ou `Regime presencial integral`), o cargo em comissão de referência (herdando o cargo de *Dados básicos* ou selecionando explicitamente `CC-4` a `CC-7` ou `CNE`), informa a despesa comprovada (aluguel ou nota fiscal de hospedagem), confirma a ausência de imóvel funcional/próprio e de acumulação com cônjuge/companheiro e, no regime híbrido, informa os **dias presenciais** e os **dias úteis no mês** (padrão em `housing_allowance_rules.versions[].defaultBusinessDays`, hoje `22`; sem esse cadastro nem valor informado, o cálculo fica pendente).
- Cargos fora do rol elegível (`CC-1` a `CC-3`, `FC-1` a `FC-3` ou ausência de cargo em comissão) resultam em `valor = R$ 0,00` com aviso informativo explícito.

## Fórmula e incidências

- **Base do teto (25%):** aplica `rateOnCommissionCargo` (`0,25`) sobre o **valor integral (100%)** do cargo em comissão vigente na competência (`commission_rules.versions[].cjIntegral`), nunca sobre o valor da opção de 65%. Respeita o piso mínimo legal configurado (`minimumGuaranteedCap = R$ 1.800,00`, art. 60-D, § 1º, da Lei nº 8.112/1990) na modalidade integral.
- **Modalidade integral:** `teto_mensal = max(valor_integral_cargo * 0,25, piso_minimo)`.
- **Modalidade híbrida (Anexo I da Portaria PGR/MPU nº 7/2025):**
  `teto_mensal = arredondar((dias_presenciais * (valor_integral_cargo * 0,25)) / dias_uteis_mes)`
- **Limite pelo comprovante:** `valor = arredondar(min(despesa_comprovada, teto_mensal))` quando confirmada a ausência de impedimentos legais (`semImovelOuAcumulacao = true`).
- **Pendência bloqueante:** caso `diasPresenciais > diasUteisMes`, `diasUteisMes < 1` ou a competência não possua regra/tabela vigente, o motor retorna `status: 'pending'` e impede resultado definitivo e exportação.
- **Incidências:** verba indenizatória isenta de IR (`ir: false`), sem contribuição previdenciária (`pss: false`, `funpresp: false`, sem INSS) e excluída do teto remuneratório constitucional (`ceiling: false`).
