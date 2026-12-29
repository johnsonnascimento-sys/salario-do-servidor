import { GAACTA_OVERTIME_NO_RULE } from '../../../utils/gaactaTexts';
import { getRemunerationLabels } from '../../../utils/remunerationPresentation';
import { CalculatorCardHeading } from '../CalculatorCardHeading';
import { HelpContentLinks } from '../HelpContentLinks';
import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { AlertTriangle, Minus, Plus, SlidersHorizontal } from 'lucide-react';
import type { CalculatorState, CourtConfig } from '../../../types';
import type { LicencaBaseComponent } from '../../../types/licenca';
import { historicalLeaveRule, resolveCompensatoryLeaveRule } from '../../../services/agency/engine/modules/leaveCalculations';
import { getGaactaChoices, resolveGaactaChoice, resolveGaactaRule, usesGaactaFunctionBase } from '../../../services/agency/engine/modules/gaactaCalculations';
import { resolveOrgCapabilities } from '../../../services/config/orgCapabilities';
import { formatCurrency } from '../../../utils/calculations';
import { PresetGrossSummary } from '../PresetGrossSummary';
import { toReferenceMonthIndex } from '../referenceDateUtils';
import { SegmentedChoice } from './DailiesControls';
import { DecimalField, MoneyField } from '../NumericTextField';
import { focusInvalidEntry, unlessInvalidEntry } from '../invalidEntry';

type Variant = 'gaacta' | 'historica' | 'bage';

interface Props {
    state: CalculatorState;
    updateMany: (patch: Partial<CalculatorState>) => void;
    courtConfig: CourtConfig;
    calculationReady: boolean;
    functionValues: Record<string, number>;
    styles: Record<string, string>;
}

const baseOptions = [
    { license: 'vencimento', gaacta: 'gaactaIncideVencimento', label: 'Vencimento básico' },
    { license: 'gaj', gaacta: 'gaactaIncideGAJ', label: 'Gratificação de Atividade Judiciária (GAJ)' },
    { license: 'funcao', gaacta: 'gaactaIncideFuncao', label: 'Cargo em comissão ou função' },
    { license: 'aqTitulo', gaacta: 'gaactaIncideAQTitulo', label: 'AQ Títulos' },
    { license: 'aqTreino', gaacta: 'gaactaIncideAQTreino', label: 'AQ Treinamento' },
    { license: 'gratificacao', gaacta: 'gaactaIncideGrat', label: 'Gratificação específica (GAE / GAS)' },
    { license: 'vpni', gaacta: null, label: 'VPNI' },
    { license: 'ats', gaacta: null, label: 'Adicional por tempo de serviço (ATS)' }
] as const;

const toPoints = (percentage: number) => Math.round(percentage * 10000) / 100;
const formatGaactaPercentage = (percentage: number) =>
    percentage.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 2 });

export function GaactaCompensatoryLeaveCard(props: Props) {
    const { state, updateMany, courtConfig } = props;
    const bage = state.licencaBage;
    const updateBage = (patch: Partial<CalculatorState>) => {
        const next = { dias: 0, incluirAbono: false, ...bage };
        if (patch.licencaDias !== undefined) next.dias = patch.licencaDias;
        if (patch.incluirAbonoLicenca !== undefined) next.incluirAbono = patch.incluirAbonoLicenca;
        if (patch.gaactaManualBase !== undefined) next.baseManual = patch.gaactaManualBase;
        if (patch.gaactaBaseManualValor !== undefined) next.baseManualValor = patch.gaactaBaseManualValor;
        if (patch.gaactaOutrasParcelas !== undefined) next.outrasParcelasBase = patch.gaactaOutrasParcelas;
        if (patch.licencaComposicaoBase !== undefined) next.composicaoBase = patch.licencaComposicaoBase;
        if (patch.licencaDiasElegiveis !== undefined) next.diasElegiveis = patch.licencaDiasElegiveis;
        if (patch.licencaResidenciaConfirmada !== undefined) next.residenciaConfirmada = patch.licencaResidenciaConfirmada;
        updateMany({ licencaBage: next, ...(patch.commissionProfile ? { commissionProfile: patch.commissionProfile } : {}) });
    };
    const bageState: CalculatorState = { ...state, licencaModalidade: 'lotacao_bage',
        licencaDias: bage?.dias ?? 0, baseLicenca: 'auto',
        gaactaManualBase: bage?.baseManual ?? false, gaactaBaseManualValor: bage?.baseManualValor ?? 0,
        gaactaOutrasParcelas: bage?.outrasParcelasBase ?? 0,
        incluirAbonoLicenca: bage?.incluirAbono ?? false, licencaComposicaoBase: bage?.composicaoBase,
        licencaDiasElegiveis: bage?.diasElegiveis, licencaResidenciaConfirmada: bage?.residenciaConfirmada,
        licencaComplementoBase: undefined, licencaValor: state.licencaBageValor ?? 0 };
    const orgCaps = resolveOrgCapabilities(courtConfig);
    const scCaps = orgCaps.specialCompensation;
    const showBage = Boolean(bage) ||
        scCaps.localCompensatoryLeaveId === 'lotacao_bage' ||
        courtConfig.compensatoryLeaveRules?.versions.some(rule => rule.id === 'lotacao_bage');
    const showGaacta = scCaps.gaactaAvailable || Boolean(courtConfig.gaactaRules?.enabled) || Boolean(state.gaactaAtivo);
    const showHistoricalLicense = scCaps.historicalLicenseAvailable || (state.licencaDias > 0);
    if (!showGaacta && !showHistoricalLicense && !showBage) {
        if (orgCaps.career.normativeProfile === 'mpu') {
            return null;
        }
        return (
            <section className={props.styles.formSection} aria-label="Gratificações e licenças específicas">
                <h4 className={props.styles.innerBoxTitle}>Gratificações e licenças específicas de tribunal</h4>
                <p className="text-body-sm text-neutral-600 dark:text-neutral-300">
                    A GAACTA e as licenças compensatórias (como cumulação de acervo ou lotação específica) dependem de regulamento próprio de cada tribunal e não estão ativas na Regra geral do PJU.
                </p>
                <p className="mt-2 text-body-xs text-neutral-500 dark:text-neutral-400">
                    Para simular regras locais, escolha o seu tribunal no seletor do topo, ou lance uma verba manual em Créditos Eventuais → Adicionar crédito avulso.
                </p>
            </section>
        );
    }
    return <div className="space-y-4">
        {showGaacta && <IndependentBenefitCard {...props} variant="gaacta" />}
        {showHistoricalLicense && <IndependentBenefitCard {...props} variant="historica" state={{ ...state, licencaModalidade: 'historica' }} />}
        {showBage && <details id="licenca-bage-card" tabIndex={-1} open={Boolean(bage?.dias)} className="scroll-mt-24">
            <summary className="min-h-11 cursor-pointer rounded-lg border border-neutral-200 p-3 text-body font-semibold dark:border-neutral-700"
                onClick={event => {
                    const details = event.currentTarget.parentElement as HTMLDetailsElement;
                    if (details.open && focusInvalidEntry()) event.preventDefault();
                }}>
                Licença por lotação e residência em Bagé
            </summary>
            <IndependentBenefitCard {...props} variant="bage" state={bageState} updateMany={updateBage} />
        </details>}
    </div>;
}

function IndependentBenefitCard({ state, updateMany, courtConfig, calculationReady, functionValues, styles, variant }: Props & { variant: Variant }) {
    const id = useId();
    const [licenseSelected, setLicenseSelected] = useState(false);
    const previousDays = useRef(0);
    const [draft, setDraft] = useState<Partial<CalculatorState> | null>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const customizeRef = useRef<HTMLButtonElement>(null);
    const restoreFocus = useRef(false);
    const editing = draft !== null;

    useLayoutEffect(() => {
        if (editing) headingRef.current?.focus();
        else if (restoreFocus.current) {
            restoreFocus.current = false;
            customizeRef.current?.focus();
        }
    }, [editing]);

    const { specialCompensation: scCaps, overtime: overtimeCaps } = resolveOrgCapabilities(courtConfig);
    const overtimeNotice = overtimeCaps.gaactaIncompatibilityReference
        ? 'A GAACTA e as horas extras só podem ser acumuladas no recesso judiciário.' : overtimeCaps.gaactaCumulationNote ?? GAACTA_OVERTIME_NO_RULE;
    const gaactaAvailable = Boolean(state.gaactaAtivo || courtConfig.gaactaRules?.enabled || scCaps.gaactaAvailable);
    const isGaacta = variant === 'gaacta';
    const mode = isGaacta ? (state.gaactaAtivo ? 'gaacta' : 'none') : (state.licencaDias > 0 || licenseSelected ? 'licenca' : 'none');
    const title = isGaacta ? 'GAACTA — Gratificação por Atuação de Alta Complexidade, Técnica e Administrativa' : variant === 'bage' ? 'Licença compensatória — Bagé (Resolução STM nº 366/2025)'
        : scCaps.historicalLicenseTitle;
    const month = toReferenceMonthIndex(state.mesRef);
    const competence = month ? `${state.anoRef}-${String(month).padStart(2, '0')}` : '';
    const rule = resolveGaactaRule(courtConfig, competence, state.funcao, state.gaactaLotacao, state.gaactaPercentualInformado);
    const maxPercentage = isGaacta && courtConfig.gaactaRules?.percentageEditable
        ? resolveGaactaRule(courtConfig, competence, state.funcao, state.gaactaLotacao)?.percentage : undefined;
    const functionOnlyBase = isGaacta && usesGaactaFunctionBase(courtConfig, state.commissionProfile?.kind);
    const gaactaChoices = isGaacta ? getGaactaChoices(courtConfig, state.funcao, competence) : [];
    const gaactaChoice = resolveGaactaChoice(gaactaChoices, state.gaactaLotacao);
    const choicePending = mode === 'gaacta' && gaactaChoices.length > 0 && !gaactaChoice;
    const localLicense = variant === 'bage';
    const localRule = resolveCompensatoryLeaveRule(courtConfig, state.licencaModalidade, competence);
    const licenseDivisor = courtConfig.payrollRules?.monthDayDivisor;
    const historicalRule = variant === 'historica' ? historicalLeaveRule(courtConfig, competence) : undefined;
    let validityWarning = '';
    if (competence && mode === 'licenca' && !localLicense) {
        if (scCaps.historicalLicenseStart && competence < scCaps.historicalLicenseStart) {
            validityWarning = scCaps.historicalStartWarning || 'A licença compensatória histórica ainda não estava vigente nesta competência.';
        } else if (scCaps.historicalLicenseEnd && competence >= scCaps.historicalLicenseEnd) {
            validityWarning = scCaps.historicalEndWarning || 'Esta competência é posterior ao período do regime histórico de licença compensatória.';
        } else if (historicalRule?.eligibleFunctions && !state.commissionProfile && !historicalRule.eligibleFunctions.includes(state.funcao.toLowerCase())) {
            const levels = historicalRule.eligibleFunctions.map(code => code.toUpperCase().replace(/^CJ/, 'CJ-'));
            validityWarning = `A norma prevê esta licença só para ${levels.slice(0, -1).join(', ')} e ${levels.at(-1)}. A simulação continua, mas confirme o direito com o órgão.`;
        }
    }
    if (competence && mode === 'gaacta' && !rule && !choicePending) {
        validityWarning = scCaps.gaactaStart && competence < scCaps.gaactaStart && scCaps.gaactaBeforeStartWarning
            ? scCaps.gaactaBeforeStartWarning
            : 'Não há regra de GAACTA cadastrada e vigente para esta competência no órgão selecionado.';
    }
    if (mode === 'gaacta' && rule?.notice) validityWarning = rule.notice;
    if (mode === 'licenca' && localLicense) {
        validityWarning = !localRule ? 'Não há regra cadastrada para esta modalidade e competência.' : '';
    }
    const licenseDays = state.licencaDias || 0;
    const setLicenseDays = (days: number) => updateMany({ licencaDias: Math.max(0, localLicense ? days : Math.floor(days)) });
    const hasOvertime = state.heTotal > 0 || state.heQtd50 > 0 || state.heQtd100 > 0 ||
        state.overtimeEntries.some(entry => entry.qtd50 > 0 || entry.qtd100 > 0 || Number(entry.valorBrutoManual) > 0);

    const outsideCeiling = isGaacta && Boolean(courtConfig.gaactaRules?.valueCeiling) && (hasOvertime || (state.adicionalNoturnoTotal ?? 0) > 0);

    const setEnabled = (enabled: boolean) => {
        if (isGaacta) {
            updateMany({ gaactaAtivo: enabled });
            return;
        }
        if (!enabled) previousDays.current = state.licencaDias;
        setLicenseSelected(enabled);
        updateMany({ licencaDias: enabled ? previousDays.current : 0 });
    };

    const form = { ...state, ...draft };
    const edit = (patch: Partial<CalculatorState>) => setDraft(current => ({ ...current, ...patch }));
    const setLicensePart = (key: LicencaBaseComponent, checked: boolean) => edit({
        licencaComposicaoBase: {
            ...form.licencaComposicaoBase,
            parcelas: { ...form.licencaComposicaoBase?.parcelas, [key]: checked }
        }
    });
    const closeEditor = (apply: boolean) => {
        if (apply && draft) updateMany(draft);
        restoreFocus.current = true;
        setDraft(null);
    };
    const creditOptions = state.rubricasExtras.filter(rubrica => rubrica.tipo === 'C');
    const ceilingCut = isGaacta && calculationReady && courtConfig.gaactaRules?.valueCeiling ? state.gaactaCorteTeto ?? 0 : 0;
    const lines = calculationReady ? [
        ...(isGaacta && state.gaactaAtivo ? [
            { label: 'Base apurada da GAACTA', value: state.gaactaBaseCalculo },
            ...(rule ? [{ label: 'Percentual da GAACTA', value: 0, displayValue: formatGaactaPercentage(maxPercentage === undefined ? state.gaactaPercentual || rule.percentage : rule.percentage) }] : []),
            ...(ceilingCut > 0 ? [{ label: 'Corte pelo teto do funcionalismo', value: ceilingCut, isDiscount: true }] : []),
            { label: 'Total da GAACTA', value: state.gaactaValor }
        ] : []),
        ...(mode === 'licenca' ? [
            { label: 'Dias a indenizar', value: 0, displayValue: String(state.licencaDias) },
            { label: 'Divisor mensal', value: 0, displayValue: String(licenseDivisor ?? '—') },
            { label: 'Abono estimado na base', value: 0, displayValue: state.incluirAbonoLicenca ? 'Incluído' : 'Excluído' },
            { label: 'Total da licença', value: state.licencaValor }
        ] : [])
    ] : [];
    const inputLabel = 'text-body-xs text-neutral-600 dark:text-neutral-300';
    const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-neutral-300 px-4 py-2 text-body font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary-700 dark:border-neutral-600';

    const baseFunction = mode === 'licenca' && form.baseLicenca !== 'auto' ? form.baseLicenca : state.funcao;
    const manualBaseEnabled = form.gaactaManualBase && !functionOnlyBase;
    const manualBaseValue = form.gaactaBaseManualValor;
    const otherBaseParts = form.gaactaOutrasParcelas;
    const editManualBase = (enabled: boolean) => edit({ gaactaManualBase: enabled });
    const editManualBaseValue = (value: number) => edit({ gaactaBaseManualValor: value });
    const editOtherBaseParts = (value: number) => edit({ gaactaOutrasParcelas: value });
    const baseValues: Partial<Record<LicencaBaseComponent, number>> = calculationReady ? {
        vencimento: state.vencimento,
        gaj: state.gaj,
        funcao: functionValues[baseFunction] ?? 0,
        aqTitulo: state.aqTituloValor,
        aqTreino: state.aqTreinoValor,
        vpni: (state.vpni_lei || 0) + (state.vpni_decisao || 0),
        ats: state.ats
    } : {};
    const labels = getRemunerationLabels(state.remunerationModel);
    const modeLabel = title;
    const check = (label: string, checked: boolean, onChange: (checked: boolean) => void, value?: number, key = label) => (
        <label key={key} className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={checked} onChange={event => onChange(event.target.checked)} />
            <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <span className="min-w-0 break-words text-body-xs text-neutral-700 dark:text-neutral-300">{label}</span>
                {value !== undefined && <span className="shrink-0 font-mono text-body-xs font-semibold text-neutral-600 dark:text-neutral-400">
                    {formatCurrency(value)}
                </span>}
            </span>
        </label>
    );

    return (
        <section id={isGaacta ? 'gaacta-card' : localLicense ? undefined : 'licenca-historica-card'} tabIndex={-1} className={`${styles.formSection} space-y-4`} aria-labelledby={`${id}-title`}>
            <CalculatorCardHeading help={{ label: `Cálculo, normas e vigência: ${title}`, content: <>
                <p className="font-semibold">Cálculo, normas e vigência</p>
                {isGaacta && <p><strong>GAACTA.</strong> Gratificação por Atuação de Alta Complexidade, Técnica e Administrativa {courtConfig.gaactaRules?.openToAll ? 'para quem exerce as atividades previstas na norma' : 'para ocupantes de cargos em comissão nas condições da norma aplicável'}. {rule
                    ? <>Na competência selecionada, o percentual é de <strong>{formatGaactaPercentage(rule.percentage)} sobre a remuneração</strong>.</>
                    : gaactaChoices.length > 0 ? 'O percentual depende da resposta que você marcar no card.'
                    : 'Não há percentual de GAACTA cadastrado e vigente para este órgão na competência selecionada.'}</p>}
                <p>Em <strong>Personalizar cálculo</strong>, você pode conferir as parcelas da base da simulação, como {labels.base.toLowerCase()}{labels.hasGratification && ', ' + labels.gratification}, cargo em comissão e adicional de qualificação.{isGaacta && ' A GAACTA também permite informar uma base manual.'}</p>
                {!isGaacta && <p><strong>Licença Compensatória.</strong> A indenização é proporcional aos dias informados. A simulação usa <strong>base selecionada ÷ divisor mensal{licenseDivisor ? ` (${licenseDivisor})` : ''} × dias a indenizar</strong>. A base é composta pelas parcelas marcadas em <strong>Personalizar cálculo</strong>, com abono de permanência estimado se essa opção estiver marcada.</p>}
                {scCaps.normativeProfile === 'stm' ? <>
                    {localLicense && <p>A licença por lotação e residência em Bagé (Resolução STM nº 366/2025, arts. 6º a 8º e 12) tem efeitos financeiros desde janeiro de 2025. Férias, recesso, feriados e afastamentos com a remuneração mantida contam. Conversão sujeita a homologação e disponibilidade orçamentária. A base exclui férias e 13º.</p>}
                    {!localLicense && <p>A Resolução STM nº 376, de 6 de agosto de 2025, previu a licença por cumulação de acervo, com efeitos a partir de 1º de julho de 2025.</p>}
                    {!localLicense && <p>A Resolução STM nº 397, de 19 de junho de 2026, revogou a Resolução STM nº 376/2025 e instituiu a GAACTA, com efeitos financeiros a partir de 1º de junho de 2026.</p>}
                </> : scCaps.normativeProfile === 'cjf' ? <>
                    <p>A <a className="underline" href="https://www.cjf.jus.br/publico/biblioteca/Res_986-2026.pdf" target="_blank" rel="noopener noreferrer">Resolução CJF nº 986/2026</a> instituiu a GAACTA nas estruturas do Conselho da Justiça Federal, com efeitos financeiros desde 1º de junho de 2026 (art. 7º).</p>
                    <p>A <a className="underline" href="https://www.cjf.jus.br/publico/biblioteca/Res_987-2026.pdf" target="_blank" rel="noopener noreferrer">Resolução CJF nº 987/2026</a> instituiu a GAACTA na Justiça Federal de 1º e 2º graus (TRFs e seções judiciárias). Os efeitos financeiros começam em 1º de junho de 2026 para CJ-2 a CJ-4 e em 1º de janeiro de 2027 para CJ-1, com antecipação possível se houver orçamento (art. 7º).</p>
                    <p><strong>CJ-1 nos TRFs, de junho a dezembro de 2026:</strong> a simulação aceita a GAACTA, mas o pagamento depende dessa antecipação. Confirme com o órgão.</p>
                    {isGaacta && <p>As Resoluções CJF nº <a className="underline" href="https://www.stj.jus.br/internet_docs/biblioteca/clippinglegislacao/Res_1.001_2026_CJF.pdf" target="_blank" rel="noopener noreferrer">1.001/2026</a> (Conselho) e nº <a className="underline" href="https://www.stj.jus.br/internet_docs/biblioteca/clippinglegislacao/Res_1.006_2026_CJF.pdf" target="_blank" rel="noopener noreferrer">1.006/2026</a> (1º e 2º graus) mantêm a GAACTA nos afastamentos contados como efetivo exercício, menos na licença para capacitação, e a incluem na base do 13º.</p>}
                    <p>O art. 6º da Resolução nº 986/2026 revogou a <a className="underline" href="https://www.cjf.jus.br/publico/biblioteca/Res_965-2025.pdf" target="_blank" rel="noopener noreferrer">Resolução CJF nº 965/2025</a>, que disciplinava as funções relevantes singulares e fundamentava a licença compensatória para ocupantes de CJ-2 a CJ-4 no Conselho. O art. 6º da Resolução nº 987/2026 revogou a Resolução CJF nº 971/2025, que tratava da Justiça Federal de 1º e 2º graus.</p>
                </> : <p>{rule?.reference || 'A vigência da GAACTA segue a regra cadastrada para o órgão e a competência selecionados.'}</p>}
                {isGaacta && scCaps.gaactaNotes.map(note => <p key={note}>{note}</p>)}
                <HelpContentLinks
                    guides={['como-e-calculado-salario-pju', 'teto-constitucional-abate-teto']}
                    tables={['pju']}
                />
            </> }}>
                <h4 id={`${id}-title`} className={`${styles.innerBoxTitle} !mb-0`}>{title}</h4>
            </CalculatorCardHeading>
            {validityWarning && <div role="status" className="flex items-start gap-2 rounded-xl border border-warning-200 bg-warning-50 p-3 text-body-xs text-warning-800 dark:border-warning-800 dark:bg-warning-950/30 dark:text-warning-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{validityWarning}</p>
            </div>}

            {!editing ? <>
                <label className={styles.checkboxLabel}>
                    <input type="checkbox" className={styles.checkbox} checked={mode !== 'none'}
                        disabled={isGaacta && !gaactaAvailable} onChange={event => setEnabled(event.target.checked)} />
                    <span>{isGaacta ? 'Incluir GAACTA' : localLicense ? 'Incluir licença de Bagé' : scCaps.historicalLicenseToggleLabel}</span>
                </label>
                {mode === 'gaacta' && gaactaChoices.length > 1 && <div>
                    <p className={styles.label} aria-hidden="true">{courtConfig.gaactaRules?.choiceLabel}</p>
                    <SegmentedChoice legend={courtConfig.gaactaRules?.choiceLabel ?? ''} value={gaactaChoice}
                        options={gaactaChoices.map(choice => ({ value: choice.id, label: choice.label }))}
                        onChange={value => updateMany({ gaactaLotacao: value })} />
                    {choicePending && <p role="status" className={`mt-1 ${inputLabel}`}>Escolha uma opção para calcular a GAACTA.</p>}
                </div>}
                {mode === 'gaacta' && maxPercentage !== undefined && <div className="max-w-xs">
                    <label htmlFor={`${id}-percentual`} className={styles.label}>Percentual da GAACTA (%)</label>
                    <DecimalField id={`${id}-percentual`} className={styles.input}
                        value={state.gaactaPercentualInformado ?? toPoints(maxPercentage)}
                        onValue={value => updateMany({ gaactaPercentualInformado: value === undefined ? undefined
                            : Math.min(toPoints(maxPercentage), value) })} />
                </div>}
                {mode === 'licenca' && localLicense && <div className="space-y-3">
                        <p className={inputLabel}>{localRule?.reference}</p>
                        <p className={inputLabel}>A indenização não sofre IR nem PSS nesta simulação. Seus dias, base e valor são independentes das demais verbas.</p>
                </div>}
                {mode === 'licenca' && !localLicense && state.commissionProfile && <label className={styles.checkboxLabel}>
                    <input type="checkbox" className={styles.checkbox} checked={state.commissionProfile.compensatoryLeaveEligible === true}
                        onChange={event => updateMany({ commissionProfile: { ...state.commissionProfile!, compensatoryLeaveEligible: event.target.checked } })} />
                    <span>Confirmo o direito à licença compensatória na competência indicada.</span>
                </label>}
                {mode === 'licenca' && !localLicense && state.commissionProfile && courtConfig.commission?.compensatoryLeave?.documentedGross && <div>
                    <label htmlFor={`${id}-gross-license`} className={styles.label}>Valor bruto documentado da licença na folha do Judiciário</label>
                    <MoneyField id={`${id}-gross-license`} className={styles.input}
                        value={state.commissionProfile.compensatoryLeaveDocumentedGross}
                        onValue={value => {
                            if (state.commissionProfile) updateMany({ commissionProfile: { ...state.commissionProfile, compensatoryLeaveDocumentedGross: value } });
                        }} />
                </div>}
                {mode === 'licenca' && (localLicense || !courtConfig.commission?.compensatoryLeave?.documentedGross) && state.commissionProfile?.kind === 'external' &&
                    (state.commissionProfile.payment !== 'judiciary' || state.commissionProfile.cjOption === 'full') && <div>
                    <label htmlFor={`${id}-origin-license`} className={styles.label}>Remuneração permanente de origem para a base da licença</label>
                    <MoneyField id={`${id}-origin-license`} className={styles.input}
                        value={state.commissionProfile.compensatoryLeaveOriginRemuneration}
                        onValue={value => {
                            if (state.commissionProfile?.kind === 'external') updateMany({ commissionProfile: { ...state.commissionProfile, compensatoryLeaveOriginRemuneration: value } });
                        }} />
                    <p className={inputLabel}>Informe o valor documentado. A parcela será considerada somente na base desta licença.</p>
                </div>}
                {mode === 'licenca' && <div className="max-w-xs">
                    <label htmlFor={`${id}-dias`} className={styles.label}>Dias a indenizar</label>
                    <div className="flex items-center gap-2">
                        <button type="button" aria-label="Diminuir dias a indenizar" disabled={licenseDays <= 0}
                            className={`${button} w-11 shrink-0 px-0 disabled:opacity-40`} onClick={() => setLicenseDays(licenseDays - 1)}>
                            <Minus size={16} aria-hidden="true" />
                        </button>
                        <div className="min-w-0 flex-1">
                            <DecimalField id={`${id}-dias`} value={licenseDays || undefined} placeholder="0"
                                className={`${styles.input} min-w-0 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                                onValue={value => setLicenseDays(value ?? 0)} />
                        </div>
                        <button type="button" aria-label="Aumentar dias a indenizar"
                            disabled={historicalRule?.maxDays !== undefined && licenseDays >= historicalRule.maxDays}
                            className={`${button} w-11 shrink-0 px-0 disabled:opacity-40`} onClick={() => setLicenseDays(licenseDays + 1)}>
                            <Plus size={16} aria-hidden="true" />
                        </button>
                    </div>
                </div>}
                {mode === 'gaacta' && hasOvertime && !(overtimeCaps.gaactaIncompatibilityReference && state.gaactaRecesso) && <p role="status" className={overtimeCaps.gaactaIncompatibilityReference ? 'text-body-xs font-semibold text-error-700 dark:text-error-300' : inputLabel}>
                    {overtimeNotice}
                </p>}
                {mode === 'gaacta' && ceilingCut > 0 && <p role="status" className={inputLabel}>
                    A GAACTA conta no teto do funcionalismo. O valor cheio seria {formatCurrency(state.gaactaValor + ceilingCut)}, {state.gaactaValor > 0 ? `mas só ${formatCurrency(state.gaactaValor)} cabem até o teto.` : 'mas a remuneração já chegou ao teto.'}
                </p>}
                {mode === 'gaacta' && outsideCeiling && <p role="status" className={inputLabel}>
                    Horas extras e adicional noturno não entram nesta conta do teto, porque a norma não diz se contam. Confira com o tribunal.
                </p>}
                {mode && mode !== 'none' && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-3 dark:border-neutral-700">
                    <p className="text-body font-semibold">{calculationReady ? formatCurrency(mode === 'gaacta' ? state.gaactaValor : state.licencaValor) : 'Total aguardando cálculo'}</p>
                    <button type="button" ref={customizeRef} className={button} onClick={() => setDraft({})}>
                        <SlidersHorizontal size={16} aria-hidden="true" /> Personalizar cálculo
                    </button>
                </div>}
                <PresetGrossSummary compact lines={lines}>
                    {mode === 'licenca' && <p className={inputLabel}>
                        A simulação divide a base selecionada pelo divisor mensal e multiplica o resultado pelos dias a indenizar.
                    </p>}
                </PresetGrossSummary>
            </> : <section className="space-y-6" aria-labelledby={`${id}-customize`}>
                <h5 id={`${id}-customize`} ref={headingRef} tabIndex={-1} className="text-lg font-semibold focus-visible:outline focus-visible:outline-2">
                    Personalizar {modeLabel}
                </h5>
                <section className="space-y-3" aria-labelledby={`${id}-composition`}>
                    <h6 id={`${id}-composition`} className="text-body font-semibold">Composição da base ({modeLabel})</h6>
                    <p className="text-body-xs text-neutral-500 dark:text-neutral-400">A base é dinâmica. Os créditos que você adicionar em outras páginas podem influenciar o cálculo conforme as parcelas selecionadas aqui.</p>
                    {mode === 'licenca' && <p className="text-body-xs text-neutral-500 dark:text-neutral-400">Marque os créditos avulsos que deseja incluir na base da licença para esta simulação.</p>}
                    {(mode === 'gaacta' || localLicense) && !functionOnlyBase && check('Informar valor fixo para a base', manualBaseEnabled, editManualBase)}
                    {(mode === 'gaacta' || localLicense) && manualBaseEnabled ? <div>
                        <label htmlFor={`${id}-base-manual`} className={styles.label}>Base manual (R$)</label>
                        <MoneyField id={`${id}-base-manual`} className={styles.input}
                            value={manualBaseValue || undefined} onValue={value => editManualBaseValue(value ?? 0)} />
                    </div> : functionOnlyBase ? <p className="text-body-xs text-neutral-700 dark:text-neutral-300">Para quem foi cedido ao órgão, a base é só o valor do CJ ou da FC{calculationReady ? `: ${formatCurrency(state.gaactaBaseCalculo)}` : ''}.</p>
                    : <div className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700 [&>label]:py-3">
                        {baseOptions.map(({ license, gaacta, label: defaultLabel }) => {
                            if (license === 'gaj' && !labels.hasGratification) return null;
                            const label = license === 'gaj' && labels.gratification !== 'GAJ' ? labels.gratification
                                : license === 'vencimento' && labels.base !== 'Vencimento Básico' ? labels.base : defaultLabel;
                            if (mode === 'licenca') return check(label, form.licencaComposicaoBase?.parcelas?.[license] !== false,
                                checked => setLicensePart(license, checked), baseValues[license], license);
                            if (!gaacta) return null;
                            const checked = gaacta === 'gaactaIncideGrat' ? form[gaacta] === true : form[gaacta] !== false;
                            return check(label, checked, value => edit({ [gaacta]: value }), baseValues[license], license);
                        })}
                        {mode === 'licenca' ? check('Incluir abono estimado', form.incluirAbonoLicenca, checked => edit({ incluirAbonoLicenca: checked }))
                            : check('Abono de permanência, quando ativo', form.gaactaIncideAbono, checked => edit({ gaactaIncideAbono: checked }),
                                calculationReady && state.recebeAbono ? state.abonoPermanencia : undefined)}
                        {creditOptions.map((rubrica, index) => {
                            const selected = mode === 'licenca' ? form.licencaComposicaoBase?.rubricas?.[rubrica.id] === true
                                : form.gaactaRubricasInclusas?.[rubrica.id] !== false;
                            return check(rubrica.descricao.trim() || `Crédito avulso ${index + 1}`, selected, checked => {
                                if (mode === 'licenca') edit({ licencaComposicaoBase: {
                                    ...form.licencaComposicaoBase,
                                    rubricas: { ...form.licencaComposicaoBase?.rubricas, [rubrica.id]: checked }
                                } });
                                else edit({ gaactaRubricasInclusas: { ...form.gaactaRubricasInclusas, [rubrica.id]: checked } });
                            }, rubrica.valor, `credit-${rubrica.id}`);
                        })}
                    </div>}
                    {(mode === 'gaacta' || localLicense) && !manualBaseEnabled && !functionOnlyBase && <div className="flex flex-col justify-between gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-700 sm:flex-row sm:items-center">
                        <label htmlFor={`${id}-ajustes`} className={inputLabel}>Outras parcelas da base</label>
                        <div className="relative w-full sm:w-44">
                            <span className="absolute left-3 top-2.5 font-mono text-body-xs text-neutral-500" aria-hidden="true">R$</span>
                            <MoneyField id={`${id}-ajustes`}
                                className={`${styles.input} pl-9 py-1.5 text-right font-mono text-body-xs`}
                                value={otherBaseParts || undefined} onValue={value => editOtherBaseParts(value ?? 0)} />
                        </div>
                    </div>}
                </section>
                {mode === 'gaacta' && (hasOvertime || (overtimeCaps.gaactaIncompatibilityReference && form.gaactaRecesso)) && <div className="space-y-2">
                    <p className={inputLabel}>{overtimeNotice}</p>
                    {overtimeCaps.gaactaIncompatibilityReference && check('Período de recesso judiciário', form.gaactaRecesso, checked => edit({ gaactaRecesso: checked }))}
                </div>}
                <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-700">
                    <button type="button" className={button} onClick={() => closeEditor(false)}>Cancelar</button>
                    <button type="button" className={`${button} bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900`}
                        onClick={unlessInvalidEntry(() => closeEditor(true))}>Aplicar ajustes</button>
                </div>
            </section>}
        </section>
    );
}
