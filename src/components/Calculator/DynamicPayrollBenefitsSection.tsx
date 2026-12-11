import React from 'react';
import { CalculatorState, CourtConfig } from '../../types';
import { formatCurrency } from '../../utils/calculations';
import { toReferenceMonthIndex } from '../../utils/referenceDateUtils';
import { BenefitHelp, type BenefitHelpKind } from './BenefitHelp';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { PreschoolCard } from './cards/PreschoolCard';
import { PresetGrossSummary } from './PresetGrossSummary';
import { PresetGrossLine, PresetInstance } from './dynamicPayrollForm.helpers';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';
import { resolveBenefitReference, resolveBenefitValueMode } from '../../services/config/benefitReference';

const FIXED_BENEFITS: Array<PresetInstance & { title: string; helpKind: BenefitHelpKind }> = [
    { key: 'aux-transporte-fixed', presetId: 'aux_transporte', title: 'Auxílio-transporte', helpKind: 'transport' },
    { key: 'pre-escolar-fixed', presetId: 'pre_escolar', title: 'Auxílio pré-escolar', helpKind: 'preschool' }
];

interface DynamicPayrollBenefitsSectionProps {
    hidden: boolean;
    state: CalculatorState;
    currentInputs: CalculatorState;
    courtConfig: CourtConfig;
    calculationReady: boolean;
    update: (field: keyof CalculatorState, value: any) => void;
    updateMany: (patch: Partial<CalculatorState>) => void;
    renderPreset: (instance: PresetInstance) => React.ReactNode;
    getPresetGrossLines: (instance: PresetInstance) => PresetGrossLine[];
    styles: any;
}

function BenefitAmountInput({ id, label, value, onChange, styles, needsAmount = false }: {
    id: string; label: string; value?: number; onChange: (value: number | undefined) => void;
    styles: { label: string; input: string };
    needsAmount?: boolean;
}) {
    const field = (
        <div className="w-full max-w-xs">
            <label htmlFor={id} className={styles.label}>{label}</label>
            <input id={id} type="number" min="0" step="0.01" inputMode="decimal"
                className={styles.input} value={value ?? ''}
                aria-describedby={`${id}-ajuda`} onChange={event => {
                    if (event.currentTarget.value === '') onChange(undefined);
                    else if (Number.isFinite(event.currentTarget.valueAsNumber) && event.currentTarget.valueAsNumber >= 0) {
                        onChange(event.currentTarget.valueAsNumber);
                    }
                }}
            />
            <p id={`${id}-ajuda`} className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-400">
                {needsAmount
                    ? 'Informe o valor devido nesta folha.'
                    : 'Apague o valor para voltar à seleção automática. Digite 0 para zerar.'}
            </p>
        </div>
    );
    if (needsAmount) return field;

    return (
        <details>
            <summary className="w-fit cursor-pointer text-body-xs font-semibold text-neutral-600 underline dark:text-neutral-300">
                Alterar valor
            </summary>
            <div className="mt-2">{field}</div>
        </details>
    );
}

function hasFoodAllowanceReference(config: CourtConfig, { anoRef, mesRef }: CalculatorState) {
    const month = toReferenceMonthIndex(mesRef);
    const competence = month ? `${anoRef}-${String(month).padStart(2, '0')}` : undefined;
    return resolveBenefitReference(config, competence).food > 0;
}

export const DynamicPayrollBenefitsSection: React.FC<DynamicPayrollBenefitsSectionProps> = ({
    hidden,
    state,
    currentInputs,
    courtConfig,
    calculationReady,
    update,
    updateMany,
    renderPreset,
    getPresetGrossLines,
    styles
}) => (
    <section id="beneficios" tabIndex={-1} className="space-y-5 scroll-mt-24" hidden={hidden}>
        {state.commissionProfile?.kind === 'external' && (
            <div className={styles.formSection}>
                <label htmlFor="commission-origin-basic-salary" className={styles.label}>
                    Vencimento básico de origem para auxílio-transporte
                </label>
                <input
                    id="commission-origin-basic-salary"
                    className={styles.input}
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    value={state.commissionProfile.originBasicSalary ?? ''}
                    onChange={event => update('commissionProfile', {
                        ...state.commissionProfile,
                        originBasicSalary: event.target.value === '' ? undefined : Number(event.target.value)
                    })}
                />
                <p className="mt-1.5 text-body-xs text-neutral-600 dark:text-neutral-400">Informe o valor documentado quando houver gasto com transporte.</p>
            </div>
        )}
        {FIXED_BENEFITS.map(instance => (
            <section
                key={instance.key}
                id={instance.key}
                tabIndex={-1}
                aria-labelledby={`${instance.key}-titulo`}
                className={`${styles.formSection} ${calculatorTargetClass} space-y-3`}
            >
                <CalculatorCardHeading help={{
                    label: `Sobre ${instance.title}`,
                    content: <BenefitHelp kind={instance.helpKind} courtConfig={courtConfig} orgSlug={courtConfig.orgSlug} state={state} calculationReady={calculationReady} />
                }}>
                    <h3 id={`${instance.key}-titulo`} className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">
                        {instance.title}
                    </h3>
                </CalculatorCardHeading>
                {instance.presetId === 'pre_escolar' ? (
                    <>
                        <PreschoolCard
                            dependents={currentInputs.auxPreEscolarQtd}
                            onDependentsChange={quantity => updateMany({ auxPreEscolarQtd: quantity, auxPreEscolarTotalSalvo: undefined })}
                            quota={calculationReady ? state.cotaPreEscolarAplicada : undefined}
                            total={calculationReady ? state.auxPreEscolarValor : undefined}
                            styles={styles}
                        />
                        <BenefitAmountInput id="cota-pre-escolar-manual" label="Cota pré-escolar por dependente (R$)"
                            value={resolveBenefitValueMode(currentInputs.cotaPreEscolarModo, currentInputs.cotaPreEscolar) === 'manual'
                                ? currentInputs.cotaPreEscolar : undefined}
                            onChange={value => updateMany({ cotaPreEscolar: value ?? 0,
                                cotaPreEscolarModo: value === undefined ? 'auto' : 'manual', auxPreEscolarTotalSalvo: undefined })}
                            styles={styles}
                        />
                    </>
                ) : (
                    <>
                        {renderPreset(instance)}
                        <PresetGrossSummary compact lines={calculationReady ? getPresetGrossLines(instance) : []} />
                    </>
                )}
            </section>
        ))}
        <section
            id="aux-alimentacao-fixed"
            tabIndex={-1}
            aria-labelledby="aux-alimentacao-titulo"
            className={`${styles.formSection} ${calculatorTargetClass} space-y-3`}
        >
            <CalculatorCardHeading help={{
                label: 'Sobre Auxílio-alimentação',
                content: <BenefitHelp kind="food" courtConfig={courtConfig} orgSlug={courtConfig.orgSlug} state={state} calculationReady={calculationReady} />
            }}>
                <h3 id="aux-alimentacao-titulo" className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">
                    Auxílio-alimentação
                </h3>
            </CalculatorCardHeading>
            {state.commissionProfile && (
                <label className={styles.checkboxLabel}>
                    <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={Boolean(state.commissionProfile.receivesFoodAllowance)}
                        onChange={event => update('commissionProfile', { ...state.commissionProfile, receivesFoodAllowance: event.target.checked })}
                    />
                    <span>Recebo auxílio-alimentação nesta folha</span>
                </label>
            )}
            {(!state.commissionProfile || state.commissionProfile.receivesFoodAllowance) && (
                <>
                    <dl className="space-y-2 text-body-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <dt className="text-neutral-600 dark:text-neutral-300">
                                {calculationReady && state.auxAlimentacaoRotulo ? 'Valor proporcional na simulação' : 'Valor na simulação'}
                            </dt>
                            <dd className="font-mono font-semibold text-brand-ink dark:text-white">
                                {calculationReady ? formatCurrency(state.auxAlimentacaoValor ?? 0) : '—'}
                            </dd>
                        </div>
                    </dl>
                    <BenefitAmountInput id="aux-alimentacao-manual" label="Auxílio-alimentação (R$)"
                        value={resolveBenefitValueMode(currentInputs.auxAlimentacaoModo, currentInputs.auxAlimentacao) === 'manual'
                            ? currentInputs.auxAlimentacao : undefined}
                        onChange={value => updateMany({ auxAlimentacao: value ?? 0,
                            auxAlimentacaoModo: value === undefined ? 'auto' : 'manual',
                            auxAlimentacaoProporcional: false, auxAlimentacaoDetalhe: '' })}
                        styles={styles}
                        needsAmount={Boolean(state.commissionProfile?.receivesFoodAllowance)
                            && !hasFoodAllowanceReference(courtConfig, currentInputs)}
                    />
                </>
            )}
        </section>
    </section>
);
