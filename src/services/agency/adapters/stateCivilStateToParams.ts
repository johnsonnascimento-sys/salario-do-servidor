import type { CalculatorState, CourtConfig } from '../../../types';
import type {
    StateCivilInputs,
    StateCivilParcel,
    StateCivilPayrollInput,
    StateCivilPayrollMemory,
    StateCivilPosition,
    StateCivilSituation,
    StateCivilWorkplaceId,
} from '../../../types/stateCivilPayroll';
import { toReferenceMonthIndex } from '../../../utils/referenceDateUtils';
import { resolveMonth } from '../../config/monthlyRule';
import { getPeriodData } from '../engine/modules/baseCalculations';
import { missingStateCivilTables } from '../engine/modules/stateCivilDiscounts';
import { calculateStateCivilEarnings } from '../engine/modules/stateCivilEarnings';
import { calculateStateCivilFixedRemuneration } from '../engine/modules/stateCivilFixedRemuneration';
import { resolveStateReferences } from '../engine/modules/stateRuleVersions';
import type { IAgencyCalculationParams } from '../engine/types';
import { dropIncompatibleAddons, missingStateCivilAddonAnswers, toEngineAddons, type StateCivilAddonAnswerId } from './stateCivilAddons';

type StateInputs = Pick<CalculatorState, 'stateCivil'>;
type StateCompetence = Pick<CalculatorState, 'mesRef' | 'anoRef'>;

/** Competência AAAA-MM a partir do mês por extenso e do ano da folha. */
export const stateCivilCompetence = (state: StateCompetence) =>
    `${state.anoRef}-${String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0')}`;

export const formatCompetence = (competence: string) => `${competence.slice(5)}/${competence.slice(0, 4)}`;

/** Respostas da tela. A simulação nova começa sem cargo, sem previdência e sem IAMSPE: nada é suposto. */
export const stateCivilInputsOf = (state: StateInputs): StateCivilInputs =>
    state.stateCivil ?? { situation: 'efetivo', positionId: '', workplace: 'geral', step: '' };

/** O que falta cadastrar para oferecer o mês; vazio quando ele pode ser calculado. */
export function stateCivilCompetenceGaps(config: CourtConfig, competence: string): string[] {
    const { rules, positions } = config.stateCivilPayroll!;
    return [
        resolveStateReferences(config, competence).periodo === undefined && 'padrões',
        !resolveMonth(positions?.versions, competence) && 'cargos',
        ...missingStateCivilTables(config, rules, competence),
        !resolveMonth(rules.health_contribution.versions, competence) && 'IAMSPE',
    ].filter((item): item is string => Boolean(item));
}

export interface StateCivilCompetences {
    available: string[];
    /** Primeiro mês futuro sem tabela completa, com o motivo. */
    next?: { competence: string; missing: string[] };
}

/** Meses oferecidos: do início da folha até o fim do ano seguinte, só com todas as tabelas. */
export function stateCivilCompetences(config: CourtConfig, currentYear = new Date().getFullYear()): StateCivilCompetences {
    const first = config.stateCivilPayroll!.rules.first_competence;
    const available: string[] = [];
    let next: StateCivilCompetences['next'];
    for (let year = Number(first.slice(0, 4)); year <= currentYear + 1; year += 1) {
        for (let month = 1; month <= 12; month += 1) {
            const competence = `${year}-${String(month).padStart(2, '0')}`;
            if (competence < first) continue;
            const missing = stateCivilCompetenceGaps(config, competence);
            if (missing.length === 0) available.push(competence);
            else next ??= { competence, missing };
        }
    }
    return { available, next };
}

const kindOf = (situation: StateCivilSituation): StateCivilPosition['kind'] => situation === 'so_comissao' ? 'comissao' : 'efetivo';

/** Cargos da situação escolhida, em ordem alfabética. */
export function stateCivilPositionOptions(config: CourtConfig, competence: string, situation: StateCivilSituation): StateCivilPosition[] {
    return (resolveMonth(config.stateCivilPayroll?.positions?.versions, competence)?.positions ?? [])
        .filter(position => position.kind === kindOf(situation))
        .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}

/** Graus (A a R) ou níveis (1 e 2) da referência, com o padrão de cada um. */
export function stateCivilSteps(config: CourtConfig, competence: string, reference: string | undefined): [step: string, salary: number][] {
    const { periodo } = resolveStateReferences(config, competence);
    if (periodo === undefined || !reference) return [];
    return Object.entries(getPeriodData(periodo, config).salario[reference] ?? {})
        .map(([step, value]): [string, number] => [step, Number(value)])
        .sort(([a], [b]) => a.localeCompare(b, 'pt-BR', { numeric: true }));
}

export interface StateCivilChange {
    inputs: StateCivilInputs;
    /** O que deixou de valer com a troca, para avisar a pessoa. */
    removed: string[];
}

/** Troca de situação: o cargo é de outra tabela, e a SPPREV não vale para quem está só em comissão. */
export function changeStateCivilSituation(config: CourtConfig, competence: string, inputs: StateCivilInputs, situation: StateCivilSituation): StateCivilChange {
    if (kindOf(situation) === kindOf(inputs.situation)) return { inputs: { ...inputs, situation }, removed: [] };
    const { limitedToRgpsCeiling, includeOptionalParcels: _optional, complementaryPercent: _percent, ...kept } = inputs;
    const next = dropIncompatibleAddons(config, competence, { ...kept, situation, positionId: '', workplace: 'geral', step: '' });
    return {
        inputs: next.inputs,
        removed: [
            ...(inputs.positionId ? ['cargo da situação anterior'] : []),
            ...(limitedToRgpsCeiling === undefined ? [] : ['respostas da previdência']),
            ...next.removed,
        ],
    };
}

/** Troca de cargo: mantém lotação e grau que existem na tabela nova e descarta só o que não existe. */
export function changeStateCivilPosition(config: CourtConfig, competence: string, inputs: StateCivilInputs, positionId: string): StateCivilChange {
    const position = stateCivilPositionOptions(config, competence, inputs.situation).find(item => item.id === positionId);
    const steps = stateCivilSteps(config, competence, position?.reference).map(([step]) => step);
    const keepsWorkplace = Boolean(position?.workplaces[inputs.workplace]);
    const keepsStep = steps.includes(inputs.step);
    const next = dropIncompatibleAddons(config, competence, {
        ...inputs, positionId,
        workplace: keepsWorkplace ? inputs.workplace : 'geral',
        step: keepsStep ? inputs.step : steps[0] ?? '',
    });
    return {
        inputs: next.inputs,
        removed: [
            ...(!keepsWorkplace && inputs.workplace !== 'geral' ? ['lotação em gabinete'] : []),
            ...(!keepsStep && inputs.step ? [`grau ou nível ${inputs.step}`] : []),
            ...next.removed,
        ],
    };
}

/** Troca de lotação: em gabinete, parte das gratificações deixa de valer. */
export const changeStateCivilWorkplace = (config: CourtConfig, competence: string, inputs: StateCivilInputs, workplace: StateCivilWorkplaceId): StateCivilChange =>
    dropIncompatibleAddons(config, competence, { ...inputs, workplace });

export type StateCivilAnswerId = 'cargo' | 'previdencia' | 'iamspe' | 'idades' | StateCivilAddonAnswerId;

const isAge = (age: number | null | undefined) => typeof age === 'number';

/** Perguntas sem resposta. O motor não calcula com elas em aberto, porque nenhuma tem padrão seguro. */
export function missingStateCivilAnswers(config: CourtConfig, competence: string, inputs: StateCivilInputs): { id: StateCivilAnswerId; message: string }[] {
    const ages = inputs.healthContributes ? [inputs.age, ...(inputs.beneficiaryAges ?? []), ...(inputs.aggregateAges ?? [])] : [];
    return [
        !inputs.positionId && { id: 'cargo' as const, message: 'Escolha o cargo.' },
        inputs.situation !== 'so_comissao' && inputs.limitedToRgpsCeiling === undefined
            && { id: 'previdencia' as const, message: 'Diga se a sua previdência é limitada ao teto do INSS.' },
        inputs.healthContributes === undefined && { id: 'iamspe' as const, message: 'Diga se há desconto do IAMSPE.' },
        !ages.every(isAge) && { id: 'idades' as const, message: 'Informe as idades usadas no IAMSPE.' },
        ...missingStateCivilAddonAnswers(config, competence, inputs),
    ].filter((item): item is { id: StateCivilAnswerId; message: string } => Boolean(item));
}

function toEngineInput(inputs: StateCivilInputs): StateCivilPayrollInput {
    const { situation, positionId, workplace, step } = inputs;
    const ages = (values: (number | null)[] | undefined) => (values ?? []).filter((age): age is number => isAge(age));
    return {
        situation, positionId, workplace, step,
        ...(situation !== 'so_comissao' && inputs.limitedToRgpsCeiling !== undefined && { pension: {
            limitedToRgpsCeiling: inputs.limitedToRgpsCeiling,
            includeOptionalParcels: inputs.includeOptionalParcels === true,
            complementaryPercent: inputs.limitedToRgpsCeiling ? inputs.complementaryPercent ?? 0 : 0,
        } }),
        ...(inputs.healthContributes !== undefined && { health: inputs.healthContributes
            // Idade em branco não chega aqui: `missingStateCivilAnswers` barra antes, e o motor recusa o que passar.
            ? { contributes: true, age: inputs.age as number, beneficiaryAges: ages(inputs.beneficiaryAges), aggregateAges: ages(inputs.aggregateAges) }
            : { contributes: false } }),
        ...toEngineAddons(inputs),
    };
}

/** Parcelas do cargo e dos adicionais, pelo próprio motor, antes de a pessoa responder o resto. */
function previewParcels(state: StateInputs & StateCompetence, config: CourtConfig): StateCivilParcel[] {
    const { rules, positions } = config.stateCivilPayroll!;
    const inputs = stateCivilInputsOf(state);
    const competence = stateCivilCompetence(state);
    if (!positions || !inputs.positionId || stateCivilCompetenceGaps(config, competence).length > 0) return [];
    // Com um adicional em aberto, mostra só a tabela. O cálculo completo recusa a mesma entrada e diz o motivo.
    for (const calculate of [calculateStateCivilEarnings, calculateStateCivilFixedRemuneration]) {
        try {
            return calculate(toEngineInput(inputs), rules, positions, config, competence).parcels;
        } catch {
            continue;
        }
    }
    return [];
}

/**
 * Parcelas mostradas na tela: as da memória, quando o cálculo está pronto ou o holerite foi reaberto,
 * e as do motor enquanto faltam respostas.
 */
export const stateCivilParcelsOf = (state: StateInputs & StateCompetence, config: CourtConfig, memory: StateCivilPayrollMemory | undefined): StateCivilParcel[] =>
    memory?.parcels ?? previewParcels(state, config);

/** Converte o estado da folha civil estadual em parâmetros do motor. */
export function mapStateCivilStateToParams(state: CalculatorState, orgSlug: string, config: CourtConfig): IAgencyCalculationParams {
    const competencia = stateCivilCompetence(state);
    const { first_competence: first } = config.stateCivilPayroll!.rules;
    if (competencia < first) throw new Error(`Esta folha começa em ${formatCompetence(first)}. Escolha um mês a partir dele.`);
    const gaps = stateCivilCompetenceGaps(config, competencia);
    if (gaps.length > 0) throw new Error(`${formatCompetence(competencia)} ainda não está disponível: falta cadastrar ${gaps.join(', ')}.`);
    const inputs = stateCivilInputsOf(state);
    const missing = missingStateCivilAnswers(config, competencia, inputs);
    if (missing.length > 0) throw new Error(missing.map(item => item.message).join(' '));
    const { periodo, tabelaIR } = resolveStateReferences(config, competencia);
    return {
        agencyConfig: config, orgSlug, competencia, periodo, tabelaIR,
        dependents: Math.max(0, Math.floor(Number(state.dependentes) || 0)),
        discounts: 0, otherDeductions: 0, rubricasExtras: [], tipoCalculo: 'comum', manualFerias: false, ferias1_3: 0,
        stateCivil: toEngineInput(inputs),
    } as unknown as IAgencyCalculationParams;
}
