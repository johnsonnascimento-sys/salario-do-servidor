import { formatSpecificGratificationRate } from '../../utils/gratificationSelection';
import React from 'react';
import { resolveRemunerationModel } from '../../services/agency/engine/remunerationModel';
import { resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import type { PensionSelectionContexts } from '../../services/agency/engine/modules/pensionSelectionContext';
import type { IAgencyCalculationParams } from '../../services/agency/engine/types';
import { CalculatorState, CourtConfig, PrevidenciaComplementarConfig } from '../../types';
import type { PayslipResultRow } from '../../types/user';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { HelpContentLinks } from './HelpContentLinks';
import { CommissionProfileFields } from './CommissionProfileFields';
import { CommissionGasField } from './CommissionGasField';
import { DynamicPayrollAQSection } from './DynamicPayrollAQSection';
import { DynamicPayrollBaseSection } from './DynamicPayrollBaseSection';
import { PensionRegimeQuestion } from './PensionRegimeQuestion';
import type { RegimeNet } from '../../hooks/calculator/useRegimeNets';
import type { PensionRegimeAnswer } from '../../utils/pensionRegimeStatus';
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
    handleRegimeAnswer: (answer: PensionRegimeAnswer) => void;
    regimeNets?: RegimeNet[] | null;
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
    handleRegimeAnswer,
    regimeNets = null,
    handleFunprespParticipacaoChange,
    handleCargoChange,
    update,
    updateMany,
    renderPreset,
    getPresetGrossLines,
    styles
}) => {
    const orgCaps = resolveOrgCapabilities(courtConfig);
    const isMpu = orgCaps.specificGratification.normativeProfile === 'mpu';
    const gratHeading = isMpu
        ? 'Gratificações de segurança, perícia e projeto'
        : 'Gratificações de atividade externa e segurança';
    const sharedTaxProps = {
        resultRows,
        styles,
        state,
        update,
        handleRegimePrevChange,
        handleRegimeAnswer,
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
            hidden={step !== CALCULATOR_STEP.basic && step !== CALCULATOR_STEP.qualification && step !== CALCULATOR_STEP.specialCompensation && step !== CALCULATOR_STEP.pension && step !== CALCULATOR_STEP.incomeTax}
        >
            <div hidden={step !== CALCULATOR_STEP.basic} className="space-y-5">
                <DynamicPayrollBaseSection
                    styles={styles}
                    state={state}
                    courtConfig={courtConfig}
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
                <PensionRegimeQuestion state={state} nets={regimeNets} onAnswer={handleRegimeAnswer} styles={styles} />
                <CommissionProfileFields section="basic" state={state} courtConfig={courtConfig} update={update} styles={styles} />
            </div>

            <div hidden={step !== CALCULATOR_STEP.specialCompensation} className="space-y-5">
                {state.commissionProfile && <CommissionGasField state={state} config={courtConfig} styles={styles}
                    onChange={gasDesignation => update('commissionProfile', { ...state.commissionProfile, gasDesignation })} />}

                {!state.commissionProfile && (
                    <section id="gratificacao-especifica" tabIndex={-1} aria-labelledby="gratificacao-especifica-titulo" className={`${styles.formSection} ${calculatorTargetClass} space-y-3`}>
                        <CalculatorCardHeading help={{
                            label: isMpu ? 'Sobre GAS, Perícia e Projeto' : 'Sobre GAE e GAS',
                            content: isMpu ? <>
                                <p className="font-semibold">Quando escolher cada opção?</p>
                                <p className="mt-2"><strong>GAS – Segurança institucional:</strong> {formatSpecificGratificationRate('gas', courtConfig)} do vencimento básico para quem preenche os requisitos do art. 17, caput e § 1º, da Lei nº 13.316/2016 (40h anuais de capacitação sem cômputo para o AQ, possível acumulação com FC/CC quando preenchidos os requisitos, manutenção em férias/afastamentos previstos e opção pela inclusão no PSS — Portaria PGR/MPU nº 61/2016, arts. 10 a 13 e 25, e nº 64/2026).</p>
                                {orgCaps.specificGratification.options.includes('gas_pesquisa') && (
                                    <p className="mt-2"><strong>GAS – Pesquisa e análise:</strong> {formatSpecificGratificationRate('gas_pesquisa', courtConfig)} do vencimento básico para quem tem designação formal (art. 17, § 2º). No CNMP, confira o enquadramento no ato de concessão.</p>
                                )}
                                <p className="mt-2"><strong>Gratificação de Perícia:</strong> devida exclusivamente ao Analista do MPU durante a elaboração de produto pericial (art. 16; Portaria PGR/MPU nº 90/2019).</p>
                                <p className="mt-2"><strong>Gratificação de Projeto:</strong> devida ao servidor designado para projeto de especial interesse da administração, com teto de 365 dias corridos por servidor inclusive na modalidade mensal de TI (art. 16; Portarias PGR/MPU nº 346/2025, art. 12, § 1º, e nº 47/2026, art. 12-A, § 4º). Perícia e Projeto não são pagas em férias ou licenças e não se acumulam entre si nem com horas extras.</p>
                                <p className="mt-2">Norma: Lei nº 13.316/2016, arts. 16 e 17.</p>
                                <HelpContentLinks tables={['mpu']} />
                            </> : <>
                                <p className="font-semibold">Quando escolher cada opção?</p>
                                <p className="mt-2"><strong>GAE:</strong> para atividade externa vinculada às atribuições do cargo.</p>
                                <p className="mt-2"><strong>GAS:</strong> para atividade de segurança vinculada às atribuições do cargo.</p>
                                <p className="mt-2">Norma: Lei nº 11.416/2006, arts. 16 e 17.</p>
                                <HelpContentLinks guides={['como-e-calculado-salario-pju']} tables={['pju']} />
                            </>
                        }}>
                            <h4 id="gratificacao-especifica-titulo" className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">{gratHeading}</h4>
                        </CalculatorCardHeading>
                        {renderPreset(GRATIFICATION_INSTANCE)}
                        <div className="pt-1"><PresetGrossSummary compact lines={getPresetGrossLines(GRATIFICATION_INSTANCE)} /></div>
                    </section>
                )}
            </div>

            <div hidden={step !== CALCULATOR_STEP.qualification} className="space-y-5">
                {state.commissionProfile ? <p id="adicional-qualificacao" tabIndex={-1} className={`${styles.formSection} ${calculatorTargetClass} text-body-sm text-neutral-600 dark:text-neutral-300`}>O adicional de qualificação da carreira não se aplica ao vínculo selecionado.</p> : (
                    <DynamicPayrollAQSection styles={styles} courtConfig={courtConfig} renderPreset={renderPreset} getPresetGrossLines={getPresetGrossLines} />
                )}
            </div>

            <div hidden={step !== CALCULATOR_STEP.pension}>
                {state.commissionProfile ? <CommissionProfileFields section="pension" state={state} courtConfig={courtConfig} update={update} styles={styles} /> : <>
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
