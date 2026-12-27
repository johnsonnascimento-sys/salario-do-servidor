import React from 'react';
import { missingStateCivilAnswers, stateCivilCompetence, stateCivilInputsOf, stateCivilParcelsOf } from '../../services/agency/adapters/stateCivilStateToParams';
import { isPermanenceRestricted, PERMANENCE_ID } from '../../services/agency/engine/modules/stateCivilPermanence';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { StateCivilPermanenceInput } from '../../types/stateCivilPayroll';
import { formatPercentValue } from '../../utils/stateCivilPayslip';
import { NumberField } from './MilitaryFields';
import { StateCivilCard, StateCivilParcelResult, stateCivilTextClass, type StateCivilSectionProps } from './StateCivilCard';
import { styles } from './styles';

/** Abono de permanência já concedido: crédito do mês, calculado sobre a SPPREV. */
export const StateCivilPermanenceSection: React.FC<StateCivilSectionProps> = ({ courtConfig, state, memory, onChange }: StateCivilSectionProps) => {
    const { rules } = courtConfig.stateCivilPayroll!;
    const inputs = stateCivilInputsOf(state);
    const { permanence } = inputs;
    const competence = stateCivilCompetence(state);
    const rule = resolveMonth(rules.permanence_allowance.versions, competence);
    const parcels = stateCivilParcelsOf(state, courtConfig, memory).filter(parcel => parcel.id === PERMANENCE_ID);
    const problem = missingStateCivilAnswers(courtConfig, competence, inputs).find(item => item.id === 'abono')?.message;
    const set = (patch: Partial<StateCivilPermanenceInput>) => onChange({ permanence: { ...permanence, ...patch } });

    return (
        <StateCivilCard id="abono-permanencia" title="Abono de permanência" source={rule?.source} help={
            <>
                <p>É pago a quem já pode se aposentar e continua trabalhando. O simulador não confere esse direito.</p>
                {rule?.contribution_percent !== undefined && <p>Em {competence.slice(0, 4)}, o Tribunal paga {formatPercentValue(rule.contribution_percent)} da SPPREV do mês.</p>}
                <p>O abono entra no IAMSPE e no Imposto de Renda. No 13º e no terço de férias, ele fica fora, com opção de incluir em Personalizar.</p>
            </>
        }>
            <label className={styles.checkboxLabel}>
                <input type="checkbox" className={styles.checkbox} checked={Boolean(permanence)} onChange={event => onChange({ permanence: event.target.checked ? {} : undefined })} />
                <span>Recebo abono de permanência</span>
            </label>
            {permanence && rule && inputs.positionId && isPermanenceRestricted(rules, inputs.positionId, competence) && (
                <label className={styles.checkboxLabel}>
                    <input type="checkbox" className={styles.checkbox} checked={permanence.earlierRetirementRule === true}
                        onChange={event => set({ earlierRetirementRule: event.target.checked || undefined })} />
                    <span>Meu direito vem de regra de aposentadoria anterior à EC nº 49/2020</span>
                </label>
            )}
            {permanence && (
                <details className="rounded-xl border border-neutral-200 px-4 py-2 dark:border-neutral-800">
                    <summary className="min-h-11 cursor-pointer py-2.5 text-body-sm font-semibold text-neutral-800 dark:text-neutral-100">O valor não bate com o seu contracheque?</summary>
                    <div className="grid max-w-xl grid-cols-1 gap-4 pb-2 sm:grid-cols-2">
                        <NumberField label="Percentual da SPPREV (%)" step="0.01" max={100} value={permanence.percent} onChange={percent => set({ percent })} />
                        <NumberField label="Ou o valor do contracheque (R$)" step="0.01" value={permanence.informedAmount} onChange={informedAmount => set({ informedAmount })} />
                    </div>
                </details>
            )}
            {problem && <p role="status" className="text-body-sm font-semibold text-warning-800 dark:text-warning-200">{problem}</p>}
            {permanence && !problem && parcels.length === 0 && <p className={stateCivilTextClass}>O valor aparece depois da resposta sobre a previdência.</p>}
            <StateCivilParcelResult parcels={parcels} memory={memory} label="Abono de permanência" />
        </StateCivilCard>
    );
};
