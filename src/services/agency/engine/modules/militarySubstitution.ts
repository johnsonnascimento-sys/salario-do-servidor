import type { CourtConfig } from '../../../../types';
import type { MilitaryActiveCreditItem, MilitaryActiveCreditMemory, MilitarySubstitutionInput } from '../../../../types/militaryActiveCredits';
import type { MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { getPeriodData } from './baseCalculations';
import { calculateMilitaryFixedRemuneration } from './militaryFixedRemuneration';
import { requireRule } from './militaryRules';

const money = (cents: number) => `R$ ${centsToCurrency(cents).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Substituição: diferença entre a remuneração do posto substituído e a do substituto, por dia.
 * As duas são compostas com o tempo de serviço do substituto, e a insalubridade se anula na diferença.
 */
export function calculateMilitarySubstitution(
    inputs: MilitarySubstitutionInput[] | undefined,
    params: IAgencyCalculationParams,
    rules: MilitaryPayrollRules,
    config: CourtConfig,
    medicalOn: boolean,
): MilitaryActiveCreditMemory | undefined {
    if (!inputs?.length) return undefined;
    const settings = rules.substitution;
    if (!settings) throw new Error('Substituição não disponível para esta folha.');
    const { label } = settings;
    const rule = requireRule(settings.versions, params.competencia ?? '', label);
    const salaries = getPeriodData(params.periodo, config).salario;
    const ownSalary = Number(salaries[params.cargo]?.[params.padrao] ?? 0);
    const compose = (patch: Partial<IAgencyCalculationParams>) =>
        calculateMilitaryFixedRemuneration({ ...params, militaryRepresentations: undefined, ...patch }, rules, config);

    const items: MilitaryActiveCreditItem[] = [];
    const pending: string[] = [];
    const amounts: { cents: number; inPension: boolean }[] = [];
    let totalDays = 0;
    for (const input of inputs) {
        const days = Number(input.days);
        if (!Number.isInteger(days) || days < 0) throw new Error(`${label}: informe os dias em número inteiro.`);
        const incorporated = Number(input.incorporatedAmount ?? 0);
        if (!Number.isFinite(incorporated) || incorporated < 0) throw new Error(`${label}: valor já incorporado inválido.`);
        if (!input.replacedPadrao || days === 0) {
            pending.push(`${label}: escolha o posto do substituído e informe os dias.`);
            continue;
        }
        const itemLabel = `${label} de ${input.replacedPadrao} (${days} ${days === 1 ? 'dia' : 'dias'})`;
        const refuse = (reason: string) => { items.push({ label: itemLabel, amount: 0, notes: [reason] }); };
        const replacedSalary = Number(salaries[settings.replaced_cargo]?.[input.replacedPadrao] ?? 0);
        if (!rule.replaced_padroes.includes(input.replacedPadrao)) {
            refuse('Só há remuneração quando o substituído é Capitão ou superior (Decreto nº 39.169/1994, art. 2º).');
            continue;
        }
        if (input.attached) {
            refuse('Oficial adido não recebe a diferença (Decreto nº 39.169/1994, art. 7º).');
            continue;
        }
        if (!replacedSalary || replacedSalary <= ownSalary) {
            refuse('Não há diferença: o posto do substituído não é superior ao seu.');
            continue;
        }
        totalDays += days;

        // Sem função escolhida, o pro labore não entra em nenhum dos lados.
        const own = compose(input.replacedFunction ? {} : { militaryFunction: undefined });
        const replaced = compose({
            cargo: settings.replaced_cargo, padrao: input.replacedPadrao, militaryFunction: input.replacedFunction || undefined,
        });
        const monthlyCents = Math.max(0, sumClosedCents([replaced.grossCents, -own.grossCents, -roundHalfUpToCents(incorporated)]));
        const cents = roundHalfUpToCents(mulDecimal(divDecimal(divDecimal(monthlyCents, 100), rule.day_divisor), days));
        amounts.push({ cents, inPension: input.pensionIncluded ?? rule.pension_default });
        items.push({
            label: itemLabel,
            amount: centsToCurrency(cents),
            notes: [`Diferença mensal de ${money(monthlyCents)} ÷ ${rule.day_divisor} × ${days} = ${money(cents)}.`],
        });
        if (input.replacedFunction && params.militaryFunction) {
            pending.push(`${label}: a diferença desconta o pro labore da sua função. Confira se ele continua sendo pago nesses dias.`);
        }
    }
    if (totalDays > rule.day_divisor) throw new Error(`${label}: informe até ${rule.day_divisor} dias no mês.`);

    const totalCents = sumClosedCents(amounts.map(item => item.cents));
    const pensionCents = sumClosedCents(amounts.map(item => item.inPension ? item.cents : 0));
    if (totalCents > 0) {
        pending.push(`${label}: o decreto manda pagar por dia, sem dizer o divisor. A simulação usa ${rule.day_divisor}. Falta conferir em contracheque.`);
        pending.push(`${label}: ${pensionCents === totalCents ? 'com' : 'sem'} previdência${pensionCents === totalCents ? ', pela opção informada' : ', porque a verba não é incorporável (LC nº 1.013/2007, art. 7º, § 1º)'}. Falta conferir em contracheque.`);
    }
    return {
        label,
        amount: centsToCurrency(totalCents),
        items,
        pensionBase: centsToCurrency(pensionCents),
        medicalBase: medicalOn ? centsToCurrency(totalCents) : 0,
        taxBase: centsToCurrency(totalCents),
        pending: [...new Set(pending)],
        sources: [{ label, source: rule.source }, { label: 'Previdência da substituição', source: rule.pension_source }],
    };
}
