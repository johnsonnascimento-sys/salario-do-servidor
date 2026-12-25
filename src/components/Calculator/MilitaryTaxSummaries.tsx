import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { CalculatorState } from '../../types';
import { formatCurrency } from '../../utils/calculations';
import {
    MILITARY_INCOME_TAX_LABEL,
    MILITARY_THIRTEENTH_MEDICAL_LABEL,
    MILITARY_THIRTEENTH_PENSION_LABEL,
    MILITARY_THIRTEENTH_TAX_LABEL,
    MILITARY_VACATION_MEDICAL_LABEL,
    MILITARY_VACATION_TAX_LABEL,
    militaryExtraPays,
} from '../../utils/militaryPayslip';
import { styles } from './styles';
import { IncomeTaxCalculationMemoryBlock, MilitaryContributionMemoryBlock } from './taxBreakdownContent';

interface TaxSummaryProps {
    state: CalculatorState;
    calculationReady: boolean;
    calculationError?: string | null;
}

/** Accordion estruturado de contribuições previdenciárias e assistenciais da folha militar. */
export const MilitaryPensionSummaryDetails: React.FC<TaxSummaryProps> = ({
    state,
    calculationReady,
    calculationError,
}) => {
    const memory = state.militaryMemory;
    const { thirteenth, vacation } = militaryExtraPays(memory);
    const thirteenthPension = thirteenth?.pension;
    const extraMedical = [
        ...(thirteenth?.medical ? [{ label: MILITARY_THIRTEENTH_MEDICAL_LABEL, medical: thirteenth.medical }] : []),
        ...(vacation?.medical ? [{ label: MILITARY_VACATION_MEDICAL_LABEL, medical: vacation.medical }] : []),
    ];
    const rows: Array<{ label: string; value: number }> = memory ? [
        { label: memory.pension.label, value: memory.pension.amount },
        ...(thirteenthPension ? [{ label: MILITARY_THIRTEENTH_PENSION_LABEL, value: thirteenthPension.amount }] : []),
        ...(memory.medicalAssistance.amount > 0 ? [{ label: memory.medicalAssistance.label, value: memory.medicalAssistance.amount }] : []),
        ...extraMedical.map(({ label, medical }) => ({ label, value: medical.amount })),
    ].filter(item => item.value > 0) : [];
    const total = rows.reduce((sum, item) => sum + item.value, 0);

    return (
        <details aria-label="Contribuições previdenciárias" className={`${styles.formSection} group`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none">
                <span className="text-label font-bold uppercase tracking-wide text-brand-ink dark:text-neutral-200">
                    Contribuições previdenciárias
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-neutral-500 transition-transform group-open:rotate-180 dark:text-neutral-400" aria-hidden="true" />
            </summary>
            <div className="space-y-2 pt-3 text-body-xs text-neutral-700 dark:text-neutral-200">
                {calculationReady && memory ? (
                    <>
                        <div className="space-y-3 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                            <MilitaryContributionMemoryBlock {...memory.pension} totalLabel={`${memory.pension.label} (mensal)`} />
                            {thirteenthPension && (
                                <div className="border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                                    <MilitaryContributionMemoryBlock
                                        {...thirteenthPension}
                                        totalContribution={thirteenthPension.totalAmount}
                                        totalLabel={MILITARY_THIRTEENTH_PENSION_LABEL}
                                    />
                                </div>
                            )}
                            {memory.medicalAssistance.amount > 0 && (
                                <div className="border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                                    <MilitaryContributionMemoryBlock {...memory.medicalAssistance} totalLabel={memory.medicalAssistance.label} />
                                </div>
                            )}
                            {extraMedical.map(({ label, medical }) => (
                                <div key={label} className="border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                                    <MilitaryContributionMemoryBlock {...medical} totalContribution={medical.totalAmount} totalLabel={label} />
                                </div>
                            ))}
                        </div>
                        {rows.length > 0 && (
                            <div className="space-y-1.5 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                                {rows.map(row => (
                                    <div key={row.label} className="flex flex-wrap justify-between gap-2">
                                        <span>{row.label}</span>
                                        <span className="font-mono font-bold tabular-nums text-error-600 dark:text-error-400">{formatCurrency(row.value)}</span>
                                    </div>
                                ))}
                                <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-2 font-bold text-brand-ink dark:border-neutral-800 dark:text-white">
                                    <span>Total de descontos previdenciários e assistenciais</span>
                                    <span className="font-mono tabular-nums text-error-600 dark:text-error-400">{formatCurrency(total)}</span>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <p role="status" className="pt-1 text-neutral-600 dark:text-neutral-300">
                        {calculationError ? 'Resolva as pendências da simulação para consultar os valores deste resumo.' : 'Aguardando o cálculo atual para exibir as contribuições.'}
                    </p>
                )}
            </div>
        </details>
    );
};

/** Accordion estruturado de descontos de Imposto de Renda (mensal, 13º e férias) da folha militar. */
export const MilitaryIncomeTaxSummaryDetails: React.FC<TaxSummaryProps> = ({
    state,
    calculationReady,
    calculationError,
}) => {
    const pensionLabel = state.militaryMemory?.pension.label;
    const irMensal = state.incomeTaxMemory?.mensal;
    const ir13 = state.incomeTaxMemory?.thirteenth;
    const irVacation = state.incomeTaxMemory?.vacation;
    const rows: Array<{ label: string; value: number }> = [
        ...(irMensal && irMensal.impostoRetido > 0 ? [{ label: MILITARY_INCOME_TAX_LABEL, value: irMensal.impostoRetido }] : []),
        ...(ir13 && ir13.impostoRetido > 0 ? [{ label: MILITARY_THIRTEENTH_TAX_LABEL, value: ir13.impostoRetido }] : []),
        ...(irVacation && irVacation.impostoRetido > 0 ? [{ label: MILITARY_VACATION_TAX_LABEL, value: irVacation.impostoRetido }] : []),
    ];
    const total = rows.reduce((sum, item) => sum + item.value, 0);

    return (
        <details aria-label="Descontos de Imposto de Renda" className={`${styles.formSection} group`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none">
                <span className="text-label font-bold uppercase tracking-wide text-brand-ink dark:text-neutral-200">
                    Descontos de Imposto de Renda
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-neutral-500 transition-transform group-open:rotate-180 dark:text-neutral-400" aria-hidden="true" />
            </summary>
            <div className="space-y-2 pt-3 text-body-xs text-neutral-700 dark:text-neutral-200">
                {calculationReady ? (
                    <>
                        {(irMensal || ir13 || irVacation) && (
                            <div className="space-y-3 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                                {irMensal && (
                                    <IncomeTaxCalculationMemoryBlock
                                        memory={irMensal}
                                        pensionLabel={pensionLabel}
                                        totalLabel="Imposto retido (mensal)"
                                        showHeaderSummary
                                    />
                                )}
                                {ir13 && (
                                    <div className={irMensal ? 'border-t border-neutral-200 pt-2.5 dark:border-neutral-800' : ''}>
                                        <IncomeTaxCalculationMemoryBlock
                                            memory={ir13}
                                            pensionLabel={pensionLabel}
                                            totalLabel="Imposto retido (13º salário)"
                                            showHeaderSummary
                                        />
                                    </div>
                                )}
                                {irVacation && (
                                    <div className={(irMensal || ir13) ? 'border-t border-neutral-200 pt-2.5 dark:border-neutral-800' : ''}>
                                        <IncomeTaxCalculationMemoryBlock
                                            memory={irVacation}
                                            totalLabel="Imposto retido (férias)"
                                            showHeaderSummary
                                        />
                                    </div>
                                )}
                            </div>
                        )}
                        {rows.length > 0 ? (
                            <div className="space-y-1.5 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                                {rows.map(row => (
                                    <div key={row.label} className="flex flex-wrap justify-between gap-2">
                                        <span>{row.label}</span>
                                        <span className="font-mono font-bold tabular-nums text-error-600 dark:text-error-400">{formatCurrency(row.value)}</span>
                                    </div>
                                ))}
                                <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-2 font-bold text-brand-ink dark:border-neutral-800 dark:text-white">
                                    <span>Total de descontos de IR</span>
                                    <span className="font-mono tabular-nums text-error-600 dark:text-error-400">{formatCurrency(total)}</span>
                                </div>
                            </div>
                        ) : (
                            <p className="border-t border-neutral-200 pt-2.5 text-neutral-600 dark:border-neutral-800 dark:text-neutral-300">
                                Não há descontos de IR nesta simulação.
                            </p>
                        )}
                    </>
                ) : (
                    <p role="status" className="pt-1 text-neutral-600 dark:text-neutral-300">
                        {calculationError ? 'Resolva as pendências da simulação para consultar os valores deste resumo.' : 'Aguardando o cálculo atual para exibir as bases e os descontos.'}
                    </p>
                )}
            </div>
        </details>
    );
};
