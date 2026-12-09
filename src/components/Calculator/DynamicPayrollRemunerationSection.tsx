import React from 'react';
import { resolveRemunerationModel } from '../../services/agency/engine/remunerationModel';
import type { PensionSelectionContexts } from '../../services/agency/engine/modules/pensionSelectionContext';
import type { IAgencyCalculationParams } from '../../services/agency/engine/types';
import { CalculatorState, CourtConfig, PrevidenciaComplementarConfig } from '../../types';
import type { PayslipResultRow } from '../../types/user';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { CommissionProfileFields } from './CommissionProfileFields';
import { DynamicPayrollAQSection } from './DynamicPayrollAQSection';
import { DynamicPayrollBaseSection } from './DynamicPayrollBaseSection';
import { DynamicPayrollTaxSection } from './DynamicPayrollTaxSection';
import { PensionRetroForm } from './PensionRetroForm';
import { PresetGrossSummary } from './PresetGrossSummary';
import { CALCULATOR_STEP } from './calculatorSections';
import { PresetGrossLine, PresetInstance } from './dynamicPayrollForm.helpers';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';

const GRATIFICATION_INSTANCE: PresetInstance = { key: 'gratificacao-fixed', presetId: 'gratificacao' };
const ABONO_INSTANCE: PresetInstance = { key: 'abono-fixed', presetId: 'abono' };

interface DynamicPayrollRemunerationSectionProps {
    step: number;
    state: CalculatorState;
    currentInputs: CalculatorState;
    resultRows: PayslipResultRow[];
    courtConfig: CourtConfig;
    cargoOptions: string[];
    padroes: string[];
    salaryByCargo: Record<string, number>;
    functionKeys: string[];
    functionValues: Record<string, number>;
    noFunctionCode: string;
    noFunctionLabel: string;
    baseVencimento: number;
    gaj: number;
    pssOptions: string[];
    previdenciaComplementar?: PrevidenciaComplementarConfig;
    showFunprespSection: boolean;
    funprespNormalOptions: number[];
    funprespValidationError: string | null;
    funprespAdditionalValidationError: string | null;
    calculationError?: string | null;
    calculationReady: boolean;
    pensionParams: IAgencyCalculationParams;
    pensionContexts?: PensionSelectionContexts | null;
    pensionSelectionIncompatible: boolean;
    handleRegimePrevChange: (regime: CalculatorState['regimePrev']) => void;
    handleFunprespParticipacaoChange: (participation: CalculatorState['funprespParticipacao']) => void;
    handleCargoChange: (cargo: string) => void;
    update: (field: keyof CalculatorState, value: any) => void;
    updateMany: (patch: Partial<CalculatorState>) => void;
    renderPreset: (instance: PresetInstance) => React.ReactNode;
    getPresetGrossLines: (instance: PresetInstance) => PresetGrossLine[];
    styles: any;
}

export const DynamicPayrollRemunerationSection: React.FC<DynamicPayrollRemunerationSectionProps> = ({
    step,
    state,
    currentInputs,
    resultRows,
    courtConfig,
    cargoOptions,
    padroes,
    salaryByCargo,
    functionKeys,
    functionValues,
    noFunctionCode,
    noFunctionLabel,
    baseVencimento,
    gaj,
    pssOptions,
    previdenciaComplementar,
    showFunprespSection,
    funprespNormalOptions,
    funprespValidationError,
    funprespAdditionalValidationError,
    calculationError,
    calculationReady,
    pensionParams,
    pensionContexts,
    pensionSelectionIncompatible,
    handleRegimePrevChange,
    handleFunprespParticipacaoChange,
    handleCargoChange,
    update,
    updateMany,
    renderPreset,
    getPresetGrossLines,
    styles
}) => {
    const sharedTaxProps = {
        resultRows,
        styles,
        state,
        update,
        handleRegimePrevChange,
        showFunprespSection,
        previdenciaComplementar,
        funprespNormalOptions,
        handleFunprespParticipacaoChange,
        funprespValidationError,
        funprespAdditionalValidationError,
        calculationError,
        pensionContext: pensionContexts?.monthly ?? null,
        selectionRequired: pensionSelectionIncompatible,
        calculationReady,
        deducaoPorDependente: courtConfig.values?.deducao_dep ?? 0,
        abonoGrossLines: getPresetGrossLines(ABONO_INSTANCE)
    };

    return (
        <section
            id="remuneracao"
            tabIndex={-1}
            className="scroll-mt-24"
            hidden={step !== CALCULATOR_STEP.basic && step !== CALCULATOR_STEP.qualification && step !== CALCULATOR_STEP.pension && step !== CALCULATOR_STEP.incomeTax}
        >
            <div hidden={step !== CALCULATOR_STEP.basic} className="space-y-5">
                <DynamicPayrollBaseSection
                    styles={styles}
                    state={state}
                    remunerationModel={resolveRemunerationModel(courtConfig)}
                    resultRows={resultRows}
                    cargoOptions={cargoOptions}
                    padroes={padroes}
                    salaryByCargo={salaryByCargo}
                    functionKeys={functionKeys}
                    functionValues={functionValues}
                    cargoLabels={courtConfig.careerCatalog?.cargoLabels}
                    noFunctionCode={noFunctionCode}
                    noFunctionLabel={noFunctionLabel}
                    calculationReady={calculationReady}
                    commissionProfilesEnabled={courtConfig.commission?.enabled === true}
                    baseVencimento={baseVencimento}
                    gaj={gaj}
                    handleCargoChange={handleCargoChange}
                    update={update}
                    updateMany={updateMany}
                />
                <CommissionProfileFields section="basic" state={state} update={update} styles={styles} />

                {!state.commissionProfile && (
                    <section id="gratificacao-especifica" tabIndex={-1} aria-labelledby="gratificacao-especifica-titulo" className={`${styles.formSection} ${calculatorTargetClass} space-y-3`}>
                        <CalculatorCardHeading help={{
                            label: "Sobre GAE e GAS",
                            content: <>
                                <p className="font-semibold">Quando escolher cada opção?</p>
                                <p className="mt-2"><strong>GAE:</strong> para atividade externa vinculada às atribuições do cargo.</p>
                                <p className="mt-2"><strong>GAS:</strong> para atividade de segurança vinculada às atribuições do cargo.</p>
                                <p className="mt-2">Norma: Lei nº 11.416/2006, arts. 16 e 17.</p>
                            </>
                        }}>
                            <h4 id="gratificacao-especifica-titulo" className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">Gratificação específica (GAE / GAS)</h4>
                        </CalculatorCardHeading>
                        {renderPreset(GRATIFICATION_INSTANCE)}
                        <div className="pt-1"><PresetGrossSummary compact lines={getPresetGrossLines(GRATIFICATION_INSTANCE)} /></div>
                    </section>
                )}
            </div>

            <div hidden={step !== CALCULATOR_STEP.qualification} className="space-y-5">
                {state.commissionProfile ? <p className={`${styles.formSection} text-body-sm text-neutral-600 dark:text-neutral-300`}>O adicional de qualificação das carreiras do PJU não se aplica ao vínculo selecionado.</p> : (
                    <DynamicPayrollAQSection styles={styles} renderPreset={renderPreset} getPresetGrossLines={getPresetGrossLines} />
                )}
            </div>

            <div hidden={step !== CALCULATOR_STEP.pension}>
                {state.commissionProfile ? <CommissionProfileFields section="pension" state={state} update={update} styles={styles} /> : <>
                    <DynamicPayrollTaxSection {...sharedTaxProps} activeSection="pension" />
                    <PensionRetroForm
                        state={{ ...currentInputs, rubricasExtras: state.rubricasExtras }}
                        pensionMemory={calculationReady ? state.pensionMemory : undefined}
                        update={update}
                        styles={styles}
                        pssTableOptions={pssOptions}
                        pensionParams={pensionParams}
                        pensionContexts={pensionContexts}
                        invalidateOptionConfirmation={ids => update('rubricasExtras', currentInputs.rubricasExtras.map(rubrica =>
                            ids.includes(rubrica.id) ? { ...rubrica, pensionOptionAmountConfirmed: false } : rubrica))}
                        allowNormalization={!pensionSelectionIncompatible}
                    />
                </>}
            </div>

            <div hidden={step !== CALCULATOR_STEP.incomeTax}>
                <DynamicPayrollTaxSection {...sharedTaxProps} activeSection="incomeTax" />
            </div>
        </section>
    );
};
