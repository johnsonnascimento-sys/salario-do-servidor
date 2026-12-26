import type { CourtConfig } from '../../../../types';
import type { MilitaryHazardDegree, MilitaryPayrollMemory, MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { getPeriodData, resolveSecondaryGratificationForParams } from './baseCalculations';
import { effectiveBenefitCents } from './militaryAccumulation';
import { calculateMilitaryRepresentations, type RepresentationCalculationResult } from './militaryRepresentation';
import { hazardShareCents, inactiveStatusOf, isBenefitInformed } from './militaryInactive';
import { requireRule } from './militaryRules';
import { calculateMilitaryServiceTime } from './militaryServiceTime';

const HAZARD_DEGREE_LABELS: Record<MilitaryHazardDegree, string> = {
    none: 'Não concedida',
    minimo: 'Grau mínimo',
    medio: 'Grau médio',
    maximo: 'Grau máximo',
};

function resolveHazardAmount(
    params: IAgencyCalculationParams,
    rules: MilitaryPayrollRules,
    hazardRule: NonNullable<MilitaryPayrollRules['hazard_pay']['versions'][number]>,
): { degree: MilitaryHazardDegree; degreeLabel: string; cents: number } {
    const explicitDegree = params.militaryHazardDegree;
    if (explicitDegree === 'none') return { degree: 'none', degreeLabel: HAZARD_DEGREE_LABELS.none, cents: 0 };
    if (explicitDegree) {
        const value = hazardRule.degrees?.[explicitDegree] ?? (explicitDegree === 'maximo' ? hazardRule.amount : undefined);
        if (value === undefined || !Number.isFinite(value)) throw new Error(`${rules.hazard_pay.label}: grau "${explicitDegree}" não cadastrado para a competência.`);
        return { degree: explicitDegree, degreeLabel: HAZARD_DEGREE_LABELS[explicitDegree], cents: roundHalfUpToCents(value) };
    }
    if (!(params.militaryHazardPay ?? rules.hazard_pay.default_enabled)) return { degree: 'none', degreeLabel: HAZARD_DEGREE_LABELS.none, cents: 0 };
    const defaultDegree: Exclude<MilitaryHazardDegree, 'none'> = hazardRule.default_degree && hazardRule.default_degree !== 'none' ? hazardRule.default_degree : 'maximo';
    return { degree: defaultDegree, degreeLabel: HAZARD_DEGREE_LABELS[defaultDegree], cents: roundHalfUpToCents(hazardRule.degrees?.[defaultDegree] ?? hazardRule.amount) };
}

function calculateProLabore(params: IAgencyCalculationParams, rules: MilitaryPayrollRules, salaryCents: number) {
    if (!params.militaryFunction) return undefined;
    const config = rules.pro_labore;
    if (!config || !config.cargos.includes(params.cargo)) {
        throw new Error('Esta função não se aplica ao posto ou graduação informado.');
    }
    const rule = requireRule(config.versions, params.competencia ?? '', config.label);
    const selected = rule.functions.find(item => item.code === params.militaryFunction);
    if (!selected) {
        throw new Error(`${config.label}: função "${params.militaryFunction}" não prevista no art. 6º da LC nº 731/1993 para esta competência.`);
    }
    const amountCents = roundHalfUpToCents(mulDecimal(divDecimal(salaryCents, 100), selected.rate));
    const pensionIncluded = params.militaryProLaboreInPension ?? config.pension_contribution_default ?? true;
    const pensionPremise = pensionIncluded
        ? 'Incluído na base da SPPREV (premissa condicional: regime/opção/incorporabilidade).'
        : 'Excluído da base da SPPREV (premissa condicional: parcela não incorporável/sem opção contributiva).';
    return {
        amountCents,
        memory: {
            label: config.label,
            functionCode: selected.code,
            functionLabel: selected.label,
            rate: selected.rate,
            amount: centsToCurrency(amountCents),
            pensionIncluded,
            pensionPremise,
            source: rule.source,
        },
    };
}

export interface MilitaryFixedRemuneration {
    /** Nome da parcela principal quando ela é um valor informado (proventos ou quota). */
    informedLabel?: string;
    salaryCents: number;
    gratificationCents: number;
    gratification: ReturnType<typeof resolveSecondaryGratificationForParams>;
    hazard: ReturnType<typeof resolveHazardAmount>;
    hazardSource: string;
    proLabore: ReturnType<typeof calculateProLabore>;
    proLaboreCents: number;
    representation?: RepresentationCalculationResult;
    serviceTime: MilitaryPayrollMemory['serviceTime'];
    atsCents: number;
    sixthCents: number;
    /** Padrão, RETP, pro labore, insalubridade, quinquênio e sexta-parte. */
    grossCents: number;
}

/** Parcelas fixas de um mês, pela tabela e pelas regras da competência dos parâmetros. */
export function calculateMilitaryFixedRemuneration(
    params: IAgencyCalculationParams,
    rules: MilitaryPayrollRules,
    config: CourtConfig,
): MilitaryFixedRemuneration {
    const competence = params.competencia ?? '';
    const hazardRule = requireRule(rules.hazard_pay.versions, competence, rules.hazard_pay.label);
    const status = inactiveStatusOf(rules, params.militaryInactive);
    if (status && isBenefitInformed(status, params.militaryInactive)) {
        // Valor único já concedido: não se recompõe padrão, RETP nem tempo de serviço.
        const amountCents = effectiveBenefitCents(params, rules, config, competence);
        const { model } = resolveSecondaryGratificationForParams(params, 0, config);
        return {
            informedLabel: status.benefit_label,
            salaryCents: amountCents,
            gratificationCents: 0,
            gratification: { amount: 0, model: { ...model, baseLabel: status.benefit_label } },
            hazard: { degree: 'none', degreeLabel: HAZARD_DEGREE_LABELS.none, cents: 0 },
            hazardSource: hazardRule.source,
            proLabore: undefined,
            proLaboreCents: 0,
            serviceTime: undefined,
            atsCents: 0,
            sixthCents: 0,
            grossCents: amountCents,
        };
    }
    const salary = getPeriodData(params.periodo, config).salario[params.cargo]?.[params.padrao];
    if (!salary || !Number.isFinite(salary)) throw new Error('Padrão não cadastrado para o posto ou graduação.');
    const gratification = resolveSecondaryGratificationForParams(params, salary, config);
    const salaryCents = roundHalfUpToCents(salary);
    const gratificationCents = roundHalfUpToCents(gratification.amount);
    const fullHazard = resolveHazardAmount(params, rules, hazardRule);
    const hazard = { ...fullHazard, cents: hazardShareCents(fullHazard.cents, params, rules, competence) };
    const proLabore = calculateProLabore(params, rules, salaryCents);
    const proLaboreCents = proLabore?.amountCents ?? 0;
    const fixedCents = sumClosedCents([salaryCents, gratificationCents, proLaboreCents]);
    // Representação antes dos temporais: só os décimos incorporados compõem ATS e sexta-parte.
    const representation = calculateMilitaryRepresentations(params.militaryRepresentations, rules, competence, params.padrao);
    const serviceTime = calculateMilitaryServiceTime(
        params,
        rules,
        fixedCents,
        hazard.cents,
        representation?.incorporatedForTemporalsCents ?? 0,
    );
    const atsCents = roundHalfUpToCents(serviceTime?.amount ?? 0);
    const sixthCents = roundHalfUpToCents(serviceTime?.sixthAmount ?? 0);
    return {
        salaryCents,
        gratificationCents,
        gratification,
        hazard,
        hazardSource: hazardRule.source,
        proLabore,
        proLaboreCents,
        representation,
        serviceTime,
        atsCents,
        sixthCents,
        grossCents: sumClosedCents([fixedCents, hazard.cents, atsCents, sixthCents]),
    };
}
