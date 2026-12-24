import React from 'react';
import type { Clock } from 'lucide-react';
import type { MilitaryExtraDuty, MilitaryInputs, MilitaryPayMode, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';
import { MilitaryHelp } from './MilitaryCard';
import { MilitaryDejemEditor, MilitaryDelegatedEditor } from './MilitaryDutyEditors';
import {
    MilitaryExamsEditor,
    MilitaryRepresentationEditor,
    MilitaryTeachingClassesEditor,
} from './MilitaryEntrega3Editors';
import { MilitaryResultsBonusEditor, MilitaryTravelDailiesEditor } from './MilitaryBonusTravelEditors';
import { militaryEventElementId, type MilitaryEvent, type MilitaryEventId } from './militarySections';
import { PresetGrossSummary } from './PresetGrossSummary';
import { RubricCardHeading } from './RubricCardHeading';
import { RubricEditorDialog } from './RubricEditorDialog';
import { styles } from './styles';

interface MilitaryEventRowProps {
    event: MilitaryEvent;
    icon: typeof Clock;
    credit: boolean;
    helpText: string;
    source?: string;
    editing: boolean;
    inputs: MilitaryInputs;
    dutyRule?: NonNullable<MilitaryPayrollRules['duty_shift']>['versions'][number];
    dejemImpact?: MilitaryExtraDuty['dejemTaxImpact'];
    amount?: { value: number; kind: 'gross' | 'discount' };
    net?: number;
    summaryLines: Array<{ label: string; value: number; isDiscount?: boolean }>;
    onEdit: () => void;
    onClose: () => void;
    onRemove: () => void;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

export const MilitaryEventRow: React.FC<MilitaryEventRowProps> = ({
    event,
    icon,
    credit,
    helpText,
    source,
    editing,
    inputs,
    dutyRule,
    dejemImpact,
    amount,
    net,
    summaryLines,
    onEdit,
    onClose,
    onRemove,
    onChange,
}) => {
    const cardId = militaryEventElementId(event.id);
    const panelId = `${cardId}-editor`;
    const help = { label: `Explicação sobre ${event.label}`, content: <MilitaryHelp source={source}>{helpText}</MilitaryHelp> };

    const moneyField = (label: string, value: number, change: (value: number) => void) => (
        <label className="block">
            <span className={styles.label}>{label}</span>
            <input
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                className={styles.input}
                placeholder="0,00"
                value={value || ''}
                onChange={ev => change(toPositiveNumber(ev.target.value))}
            />
        </label>
    );

    const renderFields = (id: MilitaryEventId) => {
        switch (id) {
            case 'decimo':
                return (
                    <label className="block">
                        <span className={styles.label}>Parte do 13º</span>
                        <select className={styles.input} value={inputs.payMode} onChange={ev => onChange({ payMode: ev.target.value as MilitaryPayMode })}>
                            <option value="natalina_1">1ª parte do 13º</option>
                            <option value="natalina_2">2ª parte do 13º</option>
                        </select>
                    </label>
                );
            case 'ferias':
                return <p className="text-body-sm text-neutral-600 dark:text-neutral-400">O valor é calculado sobre a remuneração do mês, sem outros campos a preencher.</p>;
            case 'jornada':
                return <MilitaryDejemEditor inputs={inputs} dutyRule={dutyRule} dejemImpact={dejemImpact} onChange={onChange} />;
            case 'delegada':
                return <MilitaryDelegatedEditor inputs={inputs} onChange={onChange} />;
            case 'representacao':
                return <MilitaryRepresentationEditor inputs={inputs} onChange={onChange} />;
            case 'aulas_pm':
                return <MilitaryTeachingClassesEditor inputs={inputs} onChange={onChange} />;
            case 'bancas_pm':
                return <MilitaryExamsEditor kind="bancas" inputs={inputs} onChange={onChange} />;
            case 'comissoes_pm':
                return <MilitaryExamsEditor kind="comissoes" inputs={inputs} onChange={onChange} />;
            case 'br':
                return <MilitaryResultsBonusEditor inputs={inputs} onChange={onChange} />;
            case 'diaria_viagem':
                return <MilitaryTravelDailiesEditor inputs={inputs} onChange={onChange} />;
            default:
                return moneyField('Total dos descontos (R$)', inputs.otherDiscounts ?? 0, otherDiscounts => onChange({ otherDiscounts }));
        }
    };

    return (
        <div id={cardId} tabIndex={-1} className={`${styles.statementRow} ${calculatorTargetClass}`}>
            <RubricCardHeading
                title={event.label}
                icon={icon}
                discount={!credit}
                amount={amount}
                net={net}
                help={help}
                remove={{ label: `Remover ${event.label}`, onClick: onRemove }}
                panelId={panelId}
                onEdit={onEdit}
            />
            <RubricEditorDialog
                id={panelId}
                cardId={cardId}
                title={event.label}
                discount={!credit}
                help={help}
                open={editing}
                onClose={onClose}
            >
                <div className="space-y-4">
                    {renderFields(event.id)}
                    {summaryLines.length > 0 && <PresetGrossSummary compact lines={summaryLines} />}
                </div>
            </RubricEditorDialog>
        </div>
    );
};
