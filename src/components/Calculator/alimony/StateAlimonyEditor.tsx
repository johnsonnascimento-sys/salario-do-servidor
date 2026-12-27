import React from 'react';
import type { StateAlimonyComposition, StateAlimonyInput, StateAlimonyRow } from '../../../types/stateAlimony';
import { AlimonyCompositionEditor, type AlimonyCompositionChanges } from './AlimonyCompositionEditor';
import { AlimonyModeFields } from './AlimonyModeFields';
import { AlimonyTitleField } from './AlimonyTitleField';
import { hint } from './alimonyStyles';
import { useAlimonyEditor } from './useAlimonyEditor';

interface Props {
    alimony: StateAlimonyInput;
    /** Composição devolvida pelo motor, no percentual. */
    composition?: StateAlimonyComposition;
    ready: boolean;
    deductionsHint: string;
    onChange: (patch: Partial<StateAlimonyInput>) => void;
}

const toRows = (rows: StateAlimonyRow[] = []) =>
    rows.map(row => ({ id: row.key, label: row.label, value: row.amount, checked: row.included }));

/** Pensão alimentícia: percentual ou valor fixo, composição da base e título que permite deduzir do IRRF. */
export const StateAlimonyEditor: React.FC<Props> = ({ alimony, composition, ready, deductionsHint, onChange }: Props) => {
    const editor = useAlimonyEditor();

    const apply = ({ rows, otherBase, otherDeductions }: AlimonyCompositionChanges) => {
        onChange({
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
                deductionsHint={deductionsHint}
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
                onModeChange={mode => onChange({ mode, ...(mode === 'percentual' ? { percent: alimony.percent ?? 30 } : {}) })}
                onPercentChange={percent => onChange({ percent: Math.min(100, percent) })}
                onFixedAmountChange={amount => onChange({ amount })}
                onCustomize={editor.open}
                customizeRef={editor.customizeRef}
            />
            <AlimonyTitleField value={alimony.hasLegalTitle} percentage={alimony.mode === 'percentual'} onChange={value => onChange({ hasLegalTitle: value })} />
        </div>
    );
};
