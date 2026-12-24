import React from 'react';
import { resolveMonth } from '../../services/config/monthlyRule';
import type {
    MilitaryAviationCyclePhase,
    MilitaryAviationRole,
    MilitaryInputs,
    MilitaryOrganicCompensationInput,
    MilitaryOrganicCompensationMemory,
    MilitaryPayrollRules,
} from '../../types/militaryPayroll';
import { MilitaryCard } from './MilitaryCard';
import { PresetGrossSummary } from './PresetGrossSummary';
import { styles } from './styles';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';

interface Props {
    rules: MilitaryPayrollRules;
    inputs: MilitaryInputs;
    competence: string;
    memory?: MilitaryOrganicCompensationMemory;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

const defaultAviation = (competence: string): MilitaryOrganicCompensationInput => ({
    active: false,
    role: 'piloto',
    phase: 'aquisicao_inicial',
    grantAct: '',
    annualCycle: `${competence.slice(0, 4)}-01/${competence.slice(0, 4)}-12`,
    currentCycleHours: 0,
    previousCycleHours: 0,
    healthLeaveDays: 0,
});

/**
 * Entrega 3A — Card de Compensação Orgânica / Aviação Policial (CAvPM).
 * Exibe conflito explícito com insalubridade sem apagar silenciosamente dados existentes.
 */
export const MilitaryAviationCard: React.FC<Props> = ({ rules, inputs, competence, memory, onChange }) => {
    const config = rules.organic_compensation;
    if (!config) return null;
    const rule = resolveMonth<NonNullable<MilitaryPayrollRules['organic_compensation']>['versions'][number]>(
        config.versions,
        competence,
    );
    const current = inputs.organicCompensation ?? defaultAviation(competence);
    const hazardActive = inputs.hazardDegree ? inputs.hazardDegree !== 'none' : inputs.hazardPay;
    const hasConflict = current.active && current.phase !== 'cessacao' && hazardActive;

    const patch = (next: Partial<MilitaryOrganicCompensationInput>) => {
        onChange({ organicCompensation: { ...current, ...next } });
    };

    return (
        <MilitaryCard
            id="compensacao-organica"
            title={config.label}
            source={rule?.source}
            help="LC nº 745/1993 e Decreto nº 38.541/1994. Exige ato de concessão, função e horas anuais mínimas em missão policial. Inacumulável com insalubridade; sem reflexos em ATS e sexta-parte."
        >
            <label className={styles.checkboxLabel}>
                <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={current.active}
                    onChange={ev => patch({ active: ev.target.checked })}
                />
                <span>Possui designação/concessão de Compensação Orgânica (CAvPM)</span>
            </label>

            {hasConflict && (
                <div
                    role="alert"
                    className="rounded-xl border border-warning-300 bg-warning-50 p-3 text-body-xs text-warning-900 dark:border-warning-700 dark:bg-warning-900/20 dark:text-warning-200"
                >
                    <p className="font-semibold">
                        Conflito: Compensação Orgânica e Insalubridade são inacumuláveis (LC nº 745/1993, art. 9º).
                    </p>
                    <p className="mt-1">Nenhum dado foi apagado automaticamente. Retire a insalubridade para calcular a aviação:</p>
                    <button
                        type="button"
                        onClick={() => onChange({ hazardPay: false, hazardDegree: 'none' })}
                        className="mt-2 inline-flex min-h-9 items-center rounded-lg border border-warning-400 bg-white px-3 py-1.5 text-body-xs font-semibold text-warning-900 hover:bg-warning-100 dark:border-warning-600 dark:bg-neutral-900 dark:text-warning-100"
                    >
                        Retirar insalubridade
                    </button>
                </div>
            )}

            {current.active && (
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                        <span className={styles.label}>Função aérea</span>
                        <select
                            className={styles.input}
                            value={current.role}
                            onChange={ev => patch({ role: ev.target.value as MilitaryAviationRole })}
                        >
                            {rule && Object.entries(rule.roles).map(([key, def]) => (
                                <option key={key} value={key}>
                                    {def.label} ({(def.rate * 100).toFixed(0)}% · {def.min_annual_hours} h/ano)
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="block">
                        <span className={styles.label}>Momento do ciclo anual</span>
                        <select
                            className={styles.input}
                            value={current.phase}
                            onChange={ev => patch({ phase: ev.target.value as MilitaryAviationCyclePhase })}
                        >
                            <option value="aquisicao_inicial">Aquisição inicial</option>
                            <option value="manutencao">Manutenção</option>
                            <option value="cessacao">Cessação</option>
                        </select>
                    </label>
                    <label className="block">
                        <span className={styles.label}>Ato de concessão</span>
                        <input
                            type="text"
                            className={styles.input}
                            value={current.grantAct}
                            onChange={ev => patch({ grantAct: ev.target.value })}
                            placeholder="Ex.: Boletim Geral nº ..."
                        />
                    </label>
                    <label className="block">
                        <span className={styles.label}>Período anual de apuração</span>
                        <input
                            type="text"
                            className={styles.input}
                            value={current.annualCycle}
                            onChange={ev => patch({ annualCycle: ev.target.value })}
                            placeholder="Ex.: 2026-01/2026-12"
                        />
                    </label>
                    <label className="block">
                        <span className={styles.label}>Horas no ciclo atual</span>
                        <input
                            type="number"
                            min={0}
                            step={1}
                            className={styles.input}
                            value={current.currentCycleHours ?? 0}
                            onChange={ev => patch({ currentCycleHours: toPositiveNumber(ev.target.value) })}
                        />
                    </label>
                    <label className="block">
                        <span className={styles.label}>Horas no ciclo antecedente</span>
                        <input
                            type="number"
                            min={0}
                            step={1}
                            className={styles.input}
                            value={current.previousCycleHours ?? 0}
                            onChange={ev => patch({ previousCycleHours: toPositiveNumber(ev.target.value) })}
                        />
                    </label>
                    {current.phase === 'cessacao' && (
                        <label className="block">
                            <span className={styles.label}>Início do ciclo seguinte (AAAA-MM)</span>
                            <input
                                type="month"
                                className={styles.input}
                                value={current.nextCycleStart ?? ''}
                                onChange={ev => patch({ nextCycleStart: ev.target.value })}
                                placeholder="Ex.: 2027-01"
                            />
                        </label>
                    )}
                    <label className="block">
                        <span className={styles.label}>Licença-saúde no ciclo (dias)</span>
                        <input
                            type="number"
                            min={0}
                            step={1}
                            className={styles.input}
                            value={current.healthLeaveDays ?? 0}
                            onChange={ev => patch({ healthLeaveDays: toPositiveNumber(ev.target.value) })}
                        />
                    </label>
                </div>
            )}

            {memory && (
                <PresetGrossSummary
                    compact
                    lines={[{ label: `${config.label} (${memory.roleLabel})`, value: memory.amount, isDiscount: false }]}
                />
            )}
        </MilitaryCard>
    );
};
