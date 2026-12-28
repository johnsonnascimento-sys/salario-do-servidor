import type { CourtConfig } from '../../../../types';
import type { StateCivilDiscount, StateCivilPayrollInput, StateCivilPayrollRules } from '../../../../types/stateCivilPayroll';
import {
    addDecimal, centsToCurrency, dec, decimalToNumber, mulDecimal, roundHalfUpToCents, type DecimalInput, type ExactDecimal,
} from '../decimalPrecision';
import { closeStateCivilCents, percentOfCents } from './stateCivilParcels';
import { requireRule, resolveMonthOrLatest } from './stateRuleVersions';

export type RgpsTable = NonNullable<CourtConfig['rgps']>['versions'][number];

/** Tabela do INSS da competência ou, em mês futuro sem ela, a última, com o ano em `estimatedFrom`. */
export const resolveRgpsVersion = (config: CourtConfig, competence: string) => resolveMonthOrLatest(config.rgps?.versions.map(version => (
    { ...version, valid_from: version.validFrom, valid_to: version.validTo ?? null })), competence);

export const resolveRgpsTable = (config: CourtConfig, competence: string): RgpsTable | undefined => resolveRgpsVersion(config, competence)?.version;

export interface StateCivilPensionContext {
    rules: StateCivilPayrollRules;
    input: StateCivilPayrollInput;
    competence: string;
    /** Tabela do INSS da competência, com o teto do RGPS. */
    rgps: RgpsTable;
    /** Soma das parcelas que entram na SPPREV e no INSS. */
    ownBaseCents: number;
    rgpsBaseCents: number;
}

/** Contribuição por faixa em aritmética exata, fechada em centavos só no total. */
function progressiveContribution(
    rules: StateCivilPayrollRules,
    detail: Pick<StateCivilDiscount, 'id' | 'label' | 'source'>,
    brackets: { upTo: number | null; percent: DecimalInput }[],
    baseCents: number,
): StateCivilDiscount {
    let lowerCents = 0;
    let total: ExactDecimal = dec(0);
    const used: NonNullable<StateCivilDiscount['brackets']> = [];
    for (const { upTo, percent } of brackets) {
        const inBracket = Math.max(0, (upTo === null ? baseCents : Math.min(baseCents, roundHalfUpToCents(upTo))) - lowerCents);
        if (inBracket === 0) break;
        lowerCents += inBracket;
        total = addDecimal(total, percentOfCents(inBracket, percent));
        used.push({ upTo, percent: decimalToNumber(dec(percent)), base: centsToCurrency(inBracket) });
    }
    return {
        ...detail, base: centsToCurrency(baseCents), brackets: used,
        amount: centsToCurrency(closeStateCivilCents(rules, detail.id, total)),
    };
}

/** INSS de um só vínculo, pela mesma tabela dos órgãos federais e sem o erro de centavo do ponto flutuante. */
function rgpsContribution({ rules, rgps, rgpsBaseCents }: StateCivilPensionContext): StateCivilDiscount {
    const ends = rgps.faixas.map(item => item.ate);
    if (ends.length === 0 || ends.some((end, index) => !(end > (ends[index - 1] ?? 0))) || ends[ends.length - 1] !== rgps.teto) {
        throw new Error('INSS: faixas incompatíveis com o teto.');
    }
    return progressiveContribution(rules, { id: 'inss', label: 'INSS', source: rgps.source },
        rgps.faixas.map(({ ate, aliq }) => ({ upTo: ate, percent: mulDecimal(aliq, 100) })),
        Math.min(rgpsBaseCents, roundHalfUpToCents(rgps.teto)));
}

function complementaryContribution({ rules, input, competence, ownBaseCents }: StateCivilPensionContext, ceilingCents: number): StateCivilDiscount[] {
    const percent = input.pension?.complementaryPercent ?? 0;
    const rule = requireRule(rules.complementary_pension.versions, competence, 'Previdência complementar');
    if (typeof percent !== 'number' || !(percent >= 0 && percent <= rule.max_rate_percent)) {
        throw new Error(`Previdência complementar: informe de 0 a ${rule.max_rate_percent.toLocaleString('pt-BR')}%.`);
    }
    if (percent === 0) return [];
    if (!input.pension?.limitedToRgpsCeiling) {
        throw new Error('Previdência complementar: disponível só com a previdência limitada ao teto do INSS.');
    }
    const baseCents = Math.max(0, ownBaseCents - ceilingCents);
    return [{
        id: 'previdencia_complementar', label: 'SP-PREVCOM', base: centsToCurrency(baseCents), percent,
        amount: centsToCurrency(closeStateCivilCents(rules, 'previdencia_complementar', percentOfCents(baseCents, percent))), source: rule.source,
    }];
}

/** Titular de cargo efetivo contribui à SPPREV; quem está só em comissão, ao INSS. */
export function calculateStateCivilPension(context: StateCivilPensionContext): StateCivilDiscount[] {
    const { rules, input, competence, rgps, ownBaseCents } = context;
    if (input.situation === 'so_comissao') {
        if (input.pension) throw new Error('Quem está só em cargo em comissão contribui ao INSS: não informe opções da SPPREV.');
        return [rgpsContribution(context)];
    }
    if (typeof input.pension?.limitedToRgpsCeiling !== 'boolean') {
        throw new Error('Informe se a contribuição à SPPREV é limitada ao teto do INSS.');
    }
    const ceilingCents = roundHalfUpToCents(rgps.teto);
    const { brackets, source } = resolveMonthOrLatest(rules.pension.versions, competence)?.version
        ?? requireRule(rules.pension.versions, competence, 'SPPREV');
    return [
        progressiveContribution(rules, { id: 'spprev', label: 'SPPREV', source },
            brackets.map(({ up_to: upTo, rate }) => ({ upTo, percent: rate })),
            input.pension.limitedToRgpsCeiling ? Math.min(ownBaseCents, ceilingCents) : ownBaseCents),
        ...complementaryContribution(context, ceilingCents),
    ];
}
