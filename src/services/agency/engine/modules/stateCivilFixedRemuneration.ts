import type { CourtConfig } from '../../../../types';
import type {
    StateCivilParcel,
    StateCivilPayrollInput,
    StateCivilPayrollRules,
    StateCivilPosition,
    StateCivilPositions,
    StateCivilWorkplace,
} from '../../../../types/stateCivilPayroll';
import { centsToCurrency, sumClosedCents } from '../decimalPrecision';
import { getPeriodData } from './baseCalculations';
import { closeStateCivilCents, makeStateCivilParcel, percentOfCents } from './stateCivilParcels';
import { requireRule, resolveStateReferences } from './stateRuleVersions';

export interface StateCivilFixedRemuneration {
    position: StateCivilPosition;
    parcels: StateCivilParcel[];
    grossCents: number;
    /** Salário base do cargo, no grau ou nível informado. */
    salaryCents: number;
    /** Padrão de referência (1-A) das gratificações. */
    referenceCents: number;
    /** Primeiro grau ou nível da referência do cargo. */
    initialStep: string;
}

function resolvePosition(positions: StateCivilPosition[], input: StateCivilPayrollInput): StateCivilPosition {
    const position = positions.find(item => item.id === input.positionId);
    if (!position) throw new Error(`Cargo "${input.positionId}" não cadastrado para a competência.`);
    const expected = input.situation === 'so_comissao' ? 'comissao' : 'efetivo';
    if (position.kind !== expected) throw new Error(`${position.label}: o cargo não corresponde à situação informada.`);
    return position;
}

/**
 * Parcelas fixas da tabela: padrão, GJ, parcela fixa, RETEJ e diferença de gabinete.
 * Em gabinete, a parte da lotação geral mantém as suas rubricas e o excedente vira rubrica própria.
 * O total oficial cadastrado não entra na conta: serve só para conferência nos testes.
 */
export function calculateStateCivilFixedRemuneration(
    input: StateCivilPayrollInput,
    rules: StateCivilPayrollRules,
    positions: StateCivilPositions,
    config: CourtConfig,
    competence: string,
): StateCivilFixedRemuneration {
    const table = requireRule(positions.versions, competence, 'Tabela de cargos');
    const position = resolvePosition(table.positions, input);
    const source = position.kind === 'comissao' ? table.commission_source : table.source;

    const { periodo } = resolveStateReferences(config, competence);
    if (periodo === undefined) throw new Error(`Tabela de padrões: não há tabela cadastrada para a competência ${competence}.`);
    const salaries = getPeriodData(periodo, config).salario;
    const standardCents = (reference: string, step: string, label: string) => {
        const value: unknown = Object.hasOwn(salaries, reference) && Object.hasOwn(salaries[reference], step) ? salaries[reference][step] : undefined;
        if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) throw new Error(`${label}: grau ou nível "${step}" não cadastrado.`);
        return closeStateCivilCents(rules, 'padrao', value);
    };
    const salaryCents = standardCents(position.reference, input.step, position.label);
    const { reference, grade } = rules.reference_salary;
    const referenceCents = standardCents(reference, grade, 'Padrão de referência das gratificações');

    const general = position.workplaces.geral;
    const chosen = position.workplaces[input.workplace];
    if (!chosen) throw new Error(`${position.label}: lotação sem tabela oficial cadastrada.`);
    if (!general) throw new Error(`${position.label}: tabela da lotação geral não cadastrada.`);
    const judicialCents = (place: StateCivilWorkplace) => closeStateCivilCents(rules, 'gj', percentOfCents(referenceCents, place.gj_percent));
    const fixedCents = (place: StateCivilWorkplace) =>
        closeStateCivilCents(rules, 'parcela_fixa', place.fixed_amount ?? percentOfCents(referenceCents, place.fixed_percent));
    const officeCents = sumClosedCents([judicialCents(chosen), fixedCents(chosen), -judicialCents(general), -fixedCents(general)]);
    if (officeCents < 0) throw new Error(`${position.label}: a tabela de gabinete é menor que a da lotação geral.`);
    const externalPercent = position.retej_percent ?? 0;

    const referenceBase = centsToCurrency(referenceCents);
    const amounts: [id: string, cents: number, detail: Pick<StateCivilParcel, 'percent' | 'percentBase'>][] = [
        ['padrao', salaryCents, {}],
        ['gj', judicialCents(general), { percent: general.gj_percent, percentBase: referenceBase }],
        ['parcela_fixa', fixedCents(general), general.fixed_amount === undefined ? { percent: general.fixed_percent, percentBase: referenceBase } : {}],
        ['retej', closeStateCivilCents(rules, 'retej', percentOfCents(salaryCents, externalPercent)),
            { percent: externalPercent, percentBase: centsToCurrency(salaryCents) }],
        ['diferenca_gabinete', officeCents, {}],
    ];
    const present = amounts.filter(([, cents]) => cents > 0);
    return {
        position,
        salaryCents,
        referenceCents,
        initialStep: Object.keys(salaries[position.reference]).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }))[0],
        parcels: present.map(([id, cents, detail]) => makeStateCivilParcel(rules, id, cents, { ...detail, source })),
        grossCents: sumClosedCents(present.map(([, cents]) => cents)),
    };
}
