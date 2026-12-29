import { orgStatusLabel } from '../../services/config/orgStatusLabel';
import React, { useEffect, useMemo, useRef } from 'react';
import { ArrowLeftRight, Info, Scale } from 'lucide-react';
import { AdjustmentScheduleEntry, CalculatorState, CourtConfig } from '../../types';
import { resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { CompetenceCeiling } from './CompetenceCeiling';
import { HelpContentLinks } from './HelpContentLinks';
import {
    compareReferencePoints,
    parseReferencePointFromDate, parseReferencePointFromKey,
    pickPeriodFromScheduleByReference, pickMaxReferencePoint, pickMinReferencePoint, toReferenceMonthIndex
} from './referenceDateUtils';

interface GlobalSettingsProps {
    state: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    courtConfig: CourtConfig;
    styles: any;
    preserveRestoredGlobals?: boolean;
    onOpenOrgSwitcher?: () => void;
    isGeneralHubProfile?: boolean;
}

const getMonthLabel = (monthIndex: number) =>
    new Intl.DateTimeFormat('pt-BR', { month: 'long' })
        .format(new Date(2024, monthIndex, 1))
        .toUpperCase();

const monthLabelByNumber = (monthNumber: number) => getMonthLabel(Math.max(0, Math.min(11, monthNumber - 1)));

const isOfficialLink = (source?: string): source is string => Boolean(source && /^https:\/\//i.test(source));
const formatScheduleDate = (date: string) => date.split('-').reverse().join('/');
const isAdjustmentLawEntry = (entry: AdjustmentScheduleEntry, adjustmentLawUrl: string) =>
    entry.status_source === adjustmentLawUrl;

const clampReference = (
    target: { year: number; month: number },
    minRef: { year: number; month: number } | null,
    maxRef: { year: number; month: number } | null
) => {
    let current = target;

    if (minRef && compareReferencePoints(current, minRef) < 0) {
        current = { ...minRef };
    }

    if (maxRef && compareReferencePoints(current, maxRef) > 0) {
        current = { ...maxRef };
    }

    return current;
};

export const GlobalSettings: React.FC<GlobalSettingsProps> = ({
    state,
    update,
    courtConfig,
    styles,
    preserveRestoredGlobals = false,
    onOpenOrgSwitcher,
    isGeneralHubProfile = false,
}) => {

    const schedules = useMemo(
        () => [...(courtConfig.adjustment_schedule || [])].sort((a, b) => a.period - b.period),
        [courtConfig.adjustment_schedule]
    );

    const foodAllowanceOptions = useMemo(
        () => courtConfig.menus?.food_allowance || [],
        [courtConfig.menus?.food_allowance]
    );

    const preschoolAllowanceOptions = useMemo(
        () => courtConfig.menus?.preschool_allowance || [],
        [courtConfig.menus?.preschool_allowance]
    );

    const pssKeys = useMemo(() => Object.keys(courtConfig.historico_pss || {}), [courtConfig.historico_pss]);
    const irKeys = useMemo(() => Object.keys(courtConfig.historico_ir || {}), [courtConfig.historico_ir]);

    const referenceBounds = useMemo(() => {
        const pssPoints = pssKeys
            .map(parseReferencePointFromKey)
            .filter((v): v is { year: number; month: number } => !!v);
        const irPoints = irKeys
            .map(parseReferencePointFromKey)
            .filter((v): v is { year: number; month: number } => !!v);
        const foodPoints = foodAllowanceOptions
            .map(option => parseReferencePointFromKey(option.label))
            .filter((v): v is { year: number; month: number } => !!v);
        const preschoolPoints = preschoolAllowanceOptions
            .map(option => parseReferencePointFromKey(option.label))
            .filter((v): v is { year: number; month: number } => !!v);
        const schedulePoints = schedules
            .map(schedule => parseReferencePointFromDate(schedule.date || ''))
            .filter((v): v is { year: number; month: number } => !!v);

        const minSets = [pssPoints, irPoints, foodPoints, preschoolPoints, schedulePoints].filter(set => set.length > 0);
        const maxSetsPreferred = [pssPoints, foodPoints, preschoolPoints, schedulePoints].filter(set => set.length > 0);
        const maxSets = maxSetsPreferred.length ? maxSetsPreferred : minSets;

        if (!minSets.length || !maxSets.length) {
            return {
                min: null as { year: number; month: number } | null,
                max: null as { year: number; month: number } | null
            };
        }

        const minCandidates = minSets
            .map(set => pickMinReferencePoint(set))
            .filter((v): v is { year: number; month: number } => !!v);
        const maxCandidates = maxSets
            .map(set => pickMaxReferencePoint(set))
            .filter((v): v is { year: number; month: number } => !!v);

        const strictMin = pickMaxReferencePoint(minCandidates);
        const strictMax = pickMaxReferencePoint(maxCandidates);
        const salaryReferenceMin = pickMinReferencePoint(schedulePoints);

        if (!strictMin || !strictMax) {
            return {
                min: null as { year: number; month: number } | null,
                max: null as { year: number; month: number } | null
            };
        }

        const minPoint = salaryReferenceMin || strictMin;
        const maxPoint = strictMax;

        return {
            min: compareReferencePoints(minPoint, maxPoint) <= 0 ? minPoint : maxPoint,
            max: maxPoint
        };
    }, [pssKeys, irKeys, foodAllowanceOptions, preschoolAllowanceOptions, schedules]);

    const monthOptions = useMemo(() => Array.from({ length: 12 }, (_, idx) => getMonthLabel(idx)), []);
    const lastReferenceKeyRef = useRef('');
    const preserveRestoredGlobalsRef = useRef(preserveRestoredGlobals);

    useEffect(() => {
        preserveRestoredGlobalsRef.current = preserveRestoredGlobals;
        if (preserveRestoredGlobals) {
            lastReferenceKeyRef.current = '';
        }
    }, [preserveRestoredGlobals]);

    const rawReferenceMonth = toReferenceMonthIndex(state.mesRef) || 12;
    const rawReferenceYear = Number.isFinite(state.anoRef) ? state.anoRef : new Date().getFullYear();
    const restoredReferenceRef = useRef(`${state.anoRef}:${state.mesRef}`);
    const preserveSavedReference = preserveRestoredGlobals &&
        restoredReferenceRef.current === `${state.anoRef}:${state.mesRef}`;
    const clampedReference = preserveSavedReference
        ? { year: rawReferenceYear, month: rawReferenceMonth }
        : clampReference(
            { year: rawReferenceYear, month: rawReferenceMonth },
            referenceBounds.min,
            referenceBounds.max
        );

    const allowedYears = useMemo(() => {
        if (!referenceBounds.min || !referenceBounds.max) {
            return [clampedReference.year];
        }

        const years: number[] = [];
        for (let year = referenceBounds.min.year; year <= referenceBounds.max.year; year += 1) {
            years.push(year);
        }
        if (!years.includes(clampedReference.year)) {
            years.push(clampedReference.year);
            years.sort((a, b) => a - b);
        }
        return years;
    }, [referenceBounds.min, referenceBounds.max, clampedReference.year]);

    const allowedMonths = useMemo(() => {
        const minMonth = referenceBounds.min && clampedReference.year === referenceBounds.min.year
            ? referenceBounds.min.month
            : 1;
        const maxMonth = referenceBounds.max && clampedReference.year === referenceBounds.max.year
            ? referenceBounds.max.month
            : 12;

        return monthOptions
            .map((label, index) => ({ label, month: index + 1 }))
            .filter((item) => (item.month >= minMonth && item.month <= maxMonth) ||
                (preserveSavedReference && item.month === clampedReference.month));
    }, [referenceBounds.min, referenceBounds.max, clampedReference.year, clampedReference.month, monthOptions, preserveSavedReference]);

    useEffect(() => {
        if (clampedReference.year !== state.anoRef) {
            update('anoRef', clampedReference.year);
        }

        const monthLabel = monthLabelByNumber(clampedReference.month);
        if (state.mesRef !== monthLabel) {
            update('mesRef', monthLabel);
        }
    }, [clampedReference.year, clampedReference.month, state.anoRef, state.mesRef, update]);

    useEffect(() => {
        const referenceKey = `${clampedReference.year}-${clampedReference.month}-${state.simularDerrubadaVeto ? '1' : '0'}-${schedules.length}`;
        if (lastReferenceKeyRef.current === referenceKey) {
            return;
        }
        lastReferenceKeyRef.current = referenceKey;

        if (preserveRestoredGlobalsRef.current) {
            preserveRestoredGlobalsRef.current = false;
            return;
        }

        const nextPeriod = pickPeriodFromScheduleByReference(
            schedules,
            clampedReference.year,
            clampedReference.month,
            !!state.simularDerrubadaVeto
        );
        if (nextPeriod !== null && nextPeriod !== state.periodo) {
            update('periodo', nextPeriod);
        }
    }, [
        clampedReference.year,
        clampedReference.month,
        state.simularDerrubadaVeto,
        schedules,
        state.periodo,
        update
    ]);

    const currentScheduleEntry = schedules.find(entry => entry.period === state.periodo);
    const currentScheduleDate = currentScheduleEntry?.date;
    const vetoedSchedules = schedules.filter(entry => entry.vetoed);
    const firstVetoReference = pickMinReferencePoint(vetoedSchedules.flatMap(entry => {
        const reference = parseReferencePointFromDate(entry.date || '');
        return reference ? [reference] : [];
    }));
    const showProjectionControl = firstVetoReference !== null && clampedReference.year >= firstVetoReference.year;
    const projectionApplied = Boolean(currentScheduleEntry?.vetoed || currentScheduleEntry?.status === 'projected');
    const orgCaps = resolveOrgCapabilities(courtConfig);
    const careerCap = orgCaps.career;
    const hasStatutoryCareer = careerCap.normativeProfile === 'pju' || careerCap.normativeProfile === 'mpu';
    const lawAdjustmentEntry = hasStatutoryCareer
        ? schedules.find(entry => isAdjustmentLawEntry(entry, careerCap.adjustmentLawUrl))
        : undefined;
    const lawAdjustmentReference = parseReferencePointFromDate(lawAdjustmentEntry?.date || '');
    const beforeLawAdjustment = lawAdjustmentReference && compareReferencePoints(clampedReference, lawAdjustmentReference) < 0;
    const scheduleSource = currentScheduleEntry?.status_source;
    const normativeSource = isOfficialLink(scheduleSource) ? scheduleSource : undefined;
    const vetoEntry = projectionApplied ? currentScheduleEntry : vetoedSchedules[0];
    const vetoHeading = (vetoEntry?.vetoed ? vetoEntry.veto_reference : undefined) ?? 'Projeção de reajuste salarial';
    const selectedCompetence = `${String(clampedReference.month).padStart(2, '0')}/${clampedReference.year}`;

    return (
        <div className={styles.formSection}>
            {(onOpenOrgSwitcher || courtConfig.orgStatus) && (
                <div className="mb-5 rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 dark:border-neutral-800 dark:bg-neutral-900/70">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-overline text-neutral-500 dark:text-neutral-400">Órgão da simulação</p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2">
                                <span className="text-body font-bold text-brand-ink dark:text-white">
                                    {courtConfig.orgName || courtConfig.orgShortName || courtConfig.orgSlug}
                                </span>
                                <span className="rounded-full border border-brand-blue/25 bg-brand-blue/10 px-2.5 py-0.5 text-caption font-semibold text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/15 dark:text-brand-sky">
                                    {orgStatusLabel(courtConfig.orgStatus ?? 'active', isGeneralHubProfile)}
                                </span>
                            </div>
                        </div>
                        {onOpenOrgSwitcher && <button
                            type="button"
                            onClick={onOpenOrgSwitcher}
                            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3.5 py-1.5 text-body-xs font-semibold text-neutral-800 transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:hover:border-brand-sky dark:hover:text-brand-sky"
                        >
                            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Alterar</span>
                        </button>}
                    </div>
                    {isGeneralHubProfile && (
                        <p className="mt-2.5 flex items-start gap-2 border-t border-neutral-200 pt-2.5 text-body-xs text-neutral-600 dark:border-neutral-800 dark:text-neutral-300">
                            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
                            <span>
                                Aplica as regras comuns do PJU (Lei nº 11.416/2006) e da Lei nº 8.112/1990. Verbas de regulamento local (diárias, penosidade, adicional noturno, GECC, GAACTA e licenças locais) ficam desabilitadas; use Créditos Eventuais → Adicionar crédito avulso para lançamentos manuais.
                            </span>
                        </p>
                    )}
                </div>
            )}
            <CalculatorCardHeading help={{ label: 'Enquadramento normativo da competência', content: (
                <div className="space-y-2" aria-live="polite">
                    <p><strong>Enquadramento normativo de {selectedCompetence}</strong></p>
                    {projectionApplied ? (
                        <p>
                            A tabela salarial inclui uma <strong>projeção de reajuste</strong>{currentScheduleDate && ` com efeitos simulados a partir de ${formatScheduleDate(currentScheduleDate)}`}.
                            {currentScheduleEntry?.vetoed && ' A parcela integra um cenário de eventual derrubada do veto.'}
                            {currentScheduleEntry?.vetoed && normativeSource && <> <a className="underline" href={normativeSource} target="_blank" rel="noreferrer">{currentScheduleEntry.veto_reference ?? 'Fonte do veto'}</a>.</>}
                        </p>
                    ) : lawAdjustmentEntry && currentScheduleEntry === lawAdjustmentEntry ? (
                        <p>
                            A simulação usa os valores de vencimento básico, cargos em comissão e funções comissionadas reajustados pela{' '}
                            <a className="underline" href={careerCap.adjustmentLawUrl} target="_blank" rel="noreferrer">{careerCap.adjustmentLawLabel}</a>,
                            que alterou a <a className="underline" href={careerCap.careerLawUrl} target="_blank" rel="noreferrer">{careerCap.careerLawLabel}</a>{' '}
                            {currentScheduleDate && `com efeitos remuneratórios a partir de ${formatScheduleDate(currentScheduleDate)}`}.
                        </p>
                    ) : (
                        <p>
                            A simulação usa a tabela salarial do órgão para esta competência
                            {currentScheduleDate && `, com referência em ${formatScheduleDate(currentScheduleDate)}`}.
                            {hasStatutoryCareer && <> As carreiras são regidas pela <a className="underline" href={careerCap.careerLawUrl} target="_blank" rel="noreferrer">{careerCap.careerLawLabel}</a>.</>}
                            {normativeSource && <> <a className="underline" href={normativeSource} target="_blank" rel="noreferrer">Fonte da tabela aplicada</a>.</>}
                            {beforeLawAdjustment && lawAdjustmentEntry?.date && <> O reajuste da <a className="underline" href={careerCap.adjustmentLawUrl} target="_blank" rel="noreferrer">{careerCap.adjustmentLawLabel}</a> começa em {formatScheduleDate(lawAdjustmentEntry.date)}.</>}
                        </p>
                    )}
                    <HelpContentLinks
                        guides={careerCap.normativeProfile === 'pju' ? ['como-e-calculado-salario-pju'] : undefined}
                        tables={careerCap.normativeProfile === 'mpu'
                            ? ['mpu', 'irrf', 'pss']
                            : careerCap.normativeProfile === 'pju'
                                ? ['pju', 'irrf', 'pss']
                                : ['irrf', 'pss']}
                    />
                </div>
            ) }}>
                <label htmlFor="payroll-month" className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">Competência do holerite</label>
            </CalculatorCardHeading>
            <div className="mt-3 flex max-w-md gap-2.5">
                <select
                    id="payroll-month"
                    aria-label="Mês da folha"
                    className={`${styles.input} min-w-0 flex-1`}
                    value={monthLabelByNumber(clampedReference.month)}
                    onChange={e => update('mesRef', e.target.value)}
                >
                    {allowedMonths.map(item => (
                        <option key={item.label} value={item.label}>{item.label}</option>
                    ))}
                </select>

                <select
                    id="payroll-year"
                    aria-label="Ano da folha"
                    className={`${styles.input} !w-24 shrink-0 font-mono tabular-nums font-semibold sm:!w-28`}
                    value={clampedReference.year}
                    onChange={e => update('anoRef', Number(e.target.value))}
                >
                    {allowedYears.map(year => (
                        <option key={year} value={year}>{year}</option>
                    ))}
                </select>
            </div>
            <p className="mt-2 text-body-xs text-neutral-600 dark:text-neutral-400">
                Seleciona automaticamente as tabelas salariais, faixas de IR, PSS e auxílios da época.
            </p>

            <CompetenceCeiling config={courtConfig} year={clampedReference.year} month={clampedReference.month} />

            {(showProjectionControl || projectionApplied) && (
                <div className="relative z-10 mt-4 rounded-xl border border-warning-300/70 bg-warning-50/80 dark:border-warning-700/50 dark:bg-warning-900/20 p-4 space-y-3">
                    <div className="flex items-start gap-3">
                        <Scale className="w-5 h-5 text-warning-700 dark:text-warning-300 shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="space-y-1">
                            <h4 className="text-body-sm font-bold text-warning-900 dark:text-warning-200">
                                {vetoHeading}
                            </h4>
                            <p className="text-body-xs text-warning-800 dark:text-warning-200/90 leading-relaxed">
                                {showProjectionControl
                                    ? 'As parcelas vetadas entram na simulação somente no modo de projeção e a partir das datas previstas no projeto.'
                                    : 'Os valores desta competência incluem uma projeção de reajuste salarial.'}
                            </p>
                        </div>
                    </div>

                    <div className="pt-2.5 border-t border-warning-300/50 dark:border-warning-700/40 flex items-center justify-between flex-wrap gap-3">
                        {showProjectionControl && <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={!!state.simularDerrubadaVeto}
                                onChange={(e) => update('simularDerrubadaVeto', e.target.checked)}
                                className="w-4 h-4 rounded border-warning-400 text-warning-600 accent-warning-600 focus:ring-warning-500/30"
                            />
                            <span className="text-body-xs font-semibold text-warning-900 dark:text-warning-200">
                                Simular projeção com eventual derrubada do veto
                            </span>
                        </label>}

                        {projectionApplied && (
                            <span className="text-body-xs font-mono font-bold text-warning-900 dark:text-warning-200 bg-warning-200/70 dark:bg-warning-800/50 px-2.5 py-0.5 rounded-full">
                                Projeção ativa nesta competência
                            </span>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
