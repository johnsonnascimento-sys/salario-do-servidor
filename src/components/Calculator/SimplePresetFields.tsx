import React from 'react';
import { CalculatorState, CourtConfig } from '../../types';
import { isAqTitleAllowedForCareer, resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import { transportAttendanceMaxDays } from '../../services/config/benefitReference';
import { formatSpecificGratificationRate } from '../../utils/gratificationSelection';
import { toReferenceMonthIndex } from '../../utils/referenceDateUtils';
import { PredefinedRubricId, toPositiveNumber } from './dynamicPayrollForm.helpers';

interface SimplePresetFieldsProps {
    presetId: PredefinedRubricId;
    state: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    styles: any;
    isNovoAQ: boolean;
    courtConfig?: CourtConfig;
}

export const SimplePresetFields: React.FC<SimplePresetFieldsProps> = ({
    presetId,
    state,
    update,
    styles,
    isNovoAQ,
    courtConfig
}) => {
    const fieldId = React.useId();
    if (presetId === 'aq') {
        const aqCap = resolveOrgCapabilities(courtConfig).aq;
        const allowedTitle = (value: number) => isAqTitleAllowedForCareer(aqCap.normativeProfile, state.cargo, value);
        if (isNovoAQ ? !aqCap.vrTitleOptions.length || !aqCap.vrTrainingOptions.length : !aqCap.titleOptions.length || !aqCap.trainingOptions.length) {
            return <p role="alert" className="text-body text-neutral-600 dark:text-neutral-300">As opções do adicional de qualificação não estão cadastradas para este órgão. O adicional não pode ser alterado aqui.</p>;
        }
        const groups = isNovoAQ ? [
            { label: 'Títulos (VR)', field: 'aqTituloVR' as const, options: aqCap.vrTitleOptions.map(opt => [opt.value, opt.label] as const) },
            { label: 'Treinamento (VR)', field: 'aqTreinoVR' as const, options: aqCap.vrTrainingOptions.map(opt => [opt.value, opt.label] as const) }
        ] : [
            { label: 'Títulos (%)', field: 'aqTituloPerc' as const, options: aqCap.titleOptions.filter(opt => allowedTitle(opt.value)).map(opt => [opt.value, opt.label] as const) },
            { label: 'Treinamento (%)', field: 'aqTreinoPerc' as const, options: aqCap.trainingOptions.map(opt => [opt.value, opt.label] as const) }
        ];
        return (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {groups.map(group => (
                    <div key={group.field}>
                        <label htmlFor={`${fieldId}-${group.field}`} className={styles.label}>{group.label}</label>
                        <select id={`${fieldId}-${group.field}`} className={styles.input} value={group.field === 'aqTituloPerc' && !allowedTitle(state.aqTituloPerc) ? 0 : state[group.field]} onChange={e => update(group.field, Number(e.target.value))}>
                            {group.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                    </div>
                ))}
            </div>
        );
    }

    if (presetId === 'gratificacao') {
        return (
            <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor={`${fieldId}-field-5`} className={styles.label}>Tipo</label>
                        <select id={`${fieldId}-field-5`} className={styles.input} value={state.gratEspecificaTipo} onChange={e => update('gratEspecificaTipo', e.target.value)}>
                            <option value="0">Nenhuma</option>
                            <option value="gae">GAE ({formatSpecificGratificationRate('gae', courtConfig)})</option>
                            <option value="gas">GAS ({formatSpecificGratificationRate('gas', courtConfig)})</option>
                        </select>
                    </div>
                    <label className={`${styles.checkboxLabel} md:mt-8`}>
                        <input
                            type="checkbox"
                            className={styles.checkbox}
                            checked={state.incidirPSSGrat}
                            onChange={e => update('incidirPSSGrat', e.target.checked)}
                        />
                        <span>Incluir na base do PSS</span>
                    </label>
                </div>
            </div>
        );
    }

    if (presetId === 'vantagens') {
        return (
            <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label htmlFor={`${fieldId}-field-6`} className={styles.label}>VPNI (Lei)</label>
                        <input id={`${fieldId}-field-6`} type="number" className={styles.input} value={state.vpni_lei} onChange={e => update('vpni_lei', toPositiveNumber(e.target.value))} />
                    </div>
                    <div>
                        <label htmlFor={`${fieldId}-field-7`} className={styles.label}>VPNI (Decisao)</label>
                        <input id={`${fieldId}-field-7`} type="number" className={styles.input} value={state.vpni_decisao} onChange={e => update('vpni_decisao', toPositiveNumber(e.target.value))} />
                    </div>
                    <div>
                        <label htmlFor={`${fieldId}-field-8`} className={styles.label}>ATS</label>
                        <input id={`${fieldId}-field-8`} type="number" className={styles.input} value={state.ats} onChange={e => update('ats', toPositiveNumber(e.target.value))} />
                    </div>
                </div>
            </div>
        );
    }

    if (presetId === 'abono') {
        return (
            <div className="space-y-3">
                <label className={styles.checkboxLabel}>
                    <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={state.recebeAbono}
                        onChange={e => {
                            update('recebeAbono', e.target.checked);
                            if (e.target.checked) {
                                update('gaactaIncideAbono', true);
                                update('decimoIncideAbono', true);
                                update('feriasIncideAbono', true);
                            }
                        }}
                    />
                    <span>Recebe abono de permanencia</span>
                </label>
            </div>
        );
    }

    if (presetId === 'aux_transporte') {
        const month = String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0');
        const maxDays = transportAttendanceMaxDays(courtConfig, `${state.anoRef}-${month}`);
        const attendance = maxDays ? state.auxTransportePresencial : undefined;
        return (
            <div className="space-y-3">
                {maxDays > 0 && (
                    <label className={styles.checkboxLabel}>
                        <input type="checkbox" className={styles.checkbox} checked={Boolean(attendance)}
                            onChange={e => update('auxTransportePresencial', e.target.checked ? { gastoDiario: 0, dias: 0 } : undefined)} />
                        <span>Calcular pelos dias presenciais (híbrido ou plantão)</span>
                    </label>
                )}
                {attendance ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className={styles.label}>
                            Gasto diário de ida e volta (R$)
                            <input type="number" min="0" step="0.01" className={styles.input} value={attendance.gastoDiario}
                                onChange={e => update('auxTransportePresencial', { ...attendance, gastoDiario: toPositiveNumber(e.target.value) })} />
                        </label>
                        <label className={styles.label}>
                            Dias de deslocamento presencial
                            <input type="number" min="0" max={maxDays} step="1" className={styles.input} value={attendance.dias}
                                aria-describedby={`${fieldId}-aux-transporte-dias-ajuda`}
                                onChange={e => update('auxTransportePresencial', { ...attendance, dias: Math.min(maxDays, Math.trunc(toPositiveNumber(e.target.value))) })} />
                        </label>
                        <p id={`${fieldId}-aux-transporte-dias-ajuda`} className="text-body-xs text-neutral-600 dark:text-neutral-400 sm:col-span-2">
                            Exclua os dias sem deslocamento com direito ao auxílio, inclusive afastamentos com diárias.
                        </p>
                    </div>
                ) : <div>
                    <label htmlFor={`${fieldId}-field-11`} className={styles.label}>Gasto mensal de transporte (R$)</label>
                    <input id={`${fieldId}-field-11`} type="number" min="0" step="0.01" className={styles.input} value={state.auxTransporteGasto} onChange={e => update('auxTransporteGasto', toPositiveNumber(e.target.value))} />
                </div>}
            </div>
        );
    }

    return null;
};
