import React from 'react';
import { FileSpreadsheet } from 'lucide-react';
import type { MilitaryManualRubric, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';
import { PresetGrossSummary } from './PresetGrossSummary';
import { RubricCardHeading } from './RubricCardHeading';
import { RubricEditorDialog } from './RubricEditorDialog';
import { styles } from './styles';

interface MilitaryManualRubricRowProps {
    entry: MilitaryManualRubric;
    index: number;
    credit: boolean;
    rules: MilitaryPayrollRules;
    suggestions: string[];
    editing: boolean;
    onEdit: () => void;
    onClose: () => void;
    onRemove: () => void;
    onUpdate: (patch: Partial<MilitaryManualRubric>) => void;
}

export const MilitaryManualRubricRow: React.FC<MilitaryManualRubricRowProps> = ({
    entry,
    index,
    credit,
    rules,
    suggestions,
    editing,
    onEdit,
    onClose,
    onRemove,
    onUpdate,
}) => {
    const title = entry.descricao.trim() || `${credit ? 'Crédito' : 'Desconto'} avulso · ${index + 1}`;
    const cardId = `manual-rubrica-${entry.id}`;
    const panelId = `${cardId}-editor`;
    const isRepresentation = credit && entry.categoria === 'representacao_nao_incorporada';
    const incidenceTags = credit ? [
        entry.incideIR && 'IRRF',
        entry.incidePrevidencia && rules.pension.label,
        !isRepresentation && entry.incideAssistenciaMedica && rules.medical_assistance.label,
    ].filter(Boolean).join(', ') : '';

    return (
        <div id={cardId} tabIndex={-1} className={`${styles.statementRow} ${calculatorTargetClass}`}>
            <RubricCardHeading
                title={title}
                icon={FileSpreadsheet}
                discount={!credit}
                amount={entry.valor > 0 ? { value: entry.valor, kind: credit ? 'gross' : 'discount' } : undefined}
                remove={{ label: `Remover ${title}`, onClick: onRemove }}
                panelId={panelId}
                onEdit={onEdit}
            />
            <RubricEditorDialog
                id={panelId}
                cardId={cardId}
                title={title}
                discount={!credit}
                open={editing}
                onClose={onClose}
            >
                <div className="space-y-4">
                    <div>
                        <label htmlFor={`mil-desc-${entry.id}`} className={styles.label}>Descrição da verba</label>
                        <input
                            id={`mil-desc-${entry.id}`}
                            type="text"
                            className={styles.input}
                            value={entry.descricao}
                            placeholder={credit ? 'Ex.: Acerto Retroativo, Diferença Salarial...' : 'Ex.: Empréstimo Consignado, Pensão Alimentícia...'}
                            onChange={ev => onUpdate({ descricao: ev.target.value })}
                        />
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-body-xs text-neutral-500 dark:text-neutral-400">
                            <span>Sugestões rápidas:</span>
                            {suggestions.map(label => (
                                <button
                                    key={label}
                                    type="button"
                                    onClick={() => onUpdate({ descricao: label })}
                                    className={`rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-neutral-700 transition-colors dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 ${credit
                                        ? 'hover:border-brand-blue/40 hover:text-brand-blue dark:hover:border-brand-sky/40 dark:hover:text-brand-sky'
                                        : 'hover:border-error-400/50 hover:text-error-700 dark:hover:border-error-700 dark:hover:text-error-300'}`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <label className="block">
                        <span className={styles.label}>Valor (R$)</span>
                        <input
                            type="number"
                            min={0}
                            step="0.01"
                            inputMode="decimal"
                            className={styles.input}
                            placeholder="0,00"
                            value={entry.valor || ''}
                            onChange={ev => onUpdate({ valor: toPositiveNumber(ev.target.value) })}
                        />
                    </label>

                    {credit ? (
                        <>
                            <label className="block">
                                <span className={styles.label}>Natureza do crédito</span>
                                <select
                                    className={styles.input}
                                    value={entry.categoria ?? 'avulsa'}
                                    onChange={ev => {
                                        const categoria = ev.target.value === 'representacao_nao_incorporada'
                                            ? 'representacao_nao_incorporada'
                                            : 'avulsa';
                                        onUpdate({
                                            categoria,
                                            ...(categoria === 'representacao_nao_incorporada' ? { incideAssistenciaMedica: false } : {}),
                                        });
                                    }}
                                >
                                    <option value="avulsa">Crédito avulso</option>
                                    <option value="representacao_nao_incorporada">Representação não incorporada (fora da CBPM)</option>
                                </select>
                            </label>
                            <fieldset className="space-y-2 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-neutral-700 dark:bg-neutral-800/50">
                                <legend className="px-1 text-body-xs font-semibold text-brand-ink dark:text-white">Incidências tributárias</legend>
                                <label className={styles.checkboxLabel}>
                                    <input type="checkbox" className={styles.checkbox} checked={entry.incideIR} onChange={ev => onUpdate({ incideIR: ev.target.checked })} />
                                    <span>Incide IRRF mensal</span>
                                </label>
                                <label className={styles.checkboxLabel}>
                                    <input type="checkbox" className={styles.checkbox} checked={entry.incidePrevidencia} onChange={ev => onUpdate({ incidePrevidencia: ev.target.checked })} />
                                    <span>Incide {rules.pension.label}</span>
                                </label>
                                <label className={styles.checkboxLabel}>
                                    <input
                                        type="checkbox"
                                        className={styles.checkbox}
                                        disabled={isRepresentation}
                                        checked={!isRepresentation && entry.incideAssistenciaMedica}
                                        onChange={ev => onUpdate({ incideAssistenciaMedica: ev.target.checked })}
                                    />
                                    <span>
                                        Incide {rules.medical_assistance.label}
                                        {isRepresentation ? ' (excluída por lei para representações)' : ''}
                                    </span>
                                </label>
                                <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                                    Créditos avulsos não alteram quinquênio, sexta-parte, pro labore, 13º, férias nem a soma do abate-teto.
                                </p>
                            </fieldset>
                        </>
                    ) : (
                        <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                            Descontos avulsos reduzem o líquido da folha, sem alterar bases de previdência, CBPM ou IRRF.
                        </p>
                    )}

                    {entry.valor > 0 && (
                        <PresetGrossSummary
                            compact
                            lines={[
                                { label: title, value: entry.valor, isDiscount: !credit },
                                ...(credit ? [{ label: 'Incidências ativas', value: 0, displayValue: incidenceTags || 'Nenhuma' }] : []),
                            ]}
                        />
                    )}
                </div>
            </RubricEditorDialog>
        </div>
    );
};
