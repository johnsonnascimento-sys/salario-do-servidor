import React from 'react';
import { militaryFunctions, militaryRankGroupsForPeriod } from '../../services/agency/adapters/militaryStateToParams';
import { inactiveStatusOf } from '../../services/agency/engine/modules/militaryInactive';
import { resolveMilitaryReferences } from '../../services/agency/engine/modules/militaryPayroll';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { CalculatorState, CourtConfig } from '../../types';
import type { MilitaryInputs, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { formatRate } from '../../utils/militaryPayslip';
import { HelpContentLinks } from './HelpContentLinks';
import { MilitaryCard } from './MilitaryCard';
import { MilitaryPromotionNotice } from './MilitaryPromotionNotice';
import { PresetGrossSummary } from './PresetGrossSummary';
import { styles } from './styles';

interface MilitaryBasicSectionProps {
    courtConfig: CourtConfig;
    rules: MilitaryPayrollRules;
    state: CalculatorState;
    competence: string;
    calculationReady: boolean;
    onChangeInputs: (change: Partial<MilitaryInputs>) => void;
    updateMany: (patch: Partial<CalculatorState>) => void;
}

const isOfficialLink = (source?: string): source is string => Boolean(source && /^https:\/\//i.test(source));

/** Dados básicos da folha militar no padrão em 3 colunas da JMU: Quadro, Posto (R$) e Pro labore. */
export const MilitaryBasicSection: React.FC<MilitaryBasicSectionProps> = ({
    courtConfig,
    rules,
    state,
    competence,
    calculationReady,
    onChangeInputs,
    updateMany,
}) => {
    const inputs = state.military!;
    const memory = calculationReady ? state.militaryMemory : undefined;
    const { periodo } = resolveMilitaryReferences(courtConfig, competence);
    const groups = militaryRankGroupsForPeriod(courtConfig, periodo, competence);
    const currentGroup = groups.find(group => group.cargo === state.cargo) ?? groups[0];
    const currentPadrao = currentGroup?.padroes.find(([name]) => name === state.padrao) ?? currentGroup?.padroes[currentGroup.padroes.length - 1];
    const currentSalary = currentPadrao?.[1] ?? 0;
    const currentPadraoMeta = currentPadrao ? currentGroup?.padraoMeta?.[currentPadrao[0]] : undefined;
    const rankVersion = resolveMonth<NonNullable<NonNullable<CourtConfig['careerCatalog']>['rankVersions']>[number]>(courtConfig.careerCatalog?.rankVersions, competence);
    const inactive = Boolean(inactiveStatusOf(rules, inputs));
    const promotion = !inactive && rules.promotion_notice?.cargo === currentGroup?.cargo && rules.promotion_notice?.from_padrao === currentPadrao?.[0]
        ? rules.promotion_notice : undefined;
    const promotionTarget = currentGroup?.padroes.find(([name]) => name === promotion?.to_padrao)?.[1];
    const functions = inactive ? [] : militaryFunctions(rules, state.cargo, competence);
    const proLaboreRule = resolveMonth(rules.pro_labore?.versions, competence);
    const selectedFunction = functions.some(item => item.code === inputs.functionCode) ? inputs.functionCode : '';
    const proLaboreInPension = inputs.proLaboreInPension ?? rules.pro_labore?.pension_contribution_default ?? true;
    const scheduleEntry = (courtConfig.adjustment_schedule ?? []).find(entry => entry.period === periodo);
    const scheduleSource = isOfficialLink(scheduleEntry?.status_source) ? scheduleEntry.status_source : undefined;

    const handleGroupChange = (nextCargo: string) => {
        const nextGroup = groups.find(group => group.cargo === nextCargo);
        const nextPadrao = nextGroup?.padroes[nextGroup.padroes.length - 1]?.[0] ?? state.padrao;
        const keepsFunction = militaryFunctions(rules, nextCargo, competence).some(item => item.code === inputs.functionCode);
        updateMany({
            cargo: nextCargo,
            padrao: nextPadrao,
            ...(!keepsFunction && inputs.functionCode ? { military: { ...inputs, functionCode: '' } } : {}),
        });
    };

    const summaryLines = memory ? [
        { label: state.remunerationModel?.baseLabel ?? 'Padrão', value: state.vencimento, isDiscount: false },
        { label: state.remunerationModel?.gratificationLabel ?? 'RETP', value: state.gaj, isDiscount: false },
        ...(memory.proLabore ? [{ label: memory.proLabore.label, value: memory.proLabore.amount, isDiscount: false }] : []),
        { label: `${memory.pension.label} (mensal)`, value: memory.pension.amount, isDiscount: true },
        ...(memory.medicalAssistance.amount > 0
            ? [{ label: memory.medicalAssistance.label, value: memory.medicalAssistance.amount, isDiscount: true }]
            : []),
        ...(state.irMensal > 0 ? [{ label: 'IRRF (mensal)', value: state.irMensal, isDiscount: true }] : []),
    ] : [];

    const helpContent = (
        <div className="space-y-2">
            <p>O quadro e o posto ou graduação definem o padrão de vencimento e o RETP (Regime Especial de Trabalho Policial) na competência selecionada. A lista de postos vai do maior para o menor padrão.</p>
            {rules.pro_labore && (
                <p>A gratificação <strong>{rules.pro_labore.label}</strong> é um percentual do padrão devido aos cargos de direção ou comando previstos na legislação estadual.</p>
            )}
            <p className="flex flex-wrap gap-x-3 gap-y-1">
                {scheduleSource && (
                    <a className="underline" href={scheduleSource} target="_blank" rel="noreferrer">
                        Tabela salarial da competência
                    </a>
                )}
                {proLaboreRule?.source && (
                    <a className="underline" href={proLaboreRule.source} target="_blank" rel="noreferrer">
                        Norma do pro labore
                    </a>
                )}
            </p>
            <HelpContentLinks guides={['imposto-de-renda-servidor-publico']} tables={['irrf']} />
        </div>
    );

    return (
        <MilitaryCard id="dados-principais" title="Dados principais" help={helpContent}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <label className="block">
                    <span className={styles.label}>Quadro / Categoria</span>
                    <select
                        aria-label="Quadro ou categoria"
                        className={styles.input}
                        value={currentGroup?.cargo ?? state.cargo}
                        onChange={event => handleGroupChange(event.target.value)}
                    >
                        {groups.map(group => (
                            <option key={group.cargo} value={group.cargo}>{group.label}</option>
                        ))}
                    </select>
                </label>

                <label className="block">
                    <span className={styles.label}>Posto ou graduação</span>
                    <select
                        aria-label="Posto ou graduação"
                        className={styles.input}
                        value={currentPadrao?.[0] ?? state.padrao}
                        onChange={event => updateMany({ cargo: currentGroup?.cargo ?? state.cargo, padrao: event.target.value })}
                    >
                        {(currentGroup?.padroes ?? []).map(([name, value]) => {
                            const meta = currentGroup?.padraoMeta?.[name];
                            const display = meta ? `${meta.label} (${meta.standardCode})` : name;
                            return (
                                <option key={name} value={name}>{display} - {formatCurrency(value)}</option>
                            );
                        })}
                        {(currentGroup?.blockedRanks ?? []).map(blocked => (
                            <option key={blocked.standardCode} value={blocked.key} disabled>
                                {blocked.label} ({blocked.standardCode}) — indisponível ({blocked.status})
                            </option>
                        ))}
                    </select>
                </label>

                <div id="pro-labore" tabIndex={-1} className="block">
                    <label htmlFor="military-pro-labore" className={styles.label}>
                        {rules.pro_labore ? `Função (${rules.pro_labore.label})` : 'Função / Pro labore'}
                    </label>
                    {functions.length > 0 ? (
                        <select
                            id="military-pro-labore"
                            aria-label="Função de direção ou comando"
                            className={styles.input}
                            value={selectedFunction}
                            onChange={event => onChangeInputs({ functionCode: event.target.value })}
                        >
                            <option value="">Sem pro labore</option>
                            {functions.map(item => {
                                const preview = Math.round(currentSalary * item.rate * 100) / 100;
                                return (
                                    <option key={item.code} value={item.code}>
                                        {item.label} — {formatRate(item.rate)} ({formatCurrency(preview)})
                                    </option>
                                );
                            })}
                        </select>
                    ) : (
                        <select id="military-pro-labore" className={styles.input} disabled value="">
                            <option value="">{inactive ? 'Só na ativa' : 'Não aplicável ao quadro selecionado'}</option>
                        </select>
                    )}
                </div>
            </div>

            {currentPadraoMeta?.note && (
                <p className="mt-2 text-body-xs text-neutral-600 dark:text-neutral-400">{currentPadraoMeta.note}</p>
            )}
            {selectedFunction && (
                <label className={`${styles.checkboxLabel} mt-3`}>
                    <input
                        id="military-pro-labore-in-pension"
                        type="checkbox"
                        className={styles.checkbox}
                        checked={proLaboreInPension}
                        onChange={event => onChangeInputs({ proLaboreInPension: event.target.checked })}
                    />
                    <span>Incluir pro labore na base da {rules.pension.label} (premissa condicional)</span>
                </label>
            )}
            {!inactive && rankVersion?.course_notes && rankVersion.course_notes.length > 0 && (
                <p className="mt-2 text-body-xs text-neutral-500 dark:text-neutral-400">
                    {rankVersion.course_notes.join(' ')}
                </p>
            )}

            {promotion && promotionTarget !== undefined && (
                <MilitaryPromotionNotice
                    config={promotion}
                    salaries={{ from: currentSalary, to: promotionTarget }}
                    gratificationRate={courtConfig.remunerationModel?.activityGratificationRate ?? 0}
                    competence={competence}
                    admissionYear={inputs.admissionYear}
                    onChange={admissionYear => onChangeInputs({ admissionYear })}
                />
            )}

            {memory && (
                <div className="mt-2">
                    <PresetGrossSummary compact lines={summaryLines} />
                </div>
            )}
        </MilitaryCard>
    );
};
