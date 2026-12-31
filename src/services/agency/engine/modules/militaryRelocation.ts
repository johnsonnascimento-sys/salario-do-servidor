import {
    MILITARY_RESORT_REASON,
    type MilitaryActiveCreditItem,
    type MilitaryActiveCreditMemory,
    type MilitaryRelocationInput,
} from '../../../../types/militaryActiveCredits';
import type { MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { requireRule } from './militaryRules';

const percent = (rate: number) => `${(rate * 100).toLocaleString('pt-BR')}%`;

/** Ajuda de custo: percentual do padrão pela distância, ou 25% para a praça em estância. */
export function calculateMilitaryRelocation(
    inputs: MilitaryRelocationInput[] | undefined,
    params: IAgencyCalculationParams,
    rules: MilitaryPayrollRules,
    salaryCents: number,
): MilitaryActiveCreditMemory | undefined {
    if (!inputs?.length) return undefined;
    const settings = rules.relocation_allowance;
    if (!settings) throw new Error('Ajuda de custo não disponível para esta folha.');
    const { label } = settings;
    const rule = requireRule(settings.versions, params.competencia ?? '', label);
    const limited = settings.annual_limit_cargos.includes(params.cargo);

    const items: MilitaryActiveCreditItem[] = [];
    const pending: string[] = [];
    const amounts: { cents: number; taxable: boolean }[] = [];
    for (const input of inputs) {
        const distance = input.distanceKm;
        const days = input.days;
        if (distance !== undefined && (!Number.isFinite(distance) || distance < 0)) throw new Error(`${label}: distância inválida.`);
        if (days !== undefined && (!Number.isInteger(days) || days < 0)) throw new Error(`${label}: informe os dias em número inteiro.`);
        const resort = input.reason === MILITARY_RESORT_REASON;
        const reason = resort ? { label: rule.resort.label, min_days: rule.resort.min_days } : rule.reasons.find(item => item.code === input.reason);
        if (!reason) {
            pending.push(`${label}: escolha o motivo.`);
            continue;
        }
        const itemLabel = `${label} (${reason.label})`;
        const refuse = (text: string) => { items.push({ label: itemLabel, amount: 0, notes: [text] }); };
        if (resort && !rule.resort.cargos.includes(params.cargo)) {
            refuse('A ajuda de custo por estância é só para praças (Decreto nº 39.168/1994, art. 3º).');
            continue;
        }
        if (!resort && input.ownConvenience) {
            refuse('Remoção por conveniência própria não dá direito (Decreto nº 39.168/1994, art. 1º).');
            continue;
        }
        if (reason.min_days !== undefined && days === undefined) {
            pending.push(`${label}: informe a duração em dias. Este motivo exige ao menos ${reason.min_days}.`);
            continue;
        }
        if (reason.min_days !== undefined && days! < reason.min_days) {
            refuse(`Este motivo exige ao menos ${reason.min_days} dias.`);
            continue;
        }
        if (!resort && distance === undefined) {
            pending.push(`${label}: informe a distância entre os municípios.`);
            continue;
        }
        // O limite anual do oficial está no art. 1º e só alcança as remoções dele.
        if (!resort && limited && (input.alreadyReceivedThisYear || amounts.length > 0)) {
            refuse('O oficial recebe só uma ajuda de custo por ano (Decreto nº 39.168/1994, art. 1º, parágrafo único).');
            continue;
        }
        const rate = resort ? rule.resort.rate
            : distance! > rule.max_km ? rule.rates.above
                : distance! >= rule.min_km ? rule.rates.between : rule.rates.below;
        const cents = roundHalfUpToCents(mulDecimal(divDecimal(salaryCents, 100), rate));
        amounts.push({ cents, taxable: resort });
        items.push({
            label: itemLabel,
            amount: centsToCurrency(cents),
            notes: [`${percent(rate)} do padrão${resort ? '' : `, por ${distance!.toLocaleString('pt-BR')} km`}.`],
        });
        pending.push(resort
            ? `${label}: a de estância entra no IRRF, porque não é remoção (Lei nº 7.713/1988, art. 6º, XX). Falta conferir em contracheque.`
            : `${label}: isenta de IRRF na remoção entre municípios, mas a Receita pode pedir comprovação das despesas (Lei nº 7.713/1988, art. 6º, XX).`);
    }

    const totalCents = sumClosedCents(amounts.map(item => item.cents));
    return {
        label,
        amount: centsToCurrency(totalCents),
        items,
        // Ajuda de custo fica fora da CBPM (Lei nº 452/1974, art. 31, § 3º) e da previdência (LC nº 1.013/2007, art. 7º, § 1º, 8).
        pensionBase: 0,
        medicalBase: 0,
        taxBase: centsToCurrency(sumClosedCents(amounts.map(item => item.taxable ? item.cents : 0))),
        pending: [...new Set(pending)],
        sources: [{ label, source: rule.source }, { label: 'IRRF da ajuda de custo', source: rule.tax_source }],
    };
}
