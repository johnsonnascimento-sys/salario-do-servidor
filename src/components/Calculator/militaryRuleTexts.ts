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

    return {
        decimo: '1ª parte: metade das parcelas permanentes do mês anterior. Acerto: 13º inteiro do ano, menos a 1ª parte, com previdência e imposto próprios.',
        ferias: 'Um terço da remuneração do mês em que as férias começam, proporcional aos dias. O imposto é calculado à parte.',
        jornada: `Informe os turnos extras${duty?.hours_per_shift ? ` (${duty.hours_per_shift} h)` : ''}. Sem SPPREV e sem CBPM; tributada no IRRF mensal ordinário (PUIL 022/TJSP), já integrado sem segundo desconto.`,
        delegada: 'Informe o valor por município/convênio ou selecione a tabela exclusiva da Capital paulista. Ausência de retenção não presume isenção.',
        representacao: 'Separa função atual, diferença e décimos incorporados (GRI até nov/2019). Sempre excluída da CBPM. MPSP pela tabela desde 08/2026; outros órgãos do Estado, por valor informado. A GAM da Prefeitura não é calculada desde 11/2026, porque falta a tabela (P-03).',
        aulas_pm: `Base PM 13 (Capitão)${teaching ? `, limite de ${teaching.max_weekly_class_hours} h/a por semana (sem teto mensal)` : ''}. Sem RETP, ATS ou sexta-parte.`,
        bancas_pm: `Exige designação pelo Comandante-Geral${teaching ? ` e limite de ${teaching.max_designation_exam_hours} h/a por designação` : ''}. Entra no IRRF do mês (Lei nº 7.713/1988, art. 3º, § 4º), sem quinquênio nem sexta-parte (Decreto nº 38.542/1994, art. 4º). As demais incidências estão a confirmar (P-04).`,
        comissoes_pm: 'Exige designação pelo Comandante-Geral e impede duplicação das mesmas horas com bancas. Entra no IRRF do mês (Lei nº 7.713/1988, art. 3º, § 4º), sem quinquênio nem sexta-parte (Decreto nº 38.542/1994, art. 4º). As demais incidências estão a confirmar (P-04).',
        br: `${bonusQuotas}Tributável no IRRF (PUIL 015/TJSP), sem SPPREV.`,
        diaria_viagem: `Decreto nº 48.292/2003: ${travelRule}. Capitais do art. 3º, II: São Paulo, Rio de Janeiro, Recife, Belo Horizonte, Porto Alegre, Belém, Fortaleza e Salvador.`,
        substituicao: 'Decreto nº 39.169/1994: diferença de padrão, RETP e tempo de serviço, por dia, quando o substituído é Capitão ou superior. Se a função puder ser de mais de um posto, vale o menor (art. 6º). Entra no IRRF e na CBPM.',
        ajuda_custo: `Decreto nº 39.168/1994: ${relocationRule}Oficial recebe só uma por ano. Sem previdência e CBPM.`,
        licenca_premio: `Decreto nº 52.031/2007: uma parcela${leave ? ` de ${leave.days} dias` : ''} por ano, igual à remuneração do mês do aniversário, se o Comando deferir. É indenização, sem IRRF (Súmula 136 do STJ), previdência e CBPM.`,
        jeton: `Decreto-Lei nº 162/1969, art. 2º, e LC nº 1.080/2008, art. 43: UBV × coeficiente do grupo, por sessão${session ? `, até ${session.max_monthly_sessions} por mês` : ''}. O ato do órgão diz o grupo. Entra no IRRF do mês; as demais incidências estão a confirmar.`,
        abono_permanencia: 'A lei estadual (LC nº 1.354/2020, art. 28) não cita o militar, e o Estado costuma negar o pedido. Por isso, o valor só entra com decisão judicial ou ato de concessão. Entra no IRRF e, pelo entendimento do TJSP, na base do 13º, do terço e da licença-prêmio em dinheiro.',
        viagem_internacional: 'Não há tabela pública para o exterior. Informe o valor recebido em reais. É tratado como indenização, sem IRRF, previdência e CBPM.',
        reserva_designada: `Decreto nº 69.059/2024, art. 7º: ${reserveRule}, por dia de 8 horas. Entra no IRRF do mês, sem previdência, CBPM e 13º. Depois de 12 meses, há férias com 1/3${reserve ? ` sobre ${reserve.vacation_days} diárias` : ''}.`,
        pensao: 'Percentual sobre a base escolhida em “Personalizar cálculo”, ou valor fixo. Lei nº 9.250/1995, art. 4º, II: reduz a base do IRRF mensal quando há decisão judicial, acordo homologado ou escritura pública. Se o desconto simplificado for mais vantajoso, ele é o aplicado.',
        outros: 'Desconto consolidado vindo de holerite salvo anteriormente. Ele não reduz o Imposto de Renda.',
    };
}
