# Periculosidade

As regras comuns estão em [PROJECT_RULES.md](../../../PROJECT_RULES.md).

## Folha mensal

O recorte inicial abrange a folha mensal integral de servidores efetivos da JMU, da CJF, do TJDFT, do STJ, do STF e do **MPU**, com cobertura a partir de 02/2025 e habilitação por órgão. A inclusão do card lança o adicional na competência da folha. A cobertura do simulador é distinta dos efeitos legais gerais da Lei nº 8.270/1991, da Resolução CJF nº 4/2008 e da [Resolução CNMP nº 10/2006](https://www.cnmp.mp.br/atos-e-normas/norma/317/) (art. 4º). Apuração proporcional, retroativos, vínculos externos e cargos em comissão sem vínculo exigem apuração própria.

O motor aplica 10% sobre o vencimento do cargo efetivo em Dados básicos, conforme o art. 12, II e § 3º, da [Lei nº 8.270/1991](https://www.planalto.gov.br/ccivil_03/leis/l8270.htm). O percentual e as fontes vêm de `global_config.periculosidade_pay` por competência e a referência de teto vem de `power_config.occupational_ceiling` (ou `pju_occupational_ceiling`). A chave `periculosidade_activation` em `org_config.configuration` habilita o card. Sem habilitação, vencimento ou regra válida, o motor mantém a apuração pendente.

Cada folha aceita um lançamento. Se houver periculosidade e [insalubridade](INSALUBRIDADE.md) na mesma competência de origem, o servidor precisa manter apenas o adicional escolhido, conforme o art. 68, § 1º, da [Lei nº 8.112/1990](https://www.planalto.gov.br/ccivil_03/leis/l8112cons.htm). No MPU, a simulação também fica pendente se for combinada com irradiação ionizante ou raios X e `inaccumulableOccupationalModalities` estiver ativo. O motor também sinaliza rubricas manuais identificadas como insalubridade, periculosidade, irradiação ionizante ou raios X para revisão.

## Com GAE ou GAS

Quem marca GAE ou GAS com periculosidade vê um alerta nos dois cards (`DangerPayCumulationNotice`). O alerta não bloqueia: o motor soma as duas verbas, por decisão do responsável pelo projeto em 29/12/2026. Rubrica manual de crédito com “periculosidade” no nome também conta, para alcançar os órgãos sem o card.

Pesquisa de 29/12/2026:

1. **GAS no Judiciário.** O CJF decidiu em 05/08/2019 que a GAS e a periculosidade recompensam “situações excepcionais semelhantes de labor” ([Processo nº 0000881-13.2019.4.90.8000](https://www.cjf.jus.br/cjf/noticias/2019/08-agosto/negado-adicional-de-periculosidade-para-servidores-das-areas-de-seguranca-e-transporte), que cita o PA 2016/00029-CJF). No STJ, a vedação é expressa ([Instrução Normativa STJ/GP nº 6/2026](https://bdjur.stj.jus.br/handle/2011/215018), art. 9º, § 4º).
2. **GAE.** Nenhuma vedação expressa encontrada. O Conselho Especial do TJDFT negou **insalubridade** a oficiais de justiça e registrou que a GAE já compensa a atividade externa ([PAD nº 01266/2014](https://www.tjdft.jus.br/consultas/jurisprudencia/jurisprudencia-em-temas/jurisprudencia-administrativa-interna/adicional-de-insalubridade-por-atuacao-no-sistema-penitenciario-2013-oficiais-de-justica), 28/11/2014). O motivo principal foi a falta de laudo. Por isso o alerta diz “pode ser vedada”.
3. **GAS no MPU.** Nenhuma norma encontrada na Lei nº 13.316/2016 nem na Portaria PGR/MPU nº 61/2016. O alerta cita a decisão do CJF como referência do Judiciário.
4. **Lei.** A Lei nº 11.416/2006 não trata do tema.
5. **Falta conferir.** Um agravo no STJ, vindo do Espírito Santo, discute a soma de GAS e periculosidade. Só o resumo foi lido ([Jusbrasil](https://www.jusbrasil.com.br/jurisprudencia/stj/1221845012)): o tribunal regional negou, e o resultado no STJ não aparece. Não entra no alerta.

## Incidências e memória

Para novos lançamentos, o painel **Ajustar tributação** inicia o PSS em **Sem incidência**. Ao abrir um lançamento anterior, o painel respeita a seleção salva.

A verba integra a base mensal de IR (art. 36 do [Decreto nº 9.580/2018](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm)). Em **Ajustar tributação**, o servidor confirma que não optou por incluir o adicional na base do PSS, conforme art. 4º, § 1º, VII e § 2º, I, da [Lei nº 10.887/2004](https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l10.887.htm). A inclusão na Funpresp depende de opção expressa, conforme art. 16, § 1º, da [Lei nº 12.618/2012](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12618.htm).

Em **Configurar Funpresp**, o participante pode marcar **Incluir na base da Funpresp** para somar o adicional integral à base mensal compartilhada, seguindo o mesmo layout simplificado da seção Funpresp no módulo de VPNI. Para participação vinculada, a verba compõe o limite elegível do salário de participação, que continua sendo o valor escolhido pelo participante. [Orientações da Funpresp-Jud](https://www.funprespjud.com.br/adesao/)

O crédito entra na base mensal do [piloto de abate-teto](TETO_REMUNERATORIO.md) conforme art. 2º, I, da [Resolução CNJ nº 14/2006](https://atos.cnj.jus.br/atos/detalhar/178). Excesso sem critério confirmado de distribuição e folha combinada com férias ou 13º permanecem pendentes. Holerite, PDF e Excel identificam a periculosidade em separado e usam a memória do motor.

A personalização da base oferece a [seleção individual de GAACTA e das duas licenças compensatórias para simulação](GAACTA_E_LICENCA_COMPENSATORIA.md#uso-em-bases-personalizadas-de-créditos-eventuais).

## TJDFT

[Portaria GPR nº 1.783/2014](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2014/portaria-gpr-1783-de-30-10-2014), art. 8º, II: 10% sobre o vencimento do cargo efetivo. O card fica ligado para servidor efetivo (`periculosidade_activation`).

## STJ

[Instrução Normativa STJ/GP nº 6/2026](https://bdjur.stj.jus.br/handle/2011/215018), art. 9º: 10% sobre o vencimento do cargo efetivo. Agente ou inspetor da polícia judicial recebe só a GAS (§ 4º). O card avisa e não bloqueia.

## STF

[IN nº 306/2024](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/ULUJoJIBMi2vwso7IQPE), art. 7º: 10% sobre o vencimento do cargo efetivo. Nenhuma vedação própria de somar com a GAS foi encontrada: o alerta diz “pode ser vedada” e cita a decisão do CJF (`org_capabilities.occupationalPay.gasCumulationUnsettledOrgan`). No trabalho híbrido, vale o mesmo aviso da [insalubridade](INSALUBRIDADE.md#stf).
