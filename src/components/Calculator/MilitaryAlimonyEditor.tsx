import React from 'react';
import type { MilitaryAlimonyInput, MilitaryAlimonyMemory, MilitaryAlimonyRow, MilitaryInputs } from '../../types/militaryPayroll';
import { AlimonyCompositionEditor, type AlimonyCompositionChanges } from './alimony/AlimonyCompositionEditor';
import { AlimonyModeFields } from './alimony/AlimonyModeFields';
import { hint } from './alimony/alimonyStyles';
import { useAlimonyEditor } from './alimony/useAlimonyEditor';
import { Field } from './MilitaryFields';
import { styles } from './styles';

interface Props {
    inputs: MilitaryInputs;
    memory?: MilitaryAlimonyMemory;
    ready: boolean;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

const toRows = (rows: MilitaryAlimonyRow[] = []) =>
    rows.map(row => ({ id: row.key, label: row.label, value: row.amount, checked: row.included }));

/** Pensão alimentícia: percentual ou valor fixo, composição da base e título que permite deduzir do IRRF. */
export const MilitaryAlimonyEditor: React.FC<Props> = ({ inputs, memory, ready, onChange }) => {
    const alimony: MilitaryAlimonyInput = inputs.alimony ?? { amount: 0 };
    const { hasLegalTitle } = alimony;
    const editor = useAlimonyEditor();
    const change = (patch: Partial<MilitaryAlimonyInput>) => onChange({ alimony: { ...alimony, ...patch } });
    const composition = memory?.composition;

    const apply = ({ rows, otherBase, otherDeductions }: AlimonyCompositionChanges) => {
        change({
            included: { ...alimony.included, ...rows },
            ...(otherBase !== undefined ? { otherBase } : {}),
            ...(otherDeductions !== undefined ? { otherDeductions } : {}),
        });
        editor.close();
    };

    if (editor.isEditing) {
        return (
            <AlimonyCompositionEditor
                credits={toRows(composition?.credits)}
                extraPays={toRows(composition?.extraPays)}
                deductions={toRows(composition?.deductions)}
                otherBase={alimony.otherBase ?? 0}
                otherDeductions={alimony.otherDeductions ?? 0}
                ready={ready}
                deductionsHint="Descontos avulsos adicionados na etapa Descontos aparecem aqui. Marque os que devem ser abatidos da base da pensão."
                onCancel={editor.close}
                onApply={apply}
            />
        );
    }

    return (
        <div className="space-y-4">
            {!ready && <p role="status" className={hint}>Atualizando…</p>}
            <AlimonyModeFields
                mode={alimony.mode ?? 'fixo'}
                percent={alimony.percent ?? 30}
                fixedAmount={alimony.amount}
                onModeChange={mode => change({ mode, ...(mode === 'percentual' ? { percent: alimony.percent ?? 30 } : {}) })}
                onPercentChange={percent => change({ percent: Math.min(100, percent) })}
                onFixedAmountChange={amount => change({ amount })}
                onCustomize={editor.open}
                customizeRef={editor.customizeRef}
            />
            <Field label="Há decisão judicial, acordo homologado ou escritura pública?">
                <select
                    className={styles.input}
                    value={hasLegalTitle === undefined ? '' : hasLegalTitle ? 'sim' : 'nao'}
                    onChange={event => change({ hasLegalTitle: event.target.value ? event.target.value === 'sim' : undefined })}
                >
                    <option value="">Selecione</option>
                    <option value="sim">Sim</option>
                    <option value="nao">Não</option>
                </select>
            </Field>
            <p className={hint}>Só com o “Sim” o valor entra nas deduções do IRRF.</p>
        </div>
    );
};
