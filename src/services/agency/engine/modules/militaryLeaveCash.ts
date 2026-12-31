import type { MilitaryActiveCreditMemory, MilitaryLeaveCashInput } from '../../../../types/militaryActiveCredits';
import type { MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { centsToCurrency, roundHalfUpToCents } from '../decimalPrecision';
import { requireRule } from './militaryRules';

/** Licença-prêmio em dinheiro: uma parcela de 30 dias por ano, no valor da remuneração do mês de aniversário. */
export function calculateMilitaryLeaveCash(
    input: MilitaryLeaveCashInput | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
    remunerationCents: number,
    permanenceCents = 0,
): MilitaryActiveCreditMemory | undefined {
    if (!input) return undefined;
    const settings = rules.leave_cash;
    if (!settings) throw new Error('Licença-prêmio em dinheiro não disponível para esta folha.');
    const { label } = settings;
    const rule = requireRule(settings.versions, competence, label);
    const informed = input.informedAmount;
    if (informed !== undefined && (!Number.isFinite(informed) || informed < 0)) throw new Error(`${label}: valor inválido.`);
    const cents = input.alreadyReceivedThisYear ? 0 : informed ? roundHalfUpToCents(informed) : remunerationCents + permanenceCents;
    const note = input.alreadyReceivedThisYear
        ? 'Só uma parcela por ano pode ser convertida (Decreto nº 52.031/2007, art. 2º).'
        : informed ? 'Valor informado.' : 'Igual à remuneração do mês: padrão, RETP, tempo de serviço, insalubridade, pro labore, representação e compensação orgânica.'
            + (permanenceCents > 0 ? ' O abono de permanência também entra (TJSP, PUIL nº 0000132-75.2023.8.26.9015).' : '');
    return {
        label,
        amount: centsToCurrency(cents),
        items: [{ label: `${label} (${rule.days} dias)`, amount: centsToCurrency(cents), notes: [note] }],
        pensionBase: 0,
        medicalBase: 0,
        taxBase: 0,
        pending: cents === 0 ? [] : [
            `${label}: tratada como indenização, sem IRRF (Súmula 136 do STJ), previdência e CBPM. Falta conferir em contracheque.`,
            ...(informed ? [] : [`${label}: o decreto fala em remuneração do mês, sem listar as parcelas. Informe o valor do contracheque, se tiver.`]),
            ...(input.birthdayMonth === false ? [`${label}: o pagamento é no mês do aniversário (Decreto nº 52.031/2007, art. 3º, I). Confira o mês da folha.`] : []),
        ],
        sources: [
            { label, source: rule.source }, { label: 'Lei da conversão', source: rule.law_source }, { label: 'IRRF da licença-prêmio', source: rule.tax_source },
        ],
    };
}
