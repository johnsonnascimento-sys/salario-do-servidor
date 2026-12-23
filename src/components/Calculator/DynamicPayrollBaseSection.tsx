import React from 'react';
import type { ResolvedRemunerationModel } from '../../types/remunerationModel';
import { getRemunerationLabels } from '../../utils/remunerationPresentation';
import { CalculatorState, CourtConfig } from '../../types';
import { resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import { isCommissionCargoCode } from '../../services/agency/engine/modules/commissionCalculations';
import type { PayslipResultRow } from '../../types/user';
import { formatCurrency } from '../../utils/calculations';
import { getBasicPayTaxDetails } from '../../utils/payslipRows';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { HelpContentLinks } from './HelpContentLinks';
import { PresetGrossSummary } from './PresetGrossSummary';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';

interface DynamicPayrollBaseSectionProps {
    styles: Record<string, string>;
    state: CalculatorState;
    courtConfig?: CourtConfig;
    remunerationModel?: ResolvedRemunerationModel;
    resultRows: PayslipResultRow[];
    cargoOptions: string[];
    padroes: string[];
    salaryByCargo: Record<string, number>;
    functionKeys: string[];
    functionValues: Record<string, number>;
    cargoLabels?: Record<string, string>;
    noFunctionCode: string;
    noFunctionLabel: string;
    baseVencimento: number;
    gaj: number;
    calculationReady: boolean;
    commissionProfilesEnabled?: boolean;
    handleCargoChange: (cargo: CalculatorState['cargo']) => void;
    update: (field: keyof CalculatorState, value: any) => void;
    updateMany: (patch: Partial<CalculatorState>) => void;
}

export const DynamicPayrollBaseSection: React.FC<DynamicPayrollBaseSectionProps> = ({
    styles,
    state,
    courtConfig,
    remunerationModel,
    resultRows,
    cargoOptions,
    padroes,
    salaryByCargo,
    functionKeys,
    functionValues,
    cargoLabels,
    noFunctionCode,
    noFunctionLabel,
    baseVencimento,
    gaj,
    calculationReady,
    commissionProfilesEnabled = false,
    handleCargoChange,
    update,
    updateMany
}) => {
    const fieldId = React.useId();
    const profile = state.commissionProfile;
    const labels = getRemunerationLabels(remunerationModel);
    const points = remunerationModel?.performancePoints;
    const minPoints = points?.minPoints ?? 0;
    type ProfileKind = 'career' | NonNullable<CalculatorState['commissionProfile']>['kind'];
    const savedSelections = React.useRef<Partial<Record<ProfileKind, Pick<CalculatorState, 'commissionProfile' | 'funcao'>>>>({});
    const selectProfile = (kind: string) => {
        if (kind !== 'career' && kind !== 'exclusive_cj' && kind !== 'external') return;
        savedSelections.current[profile?.kind ?? 'career'] = { commissionProfile: profile, funcao: state.funcao };
        const saved = savedSelections.current[kind];
        const funcao = saved?.funcao ?? (kind === 'exclusive_cj' && !isCommissionCargoCode(state.funcao, courtConfig?.commission?.versions) ? noFunctionCode : state.funcao);
        updateMany({ commissionProfile: kind === 'career' ? undefined : saved?.commissionProfile ?? { kind }, funcao });
    };
    const careerCap = resolveOrgCapabilities(courtConfig).career;
    const isMpuCareer = careerCap.normativeProfile === 'mpu';
    const discountLines = calculationReady
        ? getBasicPayTaxDetails(resultRows, state, remunerationModel, careerCap.functionShortLabel).flatMap(({ label, ir, pss }) => [
            { label: `Desconto IR (${label})`, value: ir, isDiscount: true },
            { label: `Desconto PSS (${label})`, value: pss, isDiscount: true },
        ])
        : [];
    return (
        <section id="dados-principais" tabIndex={-1} aria-labelledby={`${fieldId}-titulo`} className={`${styles.formSection} ${calculatorTargetClass} space-y-4`}>
            <CalculatorCardHeading help={{ label: `Explicação sobre cargos, remuneração e PSS sobre ${careerCap.functionShortLabel}`, content: <>
                {remunerationModel && remunerationModel.type !== 'activity_gratification'
                    ? <p>A simulação usa a estrutura remuneratória e as tabelas do órgão para a competência selecionada.</p>
                    : isMpuCareer ? <>
                    <p>A Lei nº 13.316/2016 define as carreiras de Analista do MPU e Técnico do MPU, estruturadas em Classe A (padrões 1 a 3), Classe B (padrões 4 a 8) e Classe C (padrões 9 a 13), além da GAMPU (140% do vencimento básico). Os cargos em comissão (CC-1 a CC-7 e CNE, na opção de 65% para servidor efetivo) e as funções de confiança (FC-1 a FC-3) constam dos Anexos IV, V e VI.</p>
                    <p>Marque a opção abaixo de {careerCap.functionShortLabel} se a parcela integrar a base do PSS mensal no seu contracheque, ou se você quiser simular essa inclusão.</p>
                    <p>A contribuição à Funpresp-Jud tem uma configuração separada em Previdência e abono → Funpresp-Jud → Opções adicionais da Funpresp.</p>
                    <p><a className="underline" href={careerCap.careerLawUrl} target="_blank" rel="noreferrer">{careerCap.careerLawLabel}, texto atualizado</a></p>
                </> : <>
                    <p>A Lei nº 11.416/2006 define as carreiras de Analista Judiciário, Técnico Judiciário e Auxiliar Judiciário e sua estrutura de classes e padrões. Os níveis de FC/CJ estão no art. 5º, com valores nos Anexos III (CJ) e VIII (FC). A simulação usa as tabelas da competência selecionada.</p>
                    {!profile && <><p>Marque a opção abaixo de FC/CJ se a parcela integrar a base do PSS mensal no seu contracheque, ou se você quiser simular essa inclusão.</p>
                    <p>A contribuição à Funpresp-Jud tem uma configuração separada. Se você optou por incluir a FC/CJ na base do plano, confira essa opção em Previdência e abono → Funpresp-Jud → Opções adicionais da Funpresp.</p></>}
                    {profile && <p>Selecione seu vínculo e a forma de remuneração registrada. A simulação considera o que é pago pelo Judiciário nesta folha.</p>}
                    <p><a className="underline" href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/lei/l11416.htm" target="_blank" rel="noreferrer">Lei nº 11.416/2006, texto atualizado</a></p>
                </>}
                <HelpContentLinks
                    guides={remunerationModel && remunerationModel.type !== 'activity_gratification'
                        ? ['contribuicao-previdenciaria-pss-funpresp', 'imposto-de-renda-servidor-publico']
                        : isMpuCareer
                            ? ['contribuicao-previdenciaria-pss-funpresp']
                            : ['como-e-calculado-salario-pju', 'contribuicao-previdenciaria-pss-funpresp']}
                    tables={remunerationModel && remunerationModel.type !== 'activity_gratification'
                        ? ['pss', 'irrf']
                        : isMpuCareer
                            ? ['mpu', 'pss']
                            : ['pju', 'pss']}
                />
            </>}}>
                <h4 id={`${fieldId}-titulo`} className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">Dados principais</h4>
            </CalculatorCardHeading>
            {(commissionProfilesEnabled || profile) && <div>
                <label htmlFor={`${fieldId}-perfil`} className={styles.label}>Vínculo funcional</label>
                <select id={`${fieldId}-perfil`} className={styles.input} value={profile?.kind ?? 'career'} onChange={event => selectProfile(event.target.value)}>
                    <option value="career">{isMpuCareer ? 'Carreira do Ministério Público da União (MPU/CNMP)' : 'Carreira do Poder Judiciário da União'}</option>
                    <option value="exclusive_cj" disabled={!commissionProfilesEnabled && profile?.kind !== 'exclusive_cj'}>Cargo em comissão sem vínculo efetivo</option>
                    <option value="external" disabled={!commissionProfilesEnabled && profile?.kind !== 'external'}>{isMpuCareer ? 'Cargo efetivo ou emprego público fora do MPU' : 'Cargo efetivo ou emprego público fora do PJU'}</option>
                </select>
            </div>}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {!profile && <div>
                    <label htmlFor={`${fieldId}-cargo`} className={styles.label}>Cargo</label>
                    <select id={`${fieldId}-cargo`} className={styles.input} value={state.cargo} onChange={e => handleCargoChange(e.target.value)}>
                        {cargoOptions.map(cargo => (
                            <option key={cargo} value={cargo}>
                                {cargoLabels?.[cargo] || cargo.toUpperCase()}
                            </option>
                        ))}
                    </select>
                </div>}
                {!profile && <div>
                    <label htmlFor={`${fieldId}-padrao`} className={styles.label}>Classe/Padrão</label>
                    <select id={`${fieldId}-padrao`} className={styles.input} value={state.padrao} onChange={e => update('padrao', e.target.value)}>
                        {padroes.map(padrao => (
                            <option key={padrao} value={padrao}>{padrao} - {formatCurrency(salaryByCargo[padrao])}</option>
                        ))}
                    </select>
                </div>}
                <div>
                    <label htmlFor={`${fieldId}-funcao`} className={styles.label}>{careerCap.functionFieldLabel}</label>
                    <select id={`${fieldId}-funcao`} className={styles.input} value={state.funcao} onChange={e => update('funcao', e.target.value)}>
                        <option value={noFunctionCode}>{profile ? 'Selecione a função ou o cargo' : noFunctionLabel}</option>
                        {functionKeys.filter(funcao => !profile || profile.kind !== 'exclusive_cj' || isCommissionCargoCode(funcao, courtConfig?.commission?.versions)).map(funcao => (
                            <option key={funcao} value={funcao}>
                                {funcao.toUpperCase()}{!profile && ` - ${formatCurrency(functionValues[funcao])}`}
                            </option>
                        ))}
                    </select>
                    {!profile && <label className={`${styles.checkboxLabel} mt-2`}>
                        <input id={`${fieldId}-pssSobreFC`} type="checkbox" className={`${styles.checkbox} shrink-0`}
                            checked={state.pssSobreFC} onChange={e => update('pssSobreFC', e.target.checked)} />
                        <span>Incluir função comissionada ou cargo em comissão no cálculo da contribuição previdenciária (PSS)</span>
                    </label>}
                </div>
            </div>

            {!profile && remunerationModel?.type === 'performance_points' && points && <div className="mt-4">
                <label htmlFor={`${fieldId}-pontos`} className={styles.label}>Pontuação de desempenho ({labels.gratification})</label>
                <input
                    id={`${fieldId}-pontos`}
                    aria-describedby={`${fieldId}-pontos-ajuda`}
                    className={styles.input}
                    type="number"
                    min={minPoints}
                    max={points.maxPoints}
                    step="any"
                    placeholder={String(points.defaultPoints)}
                    value={state.performancePoints ?? ''}
                    onChange={event => {
                        const value = event.target.valueAsNumber;
                        update('performancePoints', Number.isFinite(value) ? Math.max(0, value) : undefined);
                    }}
                    onBlur={event => {
                        const value = event.target.valueAsNumber;
                        if (Number.isFinite(value)) {
                            const bounded = Math.min(points.maxPoints, Math.max(minPoints, value));
                            if (bounded !== value) update('performancePoints', bounded);
                        }
                    }}
                />
                <p id={`${fieldId}-pontos-ajuda`} className="mt-1.5 text-body-xs text-neutral-600 dark:text-neutral-400">
                    De {minPoints} a {points.maxPoints} pontos. Em branco, usa {points.defaultPoints}.
                </p>
            </div>}

            {!profile && <div className="mt-2">
                <PresetGrossSummary compact lines={[
                    { label: labels.summaryBase, value: baseVencimento },
                    ...(labels.hasGratification ? [{ label: labels.summaryGratification, value: gaj }] : []),
                    { label: careerCap.functionFieldLabel, value: calculationReady ? state.funcaoValor || 0 : 0 },
                    { label: 'Auxílio Alimentação', value: state.auxAlimentacaoValor ?? state.auxAlimentacao },
                    ...discountLines
                ]} />
            </div>}
        </section>
    );
};
