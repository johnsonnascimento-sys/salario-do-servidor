import React from 'react';
import { CalculatorState, CourtConfig } from '../../types';
import { formatCurrency } from '../../utils/calculations';
import { BenefitHelp, type BenefitHelpKind } from './BenefitHelp';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { PreschoolCard } from './cards/PreschoolCard';
import { PresetGrossSummary } from './PresetGrossSummary';
import { PresetGrossLine, PresetInstance } from './dynamicPayrollForm.helpers';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';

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
    renderPreset: (instance: PresetInstance) => React.ReactNode;
    getPresetGrossLines: (instance: PresetInstance) => PresetGrossLine[];
    styles: any;
}

export const DynamicPayrollBenefitsSection: React.FC<DynamicPayrollBenefitsSectionProps> = ({
    hidden,
    state,
    currentInputs,
    courtConfig,
    calculationReady,
    update,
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
                    <PreschoolCard
                        dependents={currentInputs.auxPreEscolarQtd}
                        onDependentsChange={quantity => update('auxPreEscolarQtd', quantity)}
                        quota={currentInputs.cotaPreEscolar > 0 ? currentInputs.cotaPreEscolar : courtConfig.values?.pre_school}
                        total={calculationReady ? state.auxPreEscolarValor : undefined}
                        styles={styles}
                    />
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
                <dl className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200/80 bg-neutral-50/90 px-4 py-3 text-body-xs dark:border-neutral-800 dark:bg-neutral-800/50">
                    <dt className="font-medium text-neutral-600 dark:text-neutral-300">
                        {calculationReady && state.auxAlimentacaoProporcional ? 'Valor proporcional na simulação' : 'Valor na simulação'}
                    </dt>
                    <dd className="font-mono tabular-nums text-body font-bold text-brand-ink dark:text-white">
                        {calculationReady ? formatCurrency(state.commissionProfile ? state.commissionFoodAllowance || 0 : state.auxAlimentacao) : '—'}
                    </dd>
                </dl>
            )}
        </section>
    </section>
);
