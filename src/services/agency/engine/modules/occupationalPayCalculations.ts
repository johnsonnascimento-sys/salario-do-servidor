import { specificCreditParts } from '../../../../utils/specificCredits';
import type { CourtConfig } from '../../../../types';
import type { ExternalCommissionProfile } from '../../../../types/commissionProfile';
import type { OccupationalCompositionItem, OccupationalModality, OccupationalPayEntry, OccupationalPayInput, OccupationalPayMemory, OccupationalPayMonth } from '../../../../types/occupationalPay';
import type { IAgencyCalculationParams } from '../types';
import { resolveMonth, validCompetence } from '../../../config/monthlyRule';
import { resolveOrgCapabilities, isVrAqPeriod, isAqTitleAllowedForCareer, isSpecificGratificationAllowedForCareer } from '../../../config/orgCapabilities';
import { calculateTrainingAq, getPeriodData, normalizeAQPercent } from './baseCalculations';
import { isNoFunction } from './configRules';
import { resolveCommissionPay } from './commissionCalculations';
import { calculateSecondaryGratification } from '../remunerationModel';
import { getSpecificGratificationRate, isActiveSpecificGratification } from '../../../../utils/gratificationSelection';

export const OCCUPATIONAL_RRA_KEY = 'occupationalPay';
export const occupationalRraKey = (entryId?: string) => entryId && entryId !== 'occupational-legacy'
    ? `occupational:${entryId}` : OCCUPATIONAL_RRA_KEY;
export const OCCUPATIONAL_LABELS: Record<OccupationalModality, string> = {
    minimum: 'Grau mínimo', medium: 'Grau médio', maximum: 'Grau máximo',
    xray: 'Trabalhos com raios X ou substâncias radioativas',
    ionizing_min: 'Irradiação ionizante — grau mínimo',
    ionizing_med: 'Irradiação ionizante — grau médio',
    ionizing_max: 'Irradiação ionizante — grau máximo',
    danger: 'Adicional de periculosidade',
    hardship: 'Adicional de atividade penosa',
};

const isIonizingModality = (modality: OccupationalModality | ''): boolean =>
    modality === 'ionizing_min' || modality === 'ionizing_med' || modality === 'ionizing_max';

const isInaccumulableOccupational = (modality: OccupationalModality | ''): boolean =>
    modality === 'minimum' || modality === 'medium' || modality === 'maximum'
    || modality === 'xray' || modality === 'danger' || isIonizingModality(modality);

const entryCompetences = (entry: OccupationalPayInput, competence: string): string[] =>
    entry.competenciasEA?.length ? entry.competenciasEA : [competence];

export const isDangerPayEnabled = (config?: Pick<CourtConfig, 'dangerPayEnabled' | 'federalDangerPay'>) =>
    config?.dangerPayEnabled === true && Boolean(config.federalDangerPay?.versions?.length);

export const isHardshipPayEnabled = (config?: Pick<CourtConfig, 'hardshipPayEnabled' | 'federalHardshipPay'>) =>
    config?.hardshipPayEnabled === true && Boolean(config.federalHardshipPay?.versions?.length);

export const usesCjfOccupationalRule = (config: CourtConfig | undefined) =>
    resolveOrgCapabilities(config).occupationalPay.usesCjfCommissionReference;

export function occupationalConfirmationKey(input: OccupationalPayInput | OccupationalPayInput[], competence: string,
    config: CourtConfig | undefined, profile: ExternalCommissionProfile | undefined) {
    const entries = Array.isArray(input) ? input : [input];
    return JSON.stringify([
        competence, config?.orgSlug, profile?.kind, profile?.kind === 'external' ? [
            profile.originLink, profile.pensionRegime, profile.withholdingMonthly, profile.payment, profile.cjOption,
        ] : undefined,
        entries.map((entry, index) => {
            const months = entry.competenciasEA?.length ? [...entry.competenciasEA].sort() : [competence];
            return [
                'id' in entry ? entry.id : index,
                entry.modality, entry.basicSalary, entry.requisitionConfirmed,
                months.map(month => [
                    month, resolveMonth(config?.federalOccupationalPay?.versions, month),
                    resolveMonth(config?.federalHardshipPay?.versions, month),
                    resolveMonth(config?.cjfOccupationalPay?.versions, month),
                    resolveMonth(config?.analystC13Salary?.versions, month),
                    resolveMonth(config?.pjuOccupationalCeiling?.versions, month),
                ]),
            ];
        }),
    ]);
}

const positive = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value > 0;
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const pending = (reason: string): OccupationalPayMemory => ({ status: 'pending', reason });

type ThirteenthInputs = Pick<IAgencyCalculationParams, 'tipoCalculo' | 'thirteenthPayroll' | 'adiant13Venc'
    | 'adiant13FC' | 'segunda13Venc' | 'segunda13FC' | 'segunda13ModoVenc' | 'segunda13ModoFC'>;

const hasLegacyThirteenthEntries = (params: ThirteenthInputs) =>
    [params.adiant13Venc, params.adiant13FC, params.segunda13Venc, params.segunda13FC].some(value => value > 0)
    || [params.segunda13ModoVenc, params.segunda13ModoFC].some(mode => mode !== undefined && mode !== 'excluir');

export function hasActiveOccupationalThirteenthReference(params: ThirteenthInputs): boolean {
    if (params.tipoCalculo && params.tipoCalculo !== 'comum') return true;
    if (params.thirteenthPayroll === undefined) return hasLegacyThirteenthEntries(params);
    return Boolean(params.thirteenthPayroll?.firstSelected || params.thirteenthPayroll?.secondSelected);
}

export function occupationalPeriodicReferenceKey(competence: string, orgSlug: string | undefined, modality: OccupationalPayInput['modality']) {
    return JSON.stringify([competence, orgSlug, modality]);
}

export function buildOccupationalComposicaoBase(
    params: Pick<IAgencyCalculationParams, 'agencyConfig' | 'funcao' | 'aqTituloPerc' | 'aqTituloVR' | 'aqTreinoPerc' | 'aqTreinoVR' | 'gratEspecificaTipo' | 'abonoPermanencia' | 'rubricasExtras' | 'specificCreditAmounts'> & Partial<Pick<IAgencyCalculationParams, 'cargo' | 'padrao' | 'periodo' | 'performancePoints' | 'commissionProfile'>> & { funcaoValor?: number },
    basicSalary: number,
    composicaoBase?: Record<string, boolean>,
): OccupationalCompositionItem[] {
    const config = params.agencyConfig;
    const periodo = params.periodo ?? 0;
    const periodData = config?.payrollRules ? getPeriodData(periodo, config) : undefined;
    const caps = resolveOrgCapabilities(config);
    const cargo = params.cargo ?? '';
    const specificGratificationAllowed = isSpecificGratificationAllowedForCareer(
        caps.specificGratification.normativeProfile,
        cargo,
        params.gratEspecificaTipo,
    );
    const specificGratificationRate = getSpecificGratificationRate(params.gratEspecificaTipo, config);
    const baseVencimento = Number.isFinite(basicSalary) ? Math.max(0, basicSalary) : 0;
    const secondary = calculateSecondaryGratification(
        { cargo, padrao: params.padrao ?? '', performancePoints: params.performancePoints },
        baseVencimento,
        config,
    );
    const gaj = secondary.amount;
    // Sem vínculo de carreira, a retribuição depende da opção do vínculo e chega apurada.
    const funcaoValor = params.funcaoValor ?? (params.commissionProfile ? 0 : periodData?.funcoes[params.funcao] ?? 0);
    const valorVR = params.commissionProfile ? 0 : periodData?.valorVR ?? 0;
    const aqVR = isVrAqPeriod(periodo, config);
    const aqTituloAllowed = isAqTitleAllowedForCareer(caps.aq.titleOptions, cargo, params.aqTituloPerc);
    const aqTituloVal = aqVR
        ? valorVR * (params.aqTituloVR ?? 0)
        : (aqTituloAllowed ? baseVencimento * normalizeAQPercent(params.aqTituloPerc ?? 0) : 0);
    const aqTreinoVal = aqVR ? valorVR * (params.aqTreinoVR ?? 0) : calculateTrainingAq(baseVencimento, params.aqTreinoPerc, config);
    const gratVal = specificGratificationAllowed && isActiveSpecificGratification(params.gratEspecificaTipo)
        ? baseVencimento * specificGratificationRate
        : 0;
    const abonoVal = params.abonoPermanencia ?? 0;

    const item = (key: string, label: string, valor: number, padrao = false): OccupationalCompositionItem => ({
        key,
        label,
        valor: Number.isFinite(valor) ? Math.max(0, valor) : 0,
        selecionado: composicaoBase?.[key] ?? padrao,
    });

    return [
        item('vencimento', secondary.model.baseLabel, baseVencimento, true),
        ...(secondary.model.hasSecondaryGratification
            ? [item('gaj', secondary.model.gratificationLabel || 'GAJ', gaj)]
            : []),
        item('funcao', 'Função / Cargo em Comissão (FC/CJ)', funcaoValor),
        item('aqTitulo', 'AQ Títulos', aqTituloVal),
        item('aqTreino', 'AQ Treinamento', aqTreinoVal),
        item('grat', 'GAE / GAS', gratVal),
        item('abono', 'Abono de Permanência', abonoVal),
        ...specificCreditParts(params.specificCreditAmounts).map(part => item(part.key, part.label, part.valor)),
        ...(params.rubricasExtras || []).filter(r => r.tipo === 'C').map((r, index) =>
            item(`rubrica:${r.id}`, r.descricao?.trim() || `Crédito Dinâmico #${index + 1}`, Number(r.valor) || 0)),
    ];
}

/** The user supplies the recognized classification; this module resolves the payment rule only. */
export function calculateOccupationalPay(params: IAgencyCalculationParams): OccupationalPayMemory | undefined {
    const input = params.occupationalPay;
    if (!input) return;
    const config = params.agencyConfig;
    const competence = params.competencia;
    const modality = input.modality;
    if (!validCompetence(competence) || !Object.prototype.hasOwnProperty.call(OCCUPATIONAL_LABELS, modality)) {
        return pending('Informe a competência e o grau ou a modalidade reconhecidos no ato de concessão.');
    }
    const cjf = usesCjfOccupationalRule(config);
    const occCaps = resolveOrgCapabilities(config).occupationalPay;
    const strictInaccumulable = occCaps.inaccumulableOccupationalModalities;
    const link = params.commissionProfile?.kind ?? 'effective';
    const danger = modality === 'danger';
    const hardship = modality === 'hardship';
    const ionizing = isIonizingModality(modality);
    if (danger) {
        if (!isDangerPayEnabled(config) || link !== 'effective') {
            return pending('A periculosidade está disponível somente para servidores efetivos dos órgãos habilitados.');
        }
        if (input.dangerNoPssOption !== true) {
            return pending('Em Ajustar tributação, confirme que não optou por incluir o adicional de periculosidade na base do PSS.');
        }
        if ((input.tax && input.tax !== 'mensal') || input.competenciasEA !== undefined) {
            return pending('O cálculo de periculosidade está disponível para a folha mensal da competência, sem retroativo.');
        }
        if (!resolveMonth(config?.pjuOccupationalCeiling?.versions, competence)) {
            return pending('Falta a classificação da periculosidade para o teto remuneratório nesta competência.');
        }
    }
    if (hardship) {
        if (!isHardshipPayEnabled(config)) {
            return pending('O adicional de atividade penosa está disponível apenas nos órgãos habilitados.');
        }
        if (input.hardshipNoPssOption !== true) {
            return pending('Em Ajustar tributação, selecione Sem incidência no PSS conforme o art. 4º da Resolução CJF nº 954/2025.');
        }
        if ((input.tax && input.tax !== 'mensal') || input.competenciasEA !== undefined) {
            return pending('O cálculo de penosidade está disponível para a folha mensal da competência, sem retroativo.');
        }
        if (!resolveMonth(config?.pjuOccupationalCeiling?.versions, competence)) {
            return pending('Falta a classificação da penosidade para o teto remuneratório nesta competência.');
        }
    }
    if (link !== 'effective' && !cjf) return pending('Falta regra para o vínculo informado neste órgão.');
    if (link === 'external' && input.requisitionConfirmed !== true) {
        return pending('Confirme que o ato reconhece o vínculo como requisitado para aplicar a regra do CJF.');
    }
    const tax = input.tax ?? 'mensal';
    if (!['mensal', 'rra', 'excluir'].includes(tax)) return pending('Selecione a tributação do adicional.');
    if (tax === 'excluir' && !input.exclusionReference?.trim()) {
        return pending('Informe a referência do documento que fundamenta a exclusão de IR.');
    }
    const originalMonths = input.competenciasEA;
    if ((tax === 'rra' || originalMonths) && (!originalMonths?.length ||
        originalMonths.some(month => !validCompetence(month) || month > competence) ||
        new Set(originalMonths).size !== originalMonths.length)) {
        return pending('Informe competências de origem válidas e distintas para apurar o retroativo.');
    }

    const historical = Boolean(originalMonths?.some(month => month !== competence));
    const externalRgps = params.commissionProfile?.kind === 'external' && params.commissionProfile.pensionRegime === 'rgps';
    const confirmationEntries = Array.isArray(params.occupationalPayEntries) ? params.occupationalPayEntries : [input];
    const confirmationKey = externalRgps
        ? occupationalConfirmationKey(confirmationEntries, competence, config, params.commissionProfile)
        : undefined;

    const code = danger ? 'periculosidade' : hardship ? 'penosidade' : modality === 'xray' ? 'raiosX' : ionizing ? 'irradiacaoIonizante' : 'insalubridade';
    const duplicate = params.rubricasExtras?.some(rubric => {
        if (rubric.tipo !== 'C' || !(rubric.valor > 0)) return false;
        const name = rubric.descricao.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const knownCode = rubric.pensionRubricId?.toLowerCase();
        if (strictInaccumulable && isInaccumulableOccupational(modality)) {
            return /insalubridade|periculosidade|irradiac[aã]o\s*ionizante|radiac[aã]o\s*ionizante|raios?\s*[- ]?x|substancias radioativas/.test(name)
                || knownCode === 'insalubridade' || knownCode === 'periculosidade' || knownCode === 'raiosx' || knownCode === 'irradiacaoionizante';
        }
        if (code === 'raiosX') return /raios?\s*[- ]?x|substancias radioativas/.test(name) || knownCode === 'raiosx';
        if (code === 'irradiacaoIonizante') return /irradiac[aã]o\s*ionizante|radiac[aã]o\s*ionizante/.test(name) || knownCode === 'irradiacaoionizante';
        if (code === 'penosidade') return /penosidade|atividade penosa/.test(name) || knownCode === 'penosidade';
        return /insalubridade|periculosidade/.test(name) || knownCode === 'insalubridade' || knownCode === 'periculosidade';
    });
    if (duplicate) return pending(code === 'penosidade'
        ? 'Revise a rubrica manual antes de calcular. O adicional de atividade penosa deve ser lançado uma única vez.'
        : strictInaccumulable
            ? 'Revise a rubrica manual antes de calcular. Lance cada crédito uma única vez. A combinação de modalidades ocupacionais na mesma competência exige conferência.'
            : 'Revise a rubrica manual antes de calcular. Insalubridade e periculosidade são inacumuláveis e o mesmo crédito deve ser lançado uma única vez.');

    const lookupRule = (month: string) => danger
        ? resolveMonth(config?.federalDangerPay?.versions, month)
        : hardship
            ? resolveMonth(config?.federalHardshipPay?.versions, month)
            : resolveMonth(config?.federalOccupationalPay?.versions, month);
    const paymentRule = lookupRule(competence);
    if (!paymentRule?.incomeTaxSource?.trim()) return pending('Falta regra federal de tributação vigente na competência da folha.');
    const funpresp = link === 'effective' && ((params.funprespParticipacao ?? 'nao') !== 'nao' ||
        params.funprespFacul > 0 || (params.funprespFaculValor ?? 0) > 0);
    const includeInFunpresp = funpresp && !historical && input.noFunprespOption === false;
    if (funpresp && (!paymentRule.funprespSource?.trim() || (input.noFunprespOption !== true && !includeInFunpresp))) {
        return pending('Confirme se a opção de incluir esta verba na Funpresp está ausente ou marque a inclusão mensal.');
    }
    if ((danger || hardship) && (params.ferias1_3 > 0 || params.feriasAntecipadas || params.thirteenthPayroll !== undefined ||
        (params.tipoCalculo && params.tipoCalculo !== 'comum') || hasLegacyThirteenthEntries(params))) {
        return pending('Conferir a incidência deste adicional na remuneração de referência das férias ou do 13º antes de concluir a folha.');
    }
    if (!danger && !hardship && hasActiveOccupationalThirteenthReference(params)) {
        const confirmation = occupationalPeriodicReferenceKey(competence, config?.orgSlug ?? params.orgSlug, modality);
        if (input.periodicReferenceExclusions?.thirteenth !== confirmation) {
            return pending('No card Insalubridade, confira a composição do 13º salário e confirme se este lançamento fica fora da referência.');
        }
    }

    const inputBase = link === 'exclusive_cj' ? undefined : input.basicSalary;
    if (link !== 'exclusive_cj' && !positive(inputBase)) return pending('Informe o vencimento básico aplicável, maior que zero.');
    let rgpsSource: string | undefined;
    if (link === 'exclusive_cj' || externalRgps) {
        if (historical) return pending('A contribuição ao RGPS sobre o retroativo exige apuração por competência de origem.');
        if (link === 'external' && input.externalRgpsConfirmation !== confirmationKey) {
            return pending('Confirme que o INSS documentado da folha já considera a nova parcela.');
        }
        rgpsSource = resolveMonth(config?.cjfOccupationalPay?.versions, competence)?.rgpsSource;
        if (!rgpsSource?.trim()) return pending('Falta fonte da contribuição ao RGPS para este vínculo.');
    }

    const currentReference = link !== 'effective' ? resolveMonth(config?.analystC13Salary?.versions, competence) : undefined;
    const composicaoBase = buildOccupationalComposicaoBase(
        params.commissionProfile
            ? { ...params, funcaoValor: isNoFunction(params.funcao, config) ? 0 : resolveCommissionPay(params).funcaoValor }
            : params,
        link === 'exclusive_cj' ? (currentReference?.amount ?? 0) : (inputBase ?? 0),
        input.composicaoBase,
    );
    const vencimentoSelected = composicaoBase.find(item => item.key === 'vencimento')?.selecionado ?? true;
    const extraBase = composicaoBase
        .filter(item => item.key !== 'vencimento' && item.selecionado)
        .reduce((sum, item) => sum + item.valor, 0);

    const untaxed = (key: string) => input.irPorVerba?.[key] === false;
    const untaxedExtraBase = composicaoBase
        .filter(item => item.key !== 'vencimento' && item.selecionado && untaxed(item.key))
        .reduce((sum, item) => sum + item.valor, 0);
    let valorSemIR = 0;

    const months: OccupationalPayMonth[] = [];
    for (const month of originalMonths ? [...originalMonths].sort() : [competence]) {
        const federal = lookupRule(month);
        const rates: Partial<Record<OccupationalModality, number>> | undefined = federal?.rates;
        const percentage = rates?.[modality as OccupationalModality];
        if (!federal || federal.pss !== false || !federal.pssSource?.trim() || !positive(percentage) || percentage > 100) {
            return pending(`Faltam percentual ou incidências federais confirmados para ${month}.`);
        }
        const cjfRule = cjf ? resolveMonth(config?.cjfOccupationalPay?.versions, month) : undefined;
        if (cjf && (!cjfRule || cjfRule.externalBase !== 'limited_origin' || cjfRule.exclusiveBase !== 'reference')) {
            return pending(`Falta a regra do CJF vigente em ${month}.`);
        }
        const reference = link !== 'effective' ? resolveMonth(config?.analystC13Salary?.versions, month) : undefined;
        if (link !== 'effective' && !positive(reference?.amount)) return pending(`Falta a tabela vigente do Analista Judiciário C13 para ${month}.`);
        const vencimentoMonth = link === 'exclusive_cj' ? reference!.amount : Math.min(inputBase!, reference?.amount ?? Infinity);
        const base = (vencimentoSelected ? vencimentoMonth : 0) + extraBase;
        const amount = round(base * percentage / 100);
        if (!positive(amount)) return pending('O valor do adicional precisa ser maior que zero após o arredondamento.');
        // O vencimento muda conforme o mês de origem; a parte sem IR acompanha cada mês.
        const untaxedBase = (vencimentoSelected && untaxed('vencimento') ? vencimentoMonth : 0) + untaxedExtraBase;
        valorSemIR = round(valorSemIR + round(untaxedBase * percentage / 100));
        months.push({ competence: month, base, percentage, amount,
            federalSource: ionizing && federal.ionizingSource ? federal.ionizingSource : federal.source,
            cjfSource: cjfRule?.source,
            salaryReference: reference && { amount: reference.amount, source: reference.source }, pssSource: federal.pssSource });
    }
    const amount = round(months.reduce((sum, month) => sum + month.amount, 0));
    const funprespOption: Extract<OccupationalPayMemory, { status: 'ready' }>['funprespOption'] = includeInFunpresp
        ? { amount }
        : undefined;
    return {
        status: 'ready', modality: modality as OccupationalModality, code, competence, link, inputBase, months,
        label: danger ? OCCUPATIONAL_LABELS.danger : hardship ? OCCUPATIONAL_LABELS.hardship : code === 'raiosX'
            ? 'Gratificação por trabalhos com raios X ou substâncias radioativas'
            : code === 'irradiacaoIonizante' ? 'Adicional de irradiação ionizante' : 'Adicional de insalubridade',
        amount, tax, ...(valorSemIR > 0 ? { valorSemIR } : {}),
        incomeTaxSource: paymentRule.incomeTaxSource, funprespSource: funpresp ? paymentRule.funprespSource : undefined,
        funprespOption,
        rgpsSource, exclusionReference: tax === 'excluir' ? input.exclusionReference?.trim() : undefined,
        competenciasEA: tax === 'rra' ? months.map(month => month.competence) : undefined,
        composicaoBase,
    };
}

export function calculateOccupationalPayEntries(params: IAgencyCalculationParams): OccupationalPayMemory[] {
    const entries: OccupationalPayEntry[] = Array.isArray(params.occupationalPayEntries)
        ? params.occupationalPayEntries
        : params.occupationalPay ? [{ ...params.occupationalPay, id: 'occupational-legacy' }] : [];
    const strictInaccumulable = resolveOrgCapabilities(params.agencyConfig).occupationalPay.inaccumulableOccupationalModalities;
    const competence = params.competencia ?? '';
    return entries.flatMap(entry => {
        if (entry.modality === 'danger') {
            const duplicates = entries.filter(other => other.modality === 'danger').length > 1;
            const overlappingUnhealthy = entries.some(other =>
                (other.modality === 'minimum' || other.modality === 'medium' || other.modality === 'maximum') &&
                (!other.competenciasEA?.length || other.competenciasEA.includes(competence)));
            if (duplicates || overlappingUnhealthy) {
                return [{ ...pending(duplicates
                    ? 'Mantenha apenas um lançamento de periculosidade na competência da folha.'
                    : 'Escolha insalubridade ou periculosidade para a mesma competência de origem.'), entryId: entry.id }];
            }
        }
        if (strictInaccumulable && isInaccumulableOccupational(entry.modality)) {
            const entryMonths = new Set(entryCompetences(entry, competence));
            const conflicting = entries.some(other =>
                other !== entry && isInaccumulableOccupational(other.modality) &&
                entryCompetences(other, competence).some(month => entryMonths.has(month)));
            if (conflicting) {
                return [{ ...pending('O simulador exige conferência da combinação de modalidades ocupacionais na mesma competência de origem.'), entryId: entry.id }];
            }
        }
        if (entry.modality === 'hardship' && entries.filter(other => other.modality === 'hardship').length > 1) {
            return [{ ...pending('Mantenha apenas um lançamento de penosidade na competência da folha.'), entryId: entry.id }];
        }
        const memory = calculateOccupationalPay({ ...params, occupationalPay: entry, occupationalPayEntries: entries });
        return memory ? [{ ...memory, entryId: entry.id }] : [];
    });
}
