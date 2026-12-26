import type { MilitaryInactiveInputs } from '../../../../types/militaryInactive';
import type { MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import type { MilitaryStandaloneBenefitMemory, MilitaryStandaloneBenefitsMemory } from '../../../../types/militaryStandaloneBenefits';
import { resolveMonth } from '../../../config/monthlyRule';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import type { MilitaryMonthComposition } from './militaryMonthComposition';

const money = (cents: number) => `R$ ${centsToCurrency(cents).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Os benefícios nascem do vínculo do próprio militar, e não da pensão. */
export const acceptsStandaloneBenefits = (rules: MilitaryPayrollRules, inputs?: Pick<MilitaryInactiveInputs, 'functionalStatus'>) =>
    Boolean(rules.standalone_benefits && !rules.standalone_benefits.excluded_statuses.includes(inputs?.functionalStatus ?? 'ativa'));

/** Auxílio-funeral, indenização em serviço e salário-família: estimativas à parte, sempre fora do líquido. */
export function calculateMilitaryStandaloneBenefits(
    params: IAgencyCalculationParams, rules: MilitaryPayrollRules, month: MilitaryMonthComposition,
): MilitaryStandaloneBenefitsMemory | undefined {
    const input = params.militaryStandaloneBenefits;
    const settings = rules.standalone_benefits;
    if (!input || !(input.funeral || input.indemnity || input.familyChildren)) return undefined;
    if (!settings || !acceptsStandaloneBenefits(rules, params.militaryInactive)) throw new Error('Benefícios avulsos não disponíveis para esta situação.');
    const { competence } = month;
    // Mês sem eventuais: as parcelas fixas, a representação e a compensação orgânica.
    const remunerationCents = sumClosedCents([month.fixed.grossCents, month.incorporatedCents, month.representationCents, month.organicCompensationCents]);
    const missing = (label: string) => `${label}: valor não cadastrado para ${competence.slice(0, 4)}.`;
    const items: MilitaryStandaloneBenefitMemory[] = [];

    if (input.funeral) {
        const { label, versions } = settings.funeral;
        const rule = resolveMonth(versions, competence);
        const months = rule && (input.funeral === 'servico' ? rule.in_service_months : rule.months);
        items.push({
            code: 'funeral', label,
            ...(months ? { amount: centsToCurrency(remunerationCents * months) } : {}),
            text: months
                ? `${months} ${months === 1 ? 'mês' : 'meses'} de ${money(remunerationCents)}, sem verbas eventuais.${input.funeral === 'servico' ? ' O segundo mês exige apuração da causa e alvará judicial.' : ' Pago por terceiro ou plano funerário depende de alvará judicial.'}`
                : missing(label),
            sources: rule ? [{ label: 'Norma', source: rule.source }] : [],
        });
    }

    if (input.indemnity) {
        const { label, versions } = settings.indemnity;
        const rule = resolveMonth(versions, competence);
        const { event, percent } = input.indemnity;
        const partial = event === 'invalidez_parcial';
        if (partial && percent !== undefined && !(percent >= 0 && percent <= 100)) throw new Error(`${label}: informe um percentual de 0 a 100.`);
        const insurance = Number(input.indemnity.insurancePaid ?? 0);
        if (!Number.isFinite(insurance) || insurance < 0) throw new Error(`${label}: informe um valor válido para o seguro.`);
        const known = rule && (!partial || Boolean(percent));
        const dueCents = known ? roundHalfUpToCents(mulDecimal(rule.amount, divDecimal(partial ? percent! : 100, 100))) : 0;
        const insuranceCents = roundHalfUpToCents(insurance);
        items.push({
            code: 'indemnity', label,
            ...(known ? { amount: centsToCurrency(Math.max(0, dueCents - insuranceCents)) } : {}),
            text: !rule ? missing(label) : !known ? 'Informe o grau de invalidez apurado para calcular.'
                : `${partial ? `${String(percent).replace('.', ',')}% de ` : ''}${money(roundHalfUpToCents(rule.amount))}${insuranceCents > 0 ? `, menos ${money(insuranceCents)} do seguro` : ''}. Só vale para evento em serviço, no trajeto ou em razão da função, reconhecido em apuração.`,
            sources: rule ? [{ label: 'Valor', source: rule.source }, { label: 'Lei', source: rule.law_source }] : [],
        });
    }

    if (input.familyChildren) {
        const { label, versions, law_source: law, max_age: maxAge } = settings.family_allowance;
        const children = Number(input.familyChildren);
        if (!Number.isInteger(children) || children < 0) throw new Error(`${label}: informe um número inteiro de filhos.`);
        const rule = resolveMonth(versions, competence);
        const entitled = rule && remunerationCents <= roundHalfUpToCents(rule.income_limit);
        items.push({
            code: 'family_allowance', label,
            ...(rule ? { amount: entitled ? centsToCurrency(roundHalfUpToCents(rule.amount) * children) : 0 } : {}),
            text: !rule ? missing(label) : entitled
                ? `${children} × ${money(roundHalfUpToCents(rule.amount))}, por filho com menos de ${maxAge} anos ou inválido.`
                : `Sem direito: a remuneração de ${money(remunerationCents)} passa do limite de ${money(roundHalfUpToCents(rule.income_limit))}, o mesmo do INSS.`,
            sources: [{ label: 'Lei', source: law }, ...(rule ? [{ label: 'Valor e limite', source: rule.source }] : [])],
        });
    }
    return { label: settings.label, items };
}
