import type { CourtConfig } from '../../../../types';
import type { MilitaryBenefitAccumulationMemory } from '../../../../types/militaryInactive';
import type { MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { resolveMonth } from '../../../config/monthlyRule';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { requireRule } from './militaryRules';

export interface BenefitAccumulationPlan {
    memory: Omit<MilitaryBenefitAccumulationMemory, 'otherContributionBase'>;
    limitCents: number;
    limitHereCents: number;
    otherEffectiveCents: number;
    pending: string[];
}

const otherBenefitCents = (params: IAgencyCalculationParams) => {
    const amount = Number(params.militaryInactive?.accumulation?.otherBenefit ?? 0);
    if (!Number.isFinite(amount) || amount < 0) throw new Error('Informe um valor válido para o outro benefício.');
    return roundHalfUpToCents(amount);
};

/** Parte mantida do benefício menor, por faixas do salário mínimo (EC nº 103/2019, art. 24, § 2º). */
export function reduceBenefitCents(cents: number, minimumWageCents: number, bands: { above: number; rate: number }[]) {
    const ordered = [...bands].sort((a, b) => a.above - b.above);
    const items = ordered.map((band, index) => {
        const from = roundHalfUpToCents(mulDecimal(divDecimal(minimumWageCents, 100), band.above));
        const next = ordered[index + 1];
        const to = next ? roundHalfUpToCents(mulDecimal(divDecimal(minimumWageCents, 100), next.above)) : Infinity;
        const slice = Math.max(0, Math.min(cents, to) - from);
        const percent = `${Math.round(band.rate * 100)}%`;
        return {
            label: next ? `${percent} entre ${band.above} e ${next.above} salários mínimos` : `${percent} acima de ${band.above} salários mínimos`,
            cents: roundHalfUpToCents(mulDecimal(divDecimal(slice, 100), band.rate)),
        };
    }).filter(item => item.cents > 0);
    return { cents: sumClosedCents(items.map(item => item.cents)), items };
}

/** Redutor pedido pela pessoa; `undefined` quando não se aplica ou falta o outro benefício. */
function resolveReduction(params: IAgencyCalculationParams, rules: MilitaryPayrollRules, config: CourtConfig, competence: string) {
    const inputs = params.militaryInactive;
    const settings = rules.benefit_accumulation;
    const otherCents = otherBenefitCents(params);
    const reducible = settings?.reducible_statuses.some(status => status === inputs?.functionalStatus);
    if (!settings || !reducible || !inputs?.accumulation?.reduce || otherCents === 0) return undefined;
    const ownCents = roundHalfUpToCents(Number(inputs.benefitAmount) || 0);
    const rule = requireRule(settings.versions, competence, settings.label);
    const wage = resolveMonth(config.minimumWage?.versions, competence);
    if (!wage) throw new Error(`${settings.label}: o salário mínimo de ${competence.slice(0, 4)} ainda não está cadastrado, e o redutor depende dele.`);
    // O benefício mais vantajoso é pago inteiro; no empate, este.
    const target = ownCents < otherCents ? 'este' as const : 'outro' as const;
    const before = target === 'este' ? ownCents : otherCents;
    const reduced = reduceBenefitCents(before, roundHalfUpToCents(wage.amount), rule.bands);
    return { target, before, after: reduced.cents, items: reduced.items, wage };
}

/** Quota ou proventos informados, já com o redutor quando ele recai neste benefício. */
export function effectiveBenefitCents(params: IAgencyCalculationParams, rules: MilitaryPayrollRules, config: CourtConfig, competence: string): number {
    const reduction = resolveReduction(params, rules, config, competence);
    return reduction?.target === 'este' ? reduction.after : roundHalfUpToCents(Number(params.militaryInactive?.benefitAmount) || 0);
}

/** Quem acumula benefícios tem um só limite sem contribuição (LC nº 1.013/2007, art. 8º, parágrafo único). */
export function resolveBenefitAccumulation(
    params: IAgencyCalculationParams, rules: MilitaryPayrollRules, config: CourtConfig, competence: string, limitCents: number, informed: boolean,
): BenefitAccumulationPlan | undefined {
    const inputs = params.militaryInactive?.accumulation;
    const settings = rules.benefit_accumulation;
    if (!inputs) return undefined;
    if (!settings) throw new Error('Acumulação de benefícios não disponível para esta folha.');
    const { label } = settings;
    if (inputs.reduce && !settings.reducible_statuses.some(status => status === params.militaryInactive?.functionalStatus)) {
        throw new Error(`${label}: o redutor só é calculado sobre a pensão.`);
    }
    const otherCents = otherBenefitCents(params);
    const rule = requireRule(settings.versions, competence, label);
    const reduction = informed ? resolveReduction(params, rules, config, competence) : undefined;
    const otherEffectiveCents = reduction?.target === 'outro' ? reduction.after : otherCents;
    const placement = inputs.limitPlacement ?? 'aqui';
    const limitHereCents = placement === 'outro' ? Math.max(0, limitCents - otherEffectiveCents) : limitCents;
    return {
        limitCents,
        limitHereCents,
        otherEffectiveCents,
        memory: {
            label,
            otherBenefit: centsToCurrency(otherCents),
            otherEffective: centsToCurrency(otherEffectiveCents),
            ...(reduction ? {
                reduction: {
                    target: reduction.target, before: centsToCurrency(reduction.before), after: centsToCurrency(reduction.after),
                    bands: reduction.items.map(item => ({ label: item.label, amount: centsToCurrency(item.cents) })), minimumWage: reduction.wage.amount,
                },
                minimumWageSource: reduction.wage.source,
            } : {}),
            limitPlacement: placement,
            limitHere: centsToCurrency(limitHereCents),
            source: rule.source,
            reducerSource: rule.reducer_source,
        },
        pending: otherCents === 0
            ? [`${label}: informe o valor bruto do outro benefício. Sem ele, a conta considera só este.`]
            : [
                `${label}: o limite sem previdência vale uma vez só para a soma dos benefícios, e a norma não diz em qual contracheque. Usei primeiro ${placement === 'aqui' ? 'neste' : 'no outro'}. Se o outro benefício é do INSS, confira se ele entra nessa soma.`,
                ...(reduction ? [`${label}: mantive inteira a parte até 1 salário mínimo, porque o art. 24, § 2º, só reduz o que passa dele. Direito aos dois benefícios adquirido até 13/11/2019 não tem redutor (§ 4º).`] : []),
            ],
    };
}

/** Completa a memória com a base que sobra para o outro benefício. */
export const describeAccumulation = (plan: BenefitAccumulationPlan, contributionCents: number): MilitaryBenefitAccumulationMemory => {
    const shared = Math.max(0, contributionCents + plan.otherEffectiveCents - plan.limitCents);
    const here = Math.max(0, contributionCents - plan.limitHereCents);
    return { ...plan.memory, otherContributionBase: centsToCurrency(Math.max(0, shared - here)) };
};
