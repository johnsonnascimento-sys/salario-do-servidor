import { formatPercent, resolveResultsBonusRule } from '../../services/agency/engine/modules/militaryRules';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { MilitaryPayrollRules, MilitaryResultsBonusInput, MilitaryTeachingLevel } from '../../types/militaryPayroll';
import type { MilitaryEventId } from './militarySections';

/**
 * Textos das telas militares que citam números: percentuais, unidades e limites vêm da configuração da
 * competência. Sem regra para o mês, o texto sai sem o número.
 */
const decimal = (value: number, minimumFractionDigits = 0) => value.toLocaleString('pt-BR', { minimumFractionDigits });

const TEACHING_LEVELS: Array<[MilitaryTeachingLevel, string]> = [
    ['csp', 'CSP'], ['cao', 'CAO'], ['cfo', 'CFO'], ['cfs', 'CFS/CAS'], ['cfsd', 'CFSD'],
];

export function teachingLevelOptions(rules: MilitaryPayrollRules, competence: string) {
    const levels = resolveMonth(rules.teaching_and_exams?.versions, competence)?.levels;
    return TEACHING_LEVELS.map(([value, name]) => ({
        value, label: levels?.[value] ? `${name} (${formatPercent(levels[value].rate, 1)})` : name,
    }));
}

/**
 * Cota nova de BR, com o exercício e a cota padrão do ato do mês; fora da vigência, os do ato mais recente.
 * Na projeção, o exercício sugerido avança os anos passados desde o início do ato.
 */
export function newResultsBonus(rules: MilitaryPayrollRules, competence: string, id: string): MilitaryResultsBonusInput {
    const versions = rules.results_bonus?.versions;
    const resolved = resolveResultsBonusRule(rules.results_bonus, competence);
    const rule = resolved?.rule ?? [...(versions ?? [])].sort((a, b) => b.valid_from.localeCompare(a.valid_from))[0];
    const yearsAhead = resolved?.projected ? Number(competence.slice(0, 4)) - Number(resolved.rule.valid_from.slice(0, 4)) : 0;
    return { id, evaluatedYear: rule ? rule.evaluated_year + yearsAhead : 0, bimester: 1, mode: 'ubvs', informedUbvs: rule?.standard_bimester_ubv ?? 0, effectiveDaysRatio: 1 };
}

const travelUfesps = (values: Record<string, number>) => [...new Set(Object.values(values))].sort((a, b) => b - a).join('/');

/** Descrições do catálogo de lançamentos. */
export function militaryEventDescriptions(rules: MilitaryPayrollRules, competence: string) {
    const duty = resolveMonth(rules.duty_shift?.versions, competence);
    const teaching = resolveMonth(rules.teaching_and_exams?.versions, competence);
    const resolved = resolveResultsBonusRule(rules.results_bonus, competence);
    const bonus = resolved?.rule;
    const travel = resolveMonth(rules.travel_dailies?.versions, competence);
    const leave = resolveMonth(rules.leave_cash?.versions, competence);
    return {
        jornada: `Turnos extras${duty?.hours_per_shift ? ` (${duty.hours_per_shift} h)` : ''} sem SPPREV/CBPM, com IRRF mensal ordinário (PUIL 022/TJSP).`,
        aulas_pm: `Honorários de docência (PM 13${teaching ? `, limite semanal de ${teaching.max_weekly_class_hours} h/a` : ''}).`,
        br: bonus
            ? `Bonificação por Resultados (${resolved.projected ? 'projeção com o ato do ' : ''}exercício ${bonus.evaluated_year}, cotas de ${bonus.standard_bimester_ubv}/${bonus.additional_bimester_ubv} UBVs; IRRF PUIL 015/TJSP).`
            : 'Bonificação por Resultados (IRRF PUIL 015/TJSP).',
        diaria_viagem: `Viagens nacionais (Dec. nº 48.292/2003 — ${travel ? `${travelUfesps(travel.ufesp_by_padrao)} UFESPs, ` : ''}faixas e tetos mensais).`,
        licenca_premio: `${leave ? `${leave.days} dias por ano convertidos` : 'Conversão'} em dinheiro, no mês do aniversário.`,
    };
}

/** Explicação de cada lançamento. */
export function militaryEventHelp(rules: MilitaryPayrollRules, competence: string): Record<MilitaryEventId, string> {
    const duty = resolveMonth(rules.duty_shift?.versions, competence);
    const teaching = resolveMonth(rules.teaching_and_exams?.versions, competence);
    const resolved = resolveResultsBonusRule(rules.results_bonus, competence);
    const bonus = resolved?.rule;
    const travel = resolveMonth(rules.travel_dailies?.versions, competence);
    const relocation = resolveMonth(rules.relocation_allowance?.versions, competence);
    const leave = resolveMonth(rules.leave_cash?.versions, competence);
    const session = resolveMonth(rules.session_fee?.versions, competence);
    const reserve = resolveMonth(rules.reserve_designation?.versions, competence);

    const bonusQuotas = bonus
        ? `${resolved.projected ? 'Sem ato para o mês: projeção com as regras do exercício' : 'Exercício'} ${bonus.evaluated_year}. Cotas de ${bonus.standard_bimester_ubv}/${bonus.additional_bimester_ubv} UBVs (teto anual ${bonus.standard_annual_ubv}/${bonus.additional_annual_ubv} UBVs). `
        : '';
    const travelRule = travel
        ? `${travelUfesps(travel.ufesp_by_padrao)} UFESPs, faixas de destino, frações de pernoite/regresso, teto de ${formatPercent(travel.max_monthly_ratio_without_auth)} (autorização) e ${formatPercent(travel.max_monthly_ratio_absolute)} (absoluto)`
        : 'faixas de destino, frações de pernoite/regresso e tetos mensais';
    const relocationRule = relocation
        ? `${formatPercent(relocation.rates.above)} do padrão acima de ${relocation.max_km} km, ${formatPercent(relocation.rates.between)} de ${relocation.min_km} a ${relocation.max_km} km e ${formatPercent(relocation.rates.below)} abaixo de ${relocation.min_km} km. Praça em estância por mais de ${relocation.resort.min_days - 1} dias: ${formatPercent(relocation.resort.rate)}. `
        : 'percentual do padrão pela distância, ou a da praça em estância. ';
    const reserveRule = reserve
        ? `diária de ${reserve.coefficients.map(item => `${decimal(item.coefficient, 1)} UBV (${item.label.toLowerCase()})`).join(' e ')}`
        : 'diária em UBV por quadro';

    const thirteenth = resolveMonth(rules.thirteenth?.versions, competence);
    const vacation = resolveMonth(rules.vacation?.versions, competence);
    const delegated = rules.delegated_activity;
    const substitution = resolveMonth(rules.substitution?.versions, competence);
    const lines = (...items: string[]) => items.join('\n');
    const advanceExcluded = [thirteenth?.advance_excludes_hazard && 'insalubridade', thirteenth?.advance_excludes_pro_labore && 'pro labore'].filter(Boolean).join(' e ');
    const extraRules = 'Entra no Imposto de Renda do mês (Lei nº 7.713/1988, art. 3º, § 4º), sem quinquênio, sexta-parte ou incorporação. O líquido fica marcado como não definitivo, porque as demais incidências não estão confirmadas.';
    const dejemUnits = duty?.units_by_cargo
        ? ` Cada turno vale ${decimal(duty.units_by_cargo.praca)} UFESPs para praças e ${decimal(duty.units_by_cargo.oficial)} UFESPs para oficiais${duty.max_shifts ? `, até ${duty.max_shifts} por mês` : ''}.`
        : '';
    const capital = delegated?.capital_sp;
    const delegatedRates = capital
        ? ` Na Capital, a hora vale ${decimal(capital.units_by_cargo.praca, 1)} UFESP para praças e ${decimal(capital.units_by_cargo.oficial, 1)} UFESP para oficiais, com acréscimo de ${formatPercent(capital.multipliers.noturna - 1)} no período noturno e ${formatPercent(capital.multipliers.estrategica - 1)} em região estratégica.`
        : '';
    const teachingRates = teaching?.levels
        ? ` Percentual por hora-aula: ${Object.entries(teaching.levels).map(([level, item]) => `${level.toUpperCase()} ${formatPercent(item.rate, 1)}`).join(', ')}.`
        : '';

    return {
        decimo: lines(
            `1ª parte: ${thirteenth?.advance_rate ? `${formatPercent(thirteenth.advance_rate)} ` : 'parte '}da remuneração permanente do mês anterior${advanceExcluded ? `, sem ${advanceExcluded}` : ''}, no mês de aniversário ou, por opção, nas férias. Acerto em dezembro: o 13º inteiro do ano menos a 1ª parte, com previdência e imposto próprios.`,
            `Contam as parcelas permanentes de dezembro e, para as variáveis previstas em lei, o maior valor entre a média do ano e o recebido em dezembro. Indenizações e o terço de férias ficam fora.${thirteenth?.full_month_min_days ? ` O mês conta a partir de ${thirteenth.full_month_min_days} dias.` : ''}`,
            'Normas: Lei Complementar nº 644/1989; Decreto nº 70.310/2025.',
        ),
        ferias: lines(
            `${vacation?.divisor === 3 ? 'Um terço' : 'Adicional'} sobre a remuneração do início do gozo, proporcional aos dias${vacation?.full_days ? ` (integral com ${vacation.full_days} dias)` : ''}. Não tem desconto previdenciário, e o imposto é calculado à parte.`,
            'Normas: Constituição Federal, art. 7º, XVII; Decreto nº 29.439/1988; Lei Complementar nº 1.013/2007, arts. 7º e 9º.',
        ),
        jornada: lines(
            `DEJEM: turno voluntário${duty?.hours_per_shift ? ` de ${duty.hours_per_shift} h` : ''} fora da escala, pago pelo Estado em UFESPs.${dejemUnits}`,
            'Não se incorpora, não gera reflexos e não sofre SPPREV nem CBPM. É tributada no IRRF mensal ordinário (PUIL 022/TJSP), já integrado sem segundo desconto. Não se acumula, no mesmo turno, com alimentação.',
            'Normas: Lei Complementar nº 1.227/2013; Lei nº 17.293/2020.',
        ),
        delegada: lines(
            `Serviço voluntário na folga, pago por prefeitura conveniada. Informe o valor por município ou use a tabela exclusiva da Capital paulista.${delegatedRates}`,
            `${delegated?.max_daily_hours && delegated.max_monthly_hours ? `Limite somado entre convênios: ${delegated.max_daily_hours} h por dia e ${delegated.max_monthly_hours} h por mês. ` : ''}Não se incorpora. O TJSP reconhece a incidência de Imposto de Renda; ausência de retenção não presume isenção.`,
            'Normas: Leis do Município de São Paulo nº 14.977/2009 e nº 18.038/2023; convênios municipais.',
        ),
        representacao: lines(
            'Paga em gabinetes, assessorias e funções de confiança, em UBV, com coeficientes que variam conforme o órgão. Separe a função atual, a diferença e os décimos já incorporados (GRI, até nov/2019).',
            'Sempre excluída da CBPM e sem reflexo no RETP. MPSP pela tabela desde 08/2026; outros órgãos do Estado, por valor informado. A Gratificação por Assistência Militar da Prefeitura de São Paulo não é calculada desde 11/2026, porque falta a tabela atualizada.',
            'Normas: Lei nº 10.261/1968, art. 135, III; Decreto nº 53.966/2009; Resolução nº 2.351/2026-PGJ; Emenda à Constituição Estadual nº 49/2020.',
        ),
        aulas_pm: lines(
            `Hora-aula calculada sobre o padrão de Capitão (PM 13), qualquer que seja o posto de quem leciona, conforme o nível do curso${teaching ? `, até ${teaching.max_weekly_class_hours} h/a por semana (sem teto mensal)` : ''}.${teachingRates}`,
            'Não entra em quinquênio nem sexta-parte e não sofre RETP. Entra no 13º pela regra das parcelas variáveis e sujeita-se ao teto.',
            'Normas: Lei Complementar nº 731/1993, art. 9º (redação da Lei Complementar nº 1.249/2014); Decretos nº 38.542/1994 e nº 50.083/2005.',
        ),
        bancas_pm: lines(
            `Honorários de banca examinadora. Exige designação pelo Comandante-Geral${teaching ? ` e limite de ${teaching.max_designation_exam_hours} h/a por designação` : ''}.`,
            extraRules,
            'Normas: Lei Complementar nº 731/1993, art. 9º; Decreto nº 38.542/1994, arts. 3º e 4º.',
        ),
        comissoes_pm: lines(
            'Honorários de comissão de elaboração, aplicação ou correção. Exige designação pelo Comandante-Geral, e as mesmas horas não contam também como banca.',
            extraRules,
            'Normas: Lei Complementar nº 731/1993, art. 9º; Decreto nº 38.542/1994, arts. 3º e 4º.',
        ),
        br: lines(
            `${bonusQuotas}Depende do cumprimento de metas${bonus?.min_participation_denominator ? ` e de participação em pelo menos ${bonus.min_participation_numerator}/${bonus.min_participation_denominator} do período avaliado` : ''}.`,
            'Não se incorpora e não tem desconto de SPPREV. É tributável no IRRF (PUIL 015/TJSP). Inativos, pensionistas e alunos em formação inicial não recebem.',
            'Normas: Lei Complementar nº 1.245/2014; Decreto nº 70.482/2026.',
        ),
        diaria_viagem: lines(
            'Indeniza pousada e alimentação fora do município-sede, em diligência, missão ou estudo.',
            `Valores e limites: ${travelRule}. Capitais do art. 3º, II: São Paulo, Rio de Janeiro, Recife, Belo Horizonte, Porto Alegre, Belém, Fortaleza e Salvador.`,
            'Sem Imposto de Renda e sem previdência. Não é devida quando a Administração fornece alojamento e alimentação.',
            'Normas: Lei Complementar nº 731/1993, art. 5º; Decreto nº 48.292/2003.',
        ),
        substituicao: lines(
            `Só é paga quando o substituído é Capitão ou de posto superior e exerce função prevista no quadro da unidade. Paga a diferença de padrão, RETP e tempo de serviço, por dia${substitution?.day_divisor ? ` (divisor ${substitution.day_divisor})` : ''}.`,
            'Se a função puder ser de mais de um posto, vale o menor (art. 6º). Entra no IRRF e na CBPM e conta na média do 13º.',
            'Normas: Lei Complementar nº 731/1993, art. 4º; Decreto nº 39.169/1994.',
        ),
        ajuda_custo: lines(
            'Indeniza mudança e instalação na movimentação por interesse do serviço; não é devida na transferência a pedido. Valor conforme a distância:',
            `${relocationRule}Oficial recebe só uma por ano. Sem previdência e CBPM.`,
            'Normas: Lei Complementar nº 731/1993, art. 5º; Decreto nº 39.168/1994.',
        ),
        licenca_premio: lines(
            `Conversão em dinheiro de uma parcela${leave ? ` de ${leave.days} dias` : ''} por ano, igual à remuneração do mês do aniversário, se o Comando deferir. É indenização, sem IRRF (Súmula 136 do STJ), previdência e CBPM.`,
            'Saldos não usufruídos têm sido indenizados pela Justiça na passagem para a inatividade.',
            'Normas: Lei Complementar nº 857/1999, art. 4º-A; Lei Complementar nº 989/2006; Decreto nº 52.031/2007.',
        ),
        jeton: lines(
            `Pago por sessão de órgão de deliberação coletiva: UBV × coeficiente do grupo${session ? `, até ${session.max_monthly_sessions} sessões por mês` : ''}. O ato do órgão diz o grupo.${session?.groups ? ` Coeficientes: ${session.groups.map(group => `${group.label} ${decimal(group.coefficient, 2)}`).join(', ')}.` : ''}`,
            'Entra no IRRF do mês; as demais incidências não estão confirmadas.',
            'Normas: Decreto-Lei nº 152/1969; Decreto-Lei nº 162/1969, art. 2º; Lei Complementar nº 1.080/2008, art. 43.',
        ),
        abono_permanencia: lines(
            'A lei estadual não cita o militar, e a via administrativa costuma negar. O TJSP reconhece o direito a quem completou os requisitos da reserva e permaneceu na ativa (Súmula 148). Por isso, o valor só entra com decisão judicial ou ato de concessão.',
            'Entra no IRRF (STJ, Tema 424) e, pelo entendimento do TJSP, na base do 13º, do terço e da licença-prêmio em dinheiro.',
            'Normas: Lei Complementar nº 1.354/2020, art. 28; TJSP, Súmula 148 e PUIL nº 0000132-75.2023.8.26.9015.',
        ),
        viagem_internacional: lines(
            'Não há tabela pública para o exterior: informe o valor recebido em reais. É tratado como indenização, sem IRRF, previdência e CBPM.',
            'Normas: o Decreto nº 48.292/2003 não rege essas viagens; o valor é fixado por ato da Casa Civil (execução pelo Decreto nº 53.980/2009).',
        ),
        reserva_designada: lines(
            `Quem volta ao serviço mantém os proventos e recebe ${reserveRule}, por dia de 8 horas.`,
            `Entra no IRRF do mês, sem previdência, CBPM e 13º. Depois de 12 meses ininterruptos, há férias com 1/3${reserve ? ` sobre ${reserve.vacation_days} diárias` : ''}.`,
            'Normas: Decreto-Lei nº 260/1970, art. 26-A; Lei nº 17.293/2020; Decreto nº 69.059/2024, art. 7º.',
        ),
        pensao: lines(
            'Percentual sobre a base escolhida em “Personalizar cálculo”, ou valor fixo, conforme a decisão ou o acordo.',
            'Reduz a base do IRRF mensal quando há decisão judicial, acordo homologado ou escritura pública. Se o desconto simplificado for mais vantajoso, ele é o aplicado.',
            'Normas: Lei nº 9.250/1995, art. 4º, II.',
        ),
        outros: lines(
            'Desconto consolidado vindo de holerite salvo anteriormente. Ele não reduz o Imposto de Renda.',
            'Para empréstimos, associações e seguros, prefira um desconto avulso, com nome próprio; a margem consignável tem cartão próprio.',
        ),
    };
}
