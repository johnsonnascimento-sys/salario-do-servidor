import React, { useEffect, useState } from 'react';
import { inactiveStatusOf } from '../../services/agency/engine/modules/militaryInactive';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { Clock } from 'lucide-react';
import type { MilitaryActiveCreditMemory, MilitaryAlimonyMemory, MilitaryExtraDuty, MilitaryInputs, MilitaryPayrollRules, MilitaryThirteenthMemory, MilitaryVacationMemory, MilitaryVacationRuleVersion } from '../../types/militaryPayroll';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { MilitaryLeaveCashEditor, MilitaryRelocationEditor, MilitarySubstitutionEditor } from './MilitaryActiveCreditEditors';
import { MilitaryInternationalTravelEditor, MilitaryPermanenceEditor, MilitarySessionFeeEditor } from './MilitaryActiveCreditExtraEditors';
import { MilitaryDesignationEditor } from './MilitaryAccumulationCard';
import { MilitaryAlimonyEditor } from './MilitaryAlimonyEditor';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';
import { MilitaryHelp } from './MilitaryCard';
import { MilitaryDejemEditor, MilitaryDelegatedEditor } from './MilitaryDutyEditors';
import {
    MilitaryExamsEditor,
    MilitaryRepresentationEditor,
    MilitaryTeachingClassesEditor,
} from './MilitaryEntrega3Editors';
import { MilitaryResultsBonusEditor, MilitaryTravelDailiesEditor } from './MilitaryBonusTravelEditors';
import { MilitaryThirteenthEditor, MilitaryVacationEditor } from './MilitaryThirteenthVacationEditors';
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
    rules: MilitaryPayrollRules;
    rank: { cargo: string; padrao: string };
    competence: string;
    activeCredit?: MilitaryActiveCreditMemory;
    /** Exercício da folha. */
    year: number;
    dutyRule?: NonNullable<MilitaryPayrollRules['duty_shift']>['versions'][number];
    dejemImpact?: MilitaryExtraDuty['dejemTaxImpact'];
    alimony?: MilitaryAlimonyMemory;
    thirteenth?: MilitaryThirteenthMemory;
    vacation?: MilitaryVacationMemory;
    calculationReady: boolean;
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
    rules,
    rank,
    competence,
    activeCredit,
    year,
    dutyRule,
    dejemImpact,
    alimony,
    thirteenth,
    vacation,
    calculationReady,
    amount,
    net,
    summaryLines,
    onEdit,
    onClose,
    onRemove,
    onChange,
}) => {
    const [personalizing, setPersonalizing] = useState(false);
    // Fechar o painel descarta o rascunho de "Personalizar cálculo".
    useEffect(() => { if (!editing) setPersonalizing(false); }, [editing]);
    const cardId = militaryEventElementId(event.id);
    const panelId = `${cardId}-editor`;
    const help = { label: `Explicação sobre ${event.label}`, content: <MilitaryHelp topic={event.id} source={source}>{helpText}</MilitaryHelp> };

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

    const inactive = Boolean(inactiveStatusOf(rules, inputs));
    const renderFields = (id: MilitaryEventId) => {
        switch (id) {
            case 'decimo':
                return <MilitaryThirteenthEditor key={String(editing)} inputs={inputs} inactive={inactive} year={year} onChange={onChange}
                    memory={calculationReady ? thirteenth : undefined} onPersonalizingChange={setPersonalizing} />;
            case 'ferias':
                return <MilitaryVacationEditor key={String(editing)} inputs={inputs} onChange={onChange}
                    medicalByDefault={resolveMonth<MilitaryVacationRuleVersion>(rules.vacation?.versions, competence)?.medical_default_included ?? true}
                    fullDays={resolveMonth<MilitaryVacationRuleVersion>(rules.vacation?.versions, competence)?.full_days}
                    memory={calculationReady ? vacation : undefined} onPersonalizingChange={setPersonalizing} />;
            case 'jornada':
                return <MilitaryDejemEditor inputs={inputs} dutyRule={dutyRule} dejemImpact={dejemImpact} onChange={onChange} />;
            case 'delegada':
                return <MilitaryDelegatedEditor config={rules.delegated_activity} inputs={inputs} onChange={onChange} />;
            case 'representacao':
                return <MilitaryRepresentationEditor inputs={inputs} onChange={onChange} incorporatedOnly={inactive} />;
            case 'aulas_pm':
                return <MilitaryTeachingClassesEditor rules={rules} competence={competence} inputs={inputs} onChange={onChange} />;
            case 'bancas_pm':
                return <MilitaryExamsEditor kind="bancas" rules={rules} competence={competence} inputs={inputs} onChange={onChange} />;
            case 'comissoes_pm':
                return <MilitaryExamsEditor kind="comissoes" rules={rules} competence={competence} inputs={inputs} onChange={onChange} />;
            case 'br':
                return <MilitaryResultsBonusEditor rules={rules} competence={competence} inputs={inputs} onChange={onChange} />;
            case 'diaria_viagem':
                return <MilitaryTravelDailiesEditor rules={rules} competence={competence} inputs={inputs} onChange={onChange} />;
            case 'substituicao':
                return <MilitarySubstitutionEditor inputs={inputs} rules={rules} rank={rank} competence={competence} memory={activeCredit} onChange={onChange} />;
            case 'ajuda_custo':
                return <MilitaryRelocationEditor inputs={inputs} rules={rules} rank={rank} competence={competence} memory={activeCredit} onChange={onChange} />;
            case 'licenca_premio':
                return <MilitaryLeaveCashEditor rules={rules} competence={competence} inputs={inputs} memory={activeCredit} onChange={onChange} />;
            case 'jeton':
                return <MilitarySessionFeeEditor inputs={inputs} rules={rules} competence={competence} memory={activeCredit} onChange={onChange} />;
            case 'abono_permanencia':
                return <MilitaryPermanenceEditor inputs={inputs} memory={activeCredit} onChange={onChange} />;
            case 'viagem_internacional':
                return <MilitaryInternationalTravelEditor inputs={inputs} memory={activeCredit} onChange={onChange} />;
            case 'reserva_designada':
                return <MilitaryDesignationEditor inputs={inputs} rules={rules} competence={competence} memory={activeCredit} onChange={onChange} />;
            case 'pensao':
                return <MilitaryAlimonyEditor inputs={inputs} memory={alimony} ready={calculationReady} onChange={onChange} />;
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
                    {!personalizing && summaryLines.length > 0 && <PresetGrossSummary compact lines={summaryLines} />}
                </div>
            </RubricEditorDialog>
        </div>
    );
};
