# Serviço extraordinário

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e os módulos relacionados quando a mudança os afetar.

## Serviço Extraordinário (Horas Extras - Resolução STM nº 374/2025 e Resolução CJF nº 4/2008)

1. O valor da hora extraordinária é apurado dividindo-se a remuneração mensal pelo divisor correspondente à jornada de trabalho semanal do servidor, excluídos o adicional de 1/3 de férias e a gratificação natalina (art. 7º da Resolução STM nº 374/2025 e art. 46 da Resolução CJF nº 4/2008).
2. Divisores padrão: 175 para a jornada ordinária da JMU de 35h semanais (art. 7º, § 1º, I) e 200 para a jornada ordinária da JF de 40h semanais (art. 46, § 1º).
3. Jornadas especiais: 30h semanais aplicam divisor 150 (art. 7º, § 1º, II) e 20h semanais aplicam divisor 100 (art. 7º, § 1º, III). Para jornadas diversas, aplica-se a fórmula legal $(\text{Jornada Semanal} \div 6) \times 30$ (art. 7º, § 2º).
4. O divisor mensal é parametrizado e editável por instância (`OvertimeEntry.divisor`), garantindo isolamento entre cards e permitindo override direto pelo usuário.
5. No **MPU**, a jornada de trabalho e o serviço extraordinário seguem a [Portaria PGR/MPU nº 78/2019](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/e0800566-72cd-4ff5-b902-7605b34a72b9/content) (que revogou a Portaria PGR/MPU nº 707/2006): regra geral de 40h semanais com divisor 200 (7h diárias regulares + até 5h complementares de sobreaviso por semana), médicos com 20h/divisor 100, demais cargos da saúde com 30h/divisor 150, banco de horas ordinário de até 40h e banco de recesso na proporção 2:1 com fruição até 30 de novembro do ano seguinte ao início do plantão. A [Portaria PGR/MPU nº 121/2026](https://biblioteca.mpf.mp.br/server/api/core/bitstreams/d3ba89db-f194-455f-9c7f-c585a8ab431c/content) disciplina as ausências para consultas e exames a partir de `01/01/2027`.
6. Na JMU, o aviso de horas usa 30 por mês (art. 6º, caput, da Resolução STM nº 374/2025, na redação da Resolução STM nº 399/2026) e 50 no recesso, de 20/12 a 06/01 (art. 6º, § 3º). O limite não bloqueia: o Diretor-Geral pode autorizar mais horas (§ 1º).
   - **Cedido à JMU:** desde 09/2026, a base soma a remuneração do órgão de origem à FC ou aos 65% do CJ (art. 7º, § 5º, incluído pela nº 399). Quando a origem paga, o card pede o valor, sem férias e 13º, e ele entra só nessa base. Sem o valor, o cálculo fica pendente, salvo se a pessoa desmarcar a parcela ou informar o bruto documentado. Lançamento de exercício anterior segue o mês mais recente marcado. A regra vem de `org_capabilities.overtime.cededOriginBase` (`validFrom` e `reference`).
   - **Falta confirmar:** a norma não esclarece se a remuneração de origem entra quando o cedido recebe o CJ integral. Até a confirmação, o motor usa só o CJ. O início em 09/2026 segue a data de publicação; a cláusula de vigência da nº 399 não foi lida.
7. A memória de cálculo unitária informa os valores da Hora Normal (com identificação do divisor aplicado), Hora Extra (+50%) e Hora Extra (+100%) integrada organicamente ao Resumo Calculado (`PresetGrossSummary`) do card de Serviço Extraordinário, preservando o padrão visual e a consistência arquitetural do sistema.
8. No modo de cálculo por função substituída, as horas são remuneradas apenas quando o valor da função de destino supera o limite de substituição do card (`funcaoAtual`, acrescida da gratificação específica por padrão quando `descontarGratEspecifica !== false`), seguindo o mesmo critério do card de [Substituição de Função](SUBSTITUICAO_DE_FUNCAO.md). Quando GAE ou GAS estiver marcada na simulação, esse modo exibe alerta da vedação legal (Lei nº 11.416/2006, art. 16, § 2º para GAE; art. 17, § 2º, redação dada pela Lei nº 15.285/2025, para GAS) e habilita a opção por card para desmarcar o abatimento da gratificação nos casos de exceção legal. Destinos menores ou iguais não geram valor nesse modo e seus campos ficam desabilitados conforme a elegibilidade devolvida pelo motor. Entradas antigas inelegíveis, horas globais residuais e valores brutos manuais são ignorados nesse modo. Para HE pela função atual ou valor bruto documentado, usar o modo comum; servidor sem função pode usar a remuneração de função superior efetivamente substituída.
9. Os fatores de 50% e 100% sobre a hora normal vêm de `power_config.payroll_rules.overtime_multipliers` (`he50` e `he100`), e o órgão pode ajustá-los em `org_config`. Sem o cadastro, o cálculo da hora extra fica pendente.

## Composição da base

1. Cada card de HE permite selecionar a composição da base remuneratória, persistida em `OvertimeEntry.composicaoBase`. O motor devolve parcelas, valores, seleções e subtotal; a UI apenas exibe e coleta escolhas. Vencimento, GAJ, FC/CJ, AQ, gratificação específica e abono iniciam selecionados; créditos dinâmicos por ID iniciam desmarcados. A VPNI e o ATS são oferecidos pelas rubricas dos cards fixos da página [Vantagens pessoais](VANTAGENS_PESSOAIS.md); os campos legados VPNI — Lei, VPNI — Decisão e ATS não são oferecidos nem somados diretamente à base de HE. O abono utiliza o PSS mensal atual, inclusive rubricas contributivas, independentemente da seleção de HE e da função substituída. A seleção não altera as incidências das parcelas originais nem o critério de elegibilidade da substituição. Férias e gratificação natalina não são oferecidas na composição.
2. A personalização da base oferece a [seleção individual de GAACTA e das duas licenças compensatórias para simulação](GAACTA_E_LICENCA_COMPENSATORIA.md#uso-em-bases-personalizadas-de-créditos-eventuais).
3. Em horas extras, não exibir opção de incidência de PSS que não se aplica. **Personalizar cálculo** só escolhe as verbas da base; o tratamento tributário do lançamento fica apenas em **Ajustar tributação**, porque o valor pago é uma parcela única. Não oferecer IR ou previdência por verba da base. A mesma regra vale para adicional noturno, insalubridade, periculosidade e penosidade. O ajuste por verba existe só no 13º e nas férias, que não têm **Ajustar tributação**.
4. **Hora extra noturna (Lei nº 8.112/1990, art. 75, parágrafo único; Resolução CJF nº 4/2008, arts. 51, § 2º, e 52; Ato Normativo STM nº 683/2023, art. 10, redação do Ato Normativo nº 737/2024):** quando habilitada pela configuração do órgão (`adicional_noturno.apply_to_overtime`), o card oferece seção opcional para horas extras noturnas (22h–5h), aplicando hora reduzida de 52m30s (com frações) e acréscimo de 25% incidente **sobre** o valor da hora extraordinária (50% ou 100%), tanto no modo comum quanto no modo de substituição de função. Na JF (`block_for_commissioned: true`), se o servidor exercer FC ou CJ (art. 52 da Resolução CJF nº 4/2008) ou estiver no modo de substituição de função, é exibido aviso informativo sobre a vedação regulamentar, sem travar ou zerar a simulação das horas extras noturnas nem afetar as diurnas. Na JMU (`block_for_commissioned: false`), não há vedação expressa para ocupantes de FC ou CJ, realizando-se o cálculo sem aviso impeditivo. Consulte também [Adicional noturno](ADICIONAL_NOTURNO.md).

**Sem o cadastro:** jornadas, divisores e limite mensal vêm de `org_capabilities.overtime`, e o divisor também de `payroll_rules.overtime_month_hours`. Sem divisor cadastrado nem informado, o motor avisa que a verba está pendente. Sem limite cadastrado, a tela não mostra o aviso de excesso.

## Justiça do Trabalho

[Resolução CSJT nº 101/2012](https://juslaboris.tst.jus.br/handle/20.500.12178/22417): divisor 200 (art. 7º), 50% em dia útil e sábado e 100% em domingo, feriado e recesso. No TST e no CSJT, o [Ato Conjunto nº 63/2024](https://juslaboris.tst.jus.br/handle/20.500.12178/240215) usa 150 e 100 nas jornadas legais especiais de 30h e 20h. Quem ocupa CJ só recebe em sábado, domingo, feriado e recesso (art. 4º, § 2º): o card avisa e o motor não bloqueia. O limite é de 50 horas trabalhadas por semana (art. 8º). O simulador não controla esse limite.

## Justiça Eleitoral

[Resolução TSE nº 22.901/2008](https://www.tse.jus.br/legislacao/compilada/res/2008/resolucao-no-22-901-de-12-de-agosto-de-2008): divisor 200, ou 150 (30h com redução de salário e Odontologia) e 100 (Medicina); 50% em dia útil e sábado e 100% em domingo e feriado (art. 9º). O card avisa quando passa de 60 horas no mês (art. 4º). CJ e FC podem receber (art. 5º).

O pagamento só existe nos períodos do art. 2º. O card avisa, sem conferir a data (`org_capabilities.overtime.notice`). Nenhuma norma encontrada proíbe acumular com a GAACTA.

## TJDFT

[Portaria GPR nº 3.010/2022](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2022/portaria-gpr-3010-de-16-12-2022): divisor 200, ou 150 (Odontologia, Fisioterapia e Assistência Social) e 100 (Medicina); 50% em dia útil e sábado e 100% em domingo e feriado (art. 8º). O card avisa quando passa de 44 horas no mês (art. 3º, II).

**Recesso** (Portaria Conjunta nº 75/2026, art. 14): divisor 175 para quem não tem FC nem CJ e 200 para quem tem, com 100%. A pessoa escolhe a jornada "Recesso forense" em Personalizar cálculo. O motor não confere a data. As horas do recesso ficam fora do limite mensal (art. 16). O cedido usa a remuneração de origem (art. 14, § 4º), e o card avisa.

## STJ

[Resolução STJ nº 41/2012](https://bdjur.stj.jus.br/handle/2011/51747): divisor 175, 50% em dia útil e sábado e 100% em domingo e feriado (art. 13). O card avisa quando passa de 44 horas no mês (art. 9º) e lembra os outros limites, sem bloquear.

**Recesso, de 20/12 a 06/01.** É feriado pelo Regimento Interno (art. 81, § 2º, I). A pessoa lança as horas em 100%, dentro das 44 horas do mês. O card avisa que a compensação em dobro é a alternativa ([Portaria GDG nº 774/2012](https://bdjur.stj.jus.br/handle/2011/51589)) e que nenhum ato traz o percentual do recesso.

## STF

[IN nº 292/2024, consolidada](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/consolidado/3328): divisor 200, 50% de segunda a sábado e 100% em domingo, feriado e recesso (art. 11). Medicina usa o divisor 100; Odontologia, Fisioterapia e Assistência Social, o 150. São até 2 horas em dia útil e 9 em fim de semana ou feriado (art. 3º). Não há limite mensal. O card avisa, sem bloquear.

**Recesso.** Paga 100% desde 19/12/2025 ([IN nº 328/2025](https://digital.stf.jus.br/publico/publicacao/802446)). Antes, pagava 50% de segunda a sábado. A pessoa lança as horas no percentual certo.

**Diária.** Não se paga hora extra junto com diária (art. 10): só aviso.
