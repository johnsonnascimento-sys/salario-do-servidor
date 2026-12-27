import type { CourtConfig } from '../../src/types';
import type { MilitaryAlimonyInput, MilitaryInputs } from '../../src/types/militaryPayroll';
import { calculateMilitaryCeiling, formatCeilingAmount } from '../../src/services/agency/engine/modules/militaryCeiling';
import {
    alimonyRows, alimonyRowsCents, alimonyShare, describeMilitaryAlimony, isAlimonyIncluded, resolveMilitaryAlimony, solveAlimony,
} from '../../src/services/agency/engine/modules/militaryAlimony';
import {
    composeExtraBase, contributionBase, informedExtraCents, isExtraIncluded, manualExtraCents, manualExtraWarning,
} from '../../src/services/agency/engine/modules/militaryExtraComposition';
import { resolveFiscalUnit, resolveUbvForCompetence, resolveUfespForCompetence } from '../../src/services/agency/engine/modules/militaryFiscalUnits';
import { calculateMilitaryMonthlyIncomeTax, calculateMilitarySeparateIncomeTax } from '../../src/services/agency/engine/modules/militaryIncomeTax';
import { closeRubricCents, isTruncatedRubric } from '../../src/services/agency/engine/modules/militaryRounding';
import { formatPercent, requireLimit, requireRule } from '../../src/services/agency/engine/modules/militaryRules';
import { parseUtcDate, resolveRecognizedServiceTime } from '../../src/services/agency/engine/modules/militaryServiceTime';
import { countThirteenthTwelfths } from '../../src/services/agency/engine/modules/militaryThirteenthTwelfths';

/*
 * Grade da referência da PMESP: folhas inteiras e chamadas diretas às funções que saem para os arquivos comuns `state*`.
 * As funções são importadas pelos nomes militares, que precisam continuar existindo.
 */
export type ReferenceConfig = 'publicada' | 'sem_truncamento' | 'teto_ligado' | 'tabela_2025';

export interface PayrollCase {
    id: string;
    config: ReferenceConfig;
    state: Record<string, unknown>;
    military: Partial<MilitaryInputs>;
}

const MONTHS = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
const NONE: Partial<MilitaryInputs> = { hazardPay: false, hazardDegree: 'none' };
const MAX: Partial<MilitaryInputs> = { hazardPay: true, hazardDegree: 'maximo' };
const RANKS = {
    soldado: { cargo: 'praca', padrao: 'Soldado' },
    sargento: { cargo: 'praca', padrao: '1º Sargento' },
    capitao: { cargo: 'oficial', padrao: 'Capitão' },
    coronel: { cargo: 'oficial', padrao: 'Coronel' },
};
type RankKey = keyof typeof RANKS;

const ALIMONY: Record<string, MilitaryAlimonyInput | undefined> = {
    sem: undefined,
    pct_titulo: { amount: 0, mode: 'percentual', percent: 30, hasLegalTitle: true },
    pct_sem_resposta: { amount: 0, mode: 'percentual', percent: 17.5 },
    pct_composicao: {
        amount: 0, mode: 'percentual', percent: 33.33, hasLegalTitle: true, otherBase: 150.55, otherDeductions: 80.1,
        included: { irrf: false, decimo: true, ferias: false, spprev: false },
    },
    fixo_titulo: { amount: 900.45, mode: 'fixo', hasLegalTitle: true },
    fixo_sem_titulo: { amount: 1200, hasLegalTitle: false },
};

const EVENTS: Record<string, Partial<MilitaryInputs>> = {
    decimo_1: { thirteenth: { part: 'adiantamento' } },
    decimo_2: { thirteenth: { part: 'acerto' } },
    decimo_inteiro: { thirteenth: { part: 'acerto', advanceReceived: 0 } },
    ferias: { vacation: { days: 30 } },
    decimo_ferias: { thirteenth: { part: 'acerto', advanceReceived: 1500 }, vacation: { days: 20, startDate: '2026-11-20' } },
};

const teaching = (hours: number) => ({ teachingClasses: [{
    id: 'a', date: '2026-12-02', courseName: 'CFO', level: 'cfo' as const, hours, designationAct: 'BG 1/2026',
}] });
const gri = { id: 'g', organ: 'executivo', kind: 'decimos_incorporados', act: 'DOE 1', periodStart: '2015-01-01',
    mode: 'automatic', executiveGroup: 'X', tenths: 4, incorporationDate: '2018-01-01' } as any;
const current = { id: 'r', organ: 'executivo', kind: 'funcao_atual', act: 'DOE 2', periodStart: '2026-01-01',
    mode: 'automatic', executiveGroup: 'V' } as any;
const credit = (patch = {}) => ({ id: 'c', tipo: 'C' as const, descricao: 'Diferença', valor: 1234.56,
    incideIR: true, incidePrevidencia: true, incideAssistenciaMedica: true, ...patch });

/** Situações que a grade não cruza: uma linha por regra ou combinação. */
const SPECIAL: [string, RankKey, Partial<MilitaryInputs>, Record<string, unknown>?, ReferenceConfig?][] = [
    ['quinquenio_sobre_insalubridade', 'soldado', { ...MAX, servicePeriods: 5, serviceOnHazard: true }],
    ['quinquenio_sobre_insalubridade_sexta_fora', 'soldado', { ...MAX, servicePeriods: 5, serviceOnHazard: true, serviceSixthOnHazard: false }],
    ['sexta_sem_insalubridade', 'capitao', { ...MAX, servicePeriods: 4, serviceSixthOnHazard: false }],
    ['insalubridade_media', 'sargento', { hazardPay: true, hazardDegree: 'medio', servicePeriods: 4 }],
    ['insalubridade_minima', 'sargento', { hazardPay: true, hazardDegree: 'minimo', servicePeriods: 3 }],
    ['quinquenios_negativos', 'soldado', { servicePeriods: -1 }],
    ['quinquenios_fracionados', 'soldado', { servicePeriods: 1.5 }],
    ['sem_cbpm', 'capitao', { ...MAX, medicalAssistance: false, servicePeriods: 4 }],
    ['dependentes', 'capitao', { ...MAX, servicePeriods: 2 }, { dependentes: 3 }],
    ['pro_labore', 'coronel', { ...MAX, servicePeriods: 6, functionCode: 'assistencia_subcomando', proLaboreInPension: true }],
    ['pro_labore_fora_da_previdencia', 'coronel', { ...MAX, servicePeriods: 6, functionCode: 'assistencia_subcomando', proLaboreInPension: false }],
    ['dejem', 'soldado', { ...MAX, dutyShifts: 10 }],
    ['dejem_isenta', 'soldado', { ...MAX, dutyShifts: 10, dutyTaxExemptJudicial: true, alimony: ALIMONY.pct_titulo }],
    ['dejem_acima_do_limite', 'soldado', { dutyShifts: 11 }],
    ['dejem_pensao_e_eventos', 'capitao', { ...MAX, dutyShifts: 6, servicePeriods: 4, alimony: ALIMONY.pct_titulo, ...EVENTS.decimo_ferias }],
    ['delegada', 'soldado', { delegatedAgreements: [
        { municipality: 'São Paulo', municipalityCode: '3550308', mode: 'capital_sp', capitalHours: { comum: 20, noturna: 10, estrategica: 6, simultanea: 4 }, withheldIncomeTax: 55.5 },
        { municipality: 'Campinas', mode: 'informed', informedAmount: 700, monthlyHours: 20 },
    ], alimony: ALIMONY.pct_titulo }],
    ['alimentacao', 'soldado', { mealShiftCounts: { '8-12': 9, '12-18': 4, '18-24': 2 }, mealServiceCompetence: 'anterior', foodAllowanceDays: 21, foodAllowancePriorMonthGross: 5000 }],
    ['alimentacao_ano_anterior', 'soldado', { mealShiftCounts: { '8-12': 9 }, mealServiceCompetence: 'anterior', foodAllowanceDays: 10 }, { mesRef: 'JANEIRO' }],
    ['alimentacao_mes_sem_ufesp', 'soldado', { mealShiftCounts: { '8-12': 9 }, mealServiceCompetence: '2025-06' }],
    ['conflito_de_turno', 'soldado', { dutyShifts: 1, mealShiftCounts: { '8-12': 1 }, shiftRecords: [
        { id: 'd', date: '2026-12-10', shift: 'noite', kind: 'dejem' }, { id: 'm', date: '2026-12-10', shift: 'noite', kind: 'diaria_alimentacao' }] }],
    ['aviacao', 'capitao', { ...NONE, servicePeriods: 4, organicCompensation: { active: true, role: 'piloto', phase: 'aquisicao_inicial', grantAct: 'BG 1', annualCycle: '2026-01/2026-12', currentCycleHours: 50 }, ...EVENTS.decimo_ferias }],
    ['representacoes', 'capitao', { ...MAX, servicePeriods: 4, representations: [gri, current], ...EVENTS.decimo_ferias }],
    ['representacao_mantida_nas_ferias', 'capitao', { ...MAX, representations: [current], vacation: { days: 30, representationKept: true } }],
    ['aulas_bancas_comissoes', 'capitao', { ...MAX, ...teaching(3),
        examBoards: [{ id: 'b', date: '2026-12-03', examName: 'CFS', designationId: 'D1', commanderGeneralDesignation: 'BG 2', level: 'cfs', hours: 2 }],
        examCommissions: [{ id: 'k', date: '2026-12-04', examName: 'CFS', designationId: 'D2', commanderGeneralDesignation: 'BG 3', activity: 'correcao', level: 'cfs', hours: 3 }],
        thirteenth: { part: 'acerto', variables: [{ id: 'h', code: 'aulas', level: 'cfo', annualQuantity: 48 }, { id: 'i', code: 'insalubridade', annualQuantity: 6 }] },
    }],
    ['bonificacao', 'soldado', { ...MAX, resultsBonuses: [{ id: 'x', evaluatedYear: 2025, bimester: 3, mode: 'indexes', goalAchievementIndex: 0.9, effectiveDaysRatio: 1, receivesSameNatureAdvantage: false }] }],
    ['diarias_de_viagem', 'capitao', { ...MAX, travelDailies: [{ id: 'v', destination: 'Brasília', destinationTier: 'df_manaus', overnights: 3, returnDayMinutes: 700 }] as any }],
    ['substituicao_ajuda_licenca', 'capitao', { ...MAX, servicePeriods: 4, alimony: ALIMONY.pct_titulo, thirteenth: { part: 'acerto' },
        substitutions: [{ id: 's', replacedPadrao: 'Major', days: 10, pensionIncluded: true }],
        relocations: [{ id: 'a', reason: 'transferencia', distanceKm: 151 }], leaveCash: {} }],
    ['jeton_abono_exterior_margem', 'sargento', { ...MAX, servicePeriods: 5, sessionFees: [{ id: 'j', group: 'D', sessions: 4 }], permanence: { hasTitle: true },
        internationalTravels: [{ id: 'v', destination: 'Lisboa', amount: 3210.5 }], consignableMargin: { included: { insalubridade: true } } }],
    ['rubricas_avulsas', 'sargento', { ...MAX, servicePeriods: 4, otherDiscounts: 45.67, alimony: ALIMONY.pct_titulo,
        manualRubrics: [credit(), credit({ id: 'e', descricao: 'Sem incidência', incideIR: false, incidePrevidencia: false, incideAssistenciaMedica: false }),
            credit({ id: 'd', tipo: 'D', descricao: 'Pensão alimentícia', valor: 300 })], ...EVENTS.decimo_ferias }],
    ['decimo_ingresso_no_ano', 'soldado', { ...MAX, servicePeriods: 1, thirteenth: { part: 'acerto', startDate: '2026-03-17', advanceReceived: 0 } }],
    ['decimo_saida_no_ano', 'soldado', { ...MAX, thirteenth: { part: 'acerto', endDate: '2026-10-14' } }, { mesRef: 'OUTUBRO' }],
    ['decimo_afastamento', 'soldado', { ...MAX, thirteenth: { part: 'acerto', unpaidPeriods: [{ id: 'u', start: '2026-03-16', end: '2026-08-10' }] } }],
    ['decimo_sem_servico', 'soldado', { thirteenth: { part: 'acerto', unpaidPeriods: [{ id: 'u', start: '2026-01-01', end: '2026-12-31' }] } }],
    ['decimo_data_invalida', 'soldado', { thirteenth: { part: 'acerto', startDate: '2026-02-30' } }],
    ['decimo_personalizado', 'capitao', { ...MAX, servicePeriods: 4, manualRubrics: [credit()], alimony: ALIMONY.pct_composicao,
        thirteenth: { part: 'acerto', included: { insalubridade: false, retp: false }, otherBase: 321.09, medicalIncluded: false },
        vacation: { days: 15, included: { insalubridade: false }, otherBase: 100, medicalIncluded: true } }],
    ['bruto_do_holerite', 'capitao', { ...MAX, servicePeriods: 4, alimony: ALIMONY.pct_titulo,
        thirteenth: { part: 'acerto', manualGross: 20000.01, advancePensionWithheld: 700, advanceMedicalWithheld: 50 }, vacation: { days: 30, manualGross: 5432.1, medicalIncluded: true } }],
    ['outras_parcelas_negativas', 'soldado', { thirteenth: { part: 'acerto', otherBase: -1 } }],
    ['ferias_em_outro_mes', 'soldado', { ...MAX, vacation: { days: 30, startDate: '2026-03-30' } }, { mesRef: 'ABRIL' }],
    ['ferias_data_invalida', 'soldado', { vacation: { days: 30, startDate: '30/03/2026' } }],
    ['pagamento_antigo_natalina_1', 'soldado', { ...MAX, payMode: 'natalina_1' }],
    ['pagamento_antigo_natalina_2', 'soldado', { ...MAX, payMode: 'natalina_2' }],
    ['pagamento_antigo_ferias', 'soldado', { ...MAX, payMode: 'ferias' }],
    ['pensao_percentual_invalido', 'soldado', { alimony: { amount: 0, mode: 'percentual', percent: 101 } }],
    ['pensao_valor_invalido', 'soldado', { alimony: { amount: -5 } }],
    ['reserva', 'sargento', { ...MAX, functionalStatus: 'reserva', servicePeriods: 6, hazardMonths: 45, thirteenth: { part: 'acerto' }, alimony: ALIMONY.pct_titulo }],
    ['reserva_designada', 'sargento', { ...NONE, functionalStatus: 'reserva', servicePeriods: 6, reserveDesignation: { days: 20, vacationThird: true } }],
    ['reforma_idade', 'sargento', { ...NONE, functionalStatus: 'reforma', servicePeriods: 6, taxExemptSenior: true, thirteenth: { part: 'adiantamento' } }],
    ['reforma_doenca', 'sargento', { ...NONE, functionalStatus: 'reforma', servicePeriods: 6, taxExemptIllness: true, representations: [gri] }],
    ['pensionista', 'sargento', { ...NONE, functionalStatus: 'pensao', benefitAmount: 10000, accumulation: { otherBenefit: 12000, reduce: true }, thirteenth: { part: 'acerto' } }],
    ['beneficios_a_parte', 'soldado', { ...MAX, standaloneBenefits: { funeral: 'servico', indemnity: { event: 'invalidez_parcial', percent: 40, insurancePaid: 1000 }, familyChildren: 2 } }],
    ['teto_so_ensaio', 'coronel', { ...MAX, servicePeriods: 11, functionCode: 'casa_militar', dutyShifts: 5 }],
    ['teto_ligado', 'coronel', { ...MAX, servicePeriods: 11, functionCode: 'casa_militar', dutyShifts: 5, alimony: ALIMONY.pct_titulo, ...EVENTS.decimo_ferias }, {}, 'teto_ligado'],
    ['teto_ligado_incidencia_mista', 'coronel', { ...MAX, servicePeriods: 11, functionCode: 'casa_militar', proLaboreInPension: false, representations: [current] }, {}, 'teto_ligado'],
    ['mes_sem_tabela', 'soldado', {}, { anoRef: 2024 }],
];

/** Folhas da grade. `ranks` traz todos os postos da configuração. */
export function payrollCases(ranks: { cargo: string; padrao: string }[]): PayrollCase[] {
    const cases: PayrollCase[] = [];
    const add = (id: string, rank: object, military: Partial<MilitaryInputs>, patch: object = {}, config: ReferenceConfig = 'publicada') =>
        cases.push({ id, config, state: { anoRef: 2026, mesRef: 'DEZEMBRO', dependentes: 0, ...rank, ...patch }, military });
    for (const rank of ranks) {
        for (const servicePeriods of [0, 1, 4, 7]) {
            for (const [name, hazard] of [['sem', NONE], ['maximo', MAX]] as const) {
                add(`mes/${rank.cargo}/${rank.padrao}/q${servicePeriods}/insalubridade_${name}`, rank, { ...hazard, servicePeriods });
            }
        }
    }
    for (const [name, rank] of Object.entries(RANKS)) {
        for (const [event, inputs] of Object.entries(EVENTS)) {
            for (const [alimonyName, alimony] of Object.entries(ALIMONY)) {
                // Metade da grade tem sexta-parte; a outra, um quinquênio sem insalubridade.
                add(`evento/${name}/${event}/pensao_${alimonyName}/q4`, rank, { ...MAX, servicePeriods: 4, ...inputs, alimony });
                if (name === 'soldado' || name === 'coronel') {
                    add(`evento/${name}/${event}/pensao_${alimonyName}/q1`, rank, { ...NONE, servicePeriods: 1, ...inputs, alimony });
                }
            }
        }
        for (const [alimonyName, alimony] of Object.entries(ALIMONY)) {
            add(`mes_pensao/${name}/${alimonyName}`, rank, { ...MAX, servicePeriods: 2, alimony });
        }
        for (const event of ['decimo_2', 'ferias']) {
            add(`sem_truncamento/${name}/${event}`, rank, { ...MAX, servicePeriods: 5, serviceOnHazard: true, ...EVENTS[event], alimony: ALIMONY.pct_titulo }, {}, 'sem_truncamento');
        }
    }
    for (const mesRef of MONTHS) {
        add(`calendario/2026/${mesRef}`, RANKS.sargento, { ...MAX, servicePeriods: 4, thirteenth: { part: 'adiantamento' }, vacation: { days: 30 } }, { mesRef });
        add(`calendario/2027/${mesRef}`, RANKS.sargento, { ...MAX, servicePeriods: 4 }, { mesRef, anoRef: 2027 });
        add(`calendario/2025/${mesRef}`, RANKS.sargento, { ...MAX, servicePeriods: 4, dutyShifts: 2, thirteenth: { part: mesRef === 'DEZEMBRO' ? 'acerto' : 'adiantamento' } },
            { mesRef, anoRef: 2025 }, 'tabela_2025');
    }
    for (const [name, rank, military, patch, config] of SPECIAL) add(`especial/${name}`, RANKS[rank], military, patch, config);
    return cases;
}

/** Chamadas diretas, com retorno ou mensagem de erro, para cada função que muda de arquivo. */
export function functionCases(configs: Record<ReferenceConfig, CourtConfig>): [string, () => unknown][] {
    const config = configs.publicada;
    const rules = config.militaryPayroll!;
    const rounded = configs.sem_truncamento.militaryPayroll!;
    const cases: [string, () => unknown][] = [];
    const add = (id: string, run: () => unknown) => cases.push([id, run]);

    for (const date of ['2024-02-29', '2026-02-29', '2026-13-01', '01/02/2026', '']) add(`parseUtcDate/${date}`, () => parseUtcDate(date, 'o ingresso'));
    for (const [admissionDate, referenceDate, interruptionDays] of [
        ['2001-12-15', '2021-12-14'], ['2001-12-15', '2021-12-15'], ['2004-02-29', '2024-02-29'], ['2004-02-29', '2009-02-28'], ['2006-05-10', '2026-12-31', 583],
        ['2026-05-10', '2026-01-01'], ['2006-05-10', '2026-12-31', -1], ['2006-05-10', '2026-12-31', 1.5], ['1980-01-31', '2026-12-31', 0], ['x', '2026-12-31'],
    ] as [string, string, number?][]) {
        add(`resolveRecognizedServiceTime/${admissionDate}/${referenceDate}/${interruptionDays}`, () =>
            resolveRecognizedServiceTime({ admissionDate, referenceDate, interruptionDays, pandemicDaysAlreadyCounted: true }));
    }

    const unit = (patch = {}) => ({ valid_from: '2026-01-01', valid_to: '2026-12-31', value: 10, source: 'ato', ...patch });
    for (const month of ['2025-06', '2025-07', '2025-12', '2026-01', '2026-12', '2027-01', '2027-12', '2028-01', '2026-13', '']) {
        add(`resolveUfesp/${month}`, () => resolveUfespForCompetence(rules, month));
        add(`resolveUbv/${month}`, () => resolveUbvForCompetence(rules, month));
    }
    for (const [name, versions] of Object.entries({
        vazia: [], pendente: [unit({ pending_check: true, pending_id: 'P-X' })], sobreposta: [unit(), unit({ valid_from: '2026-06-01', valid_to: null })],
        parcial: [unit({ valid_from: '2026-06-02' })], sem_fonte: [unit({ source: ' ' })], valor_zero: [unit({ value: 0 })], data_invalida: [unit({ valid_from: '2026-02-30' })],
        invertida: [unit({ valid_to: '2025-12-31' })], aberta: [unit({ valid_to: null })],
    })) add(`resolveFiscalUnit/${name}`, () => resolveFiscalUnit({ label: '', versions }, '2026-06', 'Unidade'));
    add('resolveFiscalUnit/ausente', () => resolveFiscalUnit(undefined, '2026-06', 'Unidade'));

    for (const [name, source] of [['trunca', rules], ['arredonda', rounded]] as const) {
        for (const rubric of ['quinquenio', 'sexta_parte', 'cbpm', 'pensao_alimenticia'] as const) {
            for (const value of [0, 1.005, 2.345, 2.349, 828.70333, 1e6 / 7]) {
                add(`closeRubricCents/${name}/${rubric}/${value}`, () => [closeRubricCents(source, rubric, value), isTruncatedRubric(source, rubric)]);
            }
        }
    }
    add('closeRubricCents/outra_rubrica', () => closeRubricCents(rules, 'outra' as any, 2.349));

    const version = { valid_from: '2026-01-01', valid_to: null, source: 'ato', rate: 1 };
    for (const [name, versions, month] of [
        ['vigente', [version], '2026-06'], ['fora', [version], '2025-12'], ['sem_mes', [version], ''], ['sem_versoes', undefined, '2026-06'],
        ['sem_fonte', [{ ...version, source: '' }], '2026-06'], ['duplicada', [version, { ...version }], '2026-06'],
    ] as const) add(`requireRule/${name}`, () => requireRule(versions as any, month, 'Regra'));
    for (const value of [0, 12.5, undefined, NaN, Infinity]) add(`requireLimit/${value}`, () => requireLimit(value, 'Férias'));
    for (const [rate, digits] of [[0.105, 0], [0.02, 0], [0.02, 2], [0.083333, 0], [1, 0]]) add(`formatPercent/${rate}/${digits}`, () => formatPercent(rate, digits));

    const tax = { agencyConfig: config, tabelaIR: '2026', competencia: '2026-12' } as any;
    for (const gross of [0, 303600, 500000, 500001, 650000, 735000, 735001, 1500000]) {
        for (const [pension, dependents, alimony] of [[0, 0, 0], [31500, 18959, 0], [60720, 0, 0], [60721, 0, 0], [150000, 37918, 90045], [-10, -10, -10]]) {
            const id = `${gross}/${pension}/${dependents}/${alimony}`;
            add(`irrf_mensal/${id}`, () => calculateMilitaryMonthlyIncomeTax(tax, gross, pension, dependents, { alimonyDeductionCents: alimony }));
            for (const zeroUpToExemptIncome of [false, true]) add(`irrf_separado/${id}/${zeroUpToExemptIncome}`, () =>
                calculateMilitarySeparateIncomeTax(tax, zeroUpToExemptIncome ? 'ferias' : '13', gross, pension, dependents, { zeroUpToExemptIncome, alimonyDeductionCents: alimony }));
        }
    }
    add('irrf_mensal/negativo', () => calculateMilitaryMonthlyIncomeTax(tax, -1, 0, 0));
    add('irrf_mensal/sem_simplificado', () => calculateMilitaryMonthlyIncomeTax(tax, 650000, 0, 0, { compareSimplified: false }));
    add('irrf_mensal/tabela_ausente', () => calculateMilitaryMonthlyIncomeTax({ ...tax, tabelaIR: '1999' }, 650000, 0, 0));

    for (const [name, input] of Object.entries({
        ano: {}, dia_14: { endDate: '2026-10-14' }, dia_15: { endDate: '2026-10-15' }, ingresso: { startDate: '2026-03-18' }, ingresso_futuro: { startDate: '2027-01-01' },
        saida_antiga: { endDate: '2025-12-31' }, invertido: { startDate: '2026-08-01', endDate: '2026-07-01' }, anterior: { startDate: '2020-01-01' },
        sobrepostos: { unpaidPeriods: [{ id: 'u', start: '2026-04-01', end: '2026-04-15' }, { id: 'v', start: '2026-04-10', end: '2026-04-16' }] },
        periodo_vazio: { unpaidPeriods: [{ id: 'u', start: '', end: '' }] }, periodo_invertido: { unpaidPeriods: [{ id: 'u', start: '2026-04-15', end: '2026-04-01' }] },
        data_invalida: { startDate: '2026-02-30' },
    })) for (const year of [2024, 2026]) add(`avos/${name}/${year}`, () => countThirteenthTwelfths(year, input, 15));

    const candidates = [
        { key: 'padrao', label: 'Padrão', cents: 500000, pensionCents: 500000, byDefault: true },
        { key: 'avulsa', label: 'Avulsa', cents: 12345, medicalCents: 0, byDefault: false }, { key: 'zero', label: 'Zero', cents: 0, byDefault: true },
    ];
    for (const [name, custom] of Object.entries({
        padrao: {}, marcada: { included: { avulsa: true } }, desmarcada: { included: { padrao: false } }, outras: { otherBase: 10.005 }, invalida: { otherBase: -1 }, nao_numero: { otherBase: NaN },
        bruto: { manualGross: 5432.1 }, bruto_zero: { manualGross: 0 }, bruto_invalido: { manualGross: -1 },
    })) {
        add(`composicao/${name}`, () => composeExtraBase(candidates, custom, '13º'));
        add(`bruto_manual/${name}`, () => [manualExtraCents(custom, '13º'), isExtraIncluded(custom, 'avulsa', false)]);
    }
    add('composicao/textos', () => [informedExtraCents(undefined, 'Valor'), informedExtraCents(1.005, 'Valor'), manualExtraWarning('13º')]);
    for (const values of [[1000, 1000, 400], [1000, 1000, 1400], [1500, 1000, 333], [1500, 0, 0], [0, 1000, 500]] as const) add(`base_proporcional/${values}`, () => contributionBase(...values));

    for (const [name, input] of Object.entries(ALIMONY)) for (const [close, source] of [['trunca', rules], ['arredonda', rounded]] as const) {
        add(`pensao/${name}/${close}`, () => {
            const plan = resolveMilitaryAlimony(input, source, '2026-12');
            if (!plan) return plan;
            const rows = alimonyRows(plan, [{ key: 'padrao', label: 'Padrão', cents: 912345, byDefault: true }, { key: 'irrf', label: 'IRRF', cents: 7, byDefault: true }, { key: 'x', label: 'X', cents: 0, byDefault: true }]);
            const steps: number[] = [];
            const solved = solveAlimony(plan, deductible => { steps.push(deductible); return calculateMilitaryMonthlyIncomeTax(tax, 912345, 95796, 0, { alimonyDeductionCents: deductible }); },
                taxCents => plan.mode === 'fixo' ? plan.fixedCents : alimonyShare(plan, 912345 - 95796 - taxCents));
            const amounts = { monthlyCents: solved.alimonyCents, thirteenthCents: 101, vacationCents: 0 };
            return { plan, rows, rowsCents: alimonyRowsCents(rows), steps, solved, included: isAlimonyIncluded(plan, 'nova', false),
                memory: describeMilitaryAlimony(plan, amounts, { thirteenth: true, vacation: true, manualDiscounts: ['Pensao alimenticia'] }) };
        });
    }
    add('pensao/sem_regra', () => resolveMilitaryAlimony(ALIMONY.pct_titulo, rules, '2020-01'));

    const parcel = (code: string, amountCents: number, rest = {}) => ({ code, label: code, amountCents, pensionCents: amountCents, medicalCents: amountCents, taxableCents: amountCents, ...rest });
    const scenarios = {
        abaixo: [parcel('vencimento', 1000000)], acima: [parcel('vencimento', 5000000)], misto: [parcel('vencimento', 3500000), parcel('proLabore', 900000, { pensionCents: 0, medicalCents: 0 })],
        pendente: [parcel('vencimento', 3600000), parcel('dejem', 300000), parcel('desconhecida', 300000)], fora: [parcel('vencimento', 3600000), parcel('diariaAlimentacao', 100000)], zerado: [parcel('vencimento', 0)],
    };
    for (const [name, parcels] of Object.entries(scenarios)) for (const key of ['publicada', 'teto_ligado'] as const) for (const month of ['2026-12', '2027-01', '2020-01']) {
        add(`teto/${name}/${key}/${month}`, () => calculateMilitaryCeiling(configs[key], month, parcels));
    }
    add('teto/texto', () => formatCeilingAmount(3630153));
    return cases;
}
