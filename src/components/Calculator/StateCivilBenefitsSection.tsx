import React from 'react';
import { missingStateCivilAnswers, stateCivilCompetence, stateCivilInputsOf, stateCivilParcelsOf } from '../../services/agency/adapters/stateCivilStateToParams';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { StateCivilInputs } from '../../types/stateCivilPayroll';
import { formatCurrency } from '../../utils/calculations';
import { CheckField, NumberField } from './MilitaryFields';
import { StateCivilCard, StateCivilParcelResult, stateCivilTextClass, type StateCivilSectionProps } from './StateCivilCard';

/** Auxílios do mês: créditos isentos, informados por dias, idade e número de filhos. */
export const StateCivilBenefitsSection: React.FC<StateCivilSectionProps> = ({ courtConfig, state, memory, onChange }: StateCivilSectionProps) => {
    const { benefits: rules } = courtConfig.stateCivilPayroll!.rules;
    const inputs = stateCivilInputsOf(state);
    const benefits = inputs.benefits ?? {};
    const competence = stateCivilCompetence(state);
    const food = resolveMonth(rules.food.versions, competence);
    const transport = resolveMonth(rules.transport.versions, competence);
    const health = resolveMonth(rules.health.versions, competence);
    const childcare = resolveMonth(rules.childcare.versions, competence);
    const parcels = stateCivilParcelsOf(state, courtConfig, memory).filter(parcel => parcel.origin === 'auxilio');
    const problem = missingStateCivilAnswers(courtConfig, competence, inputs).find(item => item.id === 'auxilios')?.message;
    const set = (patch: NonNullable<StateCivilInputs['benefits']>) => onChange({ benefits: { ...benefits, ...patch } });
    const hasHealth = benefits.healthAge !== undefined;

    return (
        <StateCivilCard id="auxilios" title="Auxílios" source={food?.source} help={
            <>
                <p>Os auxílios entram no líquido e ficam fora da previdência, do IAMSPE e do Imposto de Renda. Campo em branco não entra na conta.</p>
                {food && <p>Alimentação: {formatCurrency(food.daily_amount)} por dia trabalhado, inclusive remoto. Férias e faltas não contam.</p>}
                {transport && <p>Transporte: {formatCurrency(transport.daily_amount)} por dia presencial.</p>}
                {childcare && <p>Creche-escola: {formatCurrency(childcare.amount)} por criança. Filho com deficiência: {formatCurrency(childcare.disability_amount)} por filho.</p>}
                <p>Os dois últimos dependem de requerimento aprovado. O acréscimo de saúde por deficiência ou doença grave não entra na conta.</p>
            </>
        }>
            <div className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField label="Dias trabalhados no mês" value={benefits.workedDays} onChange={workedDays => set({ workedDays })} />
                <NumberField label="Dias presenciais" value={benefits.presentialDays} onChange={presentialDays => set({ presentialDays })} />
            </div>
            <CheckField label="Recebo auxílio-saúde" checked={hasHealth}
                // A idade já respondida no IAMSPE é a mesma pessoa; o campo continua editável.
                onChange={checked => set({ healthAge: checked ? inputs.age ?? null : undefined })} />
            {hasHealth && health && (
                <div className="max-w-xs">
                    <NumberField label="Sua idade" value={benefits.healthAge ?? undefined} onChange={age => set({ healthAge: age ?? null })} />
                </div>
            )}
            <div className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField label="Filhos com auxílio creche-escola" value={benefits.childcareChildren} onChange={childcareChildren => set({ childcareChildren })} />
                <NumberField label="Filhos com deficiência, com o auxílio" value={benefits.disabledChildren} onChange={disabledChildren => set({ disabledChildren })} />
            </div>
            {problem && <p role="status" className="text-body-sm font-semibold text-warning-800 dark:text-warning-200">{problem}</p>}
            {!problem && inputs.benefits && parcels.length === 0 && !inputs.positionId && <p className={stateCivilTextClass}>Os valores aparecem depois de escolher o cargo.</p>}
            <StateCivilParcelResult parcels={parcels} memory={memory} label="Auxílios do mês" />
        </StateCivilCard>
    );
};
