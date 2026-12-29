import React from 'react';
import { hazardNeedsConfirmation, stateCivilGratificationOptions } from '../../services/agency/adapters/stateCivilAddons';
import { stateCivilCompetence, stateCivilInputsOf, stateCivilParcelsOf } from '../../services/agency/adapters/stateCivilStateToParams';
import { REPRESENTATION_ID } from '../../services/agency/engine/modules/stateCivilGratifications';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { StateCivilHazardDegree } from '../../types/stateCivilPayroll';
import { formatCurrency } from '../../utils/calculations';
import { formatPercentValue } from '../../utils/stateCivilPayslip';
import { StateCivilCard, StateCivilParcelResult, stateCivilTextClass, type StateCivilSectionProps } from './StateCivilCard';
import { styles } from './styles';
import { MoneyField } from './NumericTextField';

const DEGREES: [StateCivilHazardDegree, string][] = [['minimo', 'Mínimo'], ['medio', 'Médio'], ['maximo', 'Máximo']];

/** Gratificações por designação e insalubridade. Só aparece o que o cargo e a lotação admitem. */
export const StateCivilGratificationsSection: React.FC<StateCivilSectionProps> = ({ courtConfig, state, memory, onChange }: StateCivilSectionProps) => {
    const { rules } = courtConfig.stateCivilPayroll!;
    const inputs = stateCivilInputsOf(state);
    const competence = stateCivilCompetence(state);
    const options = stateCivilGratificationOptions(courtConfig, competence, inputs);
    const parcels = stateCivilParcelsOf(state, courtConfig, memory).filter(parcel => parcel.origin === 'gratificacao');
    const hazardRule = resolveMonth(rules.hazard_pay.versions, competence);
    const chosen = inputs.gratifications ?? [];
    const { hazardPay } = inputs;

    return (
        <>
            <StateCivilCard id="gratificacoes" title="Gratificações por atividade" source={options[0]?.source} help={
                <p>Marque só o que está no seu contracheque. Cada gratificação depende de designação ou de exercício em unidade específica e é um percentual do padrão 1‑A.</p>
            }>
                {options.length === 0 ? (
                    <p className={stateCivilTextClass}>
                        {inputs.positionId ? 'Nenhuma gratificação cadastrada vale para este cargo.' : 'Escolha o cargo em Dados básicos para ver as gratificações que valem para ele.'}
                    </p>
                ) : (
                    <fieldset>
                        <legend className="mb-1 text-body font-semibold text-neutral-800 dark:text-neutral-100">Quais você recebe?</legend>
                        {options.map(option => (
                            <label key={option.id} className={styles.checkboxLabel}>
                                <input type="checkbox" className={styles.checkbox} checked={chosen.includes(option.id)} onChange={event => onChange({
                                    gratifications: event.target.checked ? [...chosen, option.id] : chosen.filter(id => id !== option.id),
                                    ...(option.id === REPRESENTATION_ID && !event.target.checked && { representationAmount: undefined }),
                                })} />
                                <span>{option.label} ({formatPercentValue(option.percent)} do 1‑A)</span>
                            </label>
                        ))}
                    </fieldset>
                )}
                {chosen.includes(REPRESENTATION_ID) && options.some(option => option.id === REPRESENTATION_ID) && (
                    <label className="block max-w-xs">
                        <span className={styles.label}>Valor da representação no contracheque (R$)</span>
                        <MoneyField className={styles.input} value={inputs.representationAmount ?? undefined}
                            onValue={value => onChange({ representationAmount: value ?? null })}
                            aria-label="Valor da representação no contracheque (R$)" />
                        <span className="mt-1 block text-body-xs text-neutral-600 dark:text-neutral-400">
                            O valor muda conforme a função. Em branco, a conta usa o percentual acima.
                        </span>
                    </label>
                )}
                <StateCivilParcelResult parcels={parcels.filter(parcel => parcel.id !== 'insalubridade')} memory={memory} label="Gratificações por atividade" />
            </StateCivilCard>

            {hazardRule && (
                <StateCivilCard id="insalubridade" title="Insalubridade" source={hazardRule.source} help={
                    <p>O grau vem do laudo. Os valores são os da tabela do Estado: falta confirmar se o Tribunal usa os mesmos.</p>
                }>
                    <label className="block max-w-md">
                        <span className={styles.label}>Grau do laudo</span>
                        <select className={styles.input} value={hazardPay?.degree ?? ''} onChange={event => onChange({
                            hazardPay: event.target.value ? { ...hazardPay, degree: event.target.value as StateCivilHazardDegree } : undefined,
                        })}>
                            <option value="">Não recebo insalubridade</option>
                            {DEGREES.map(([degree, label]) => <option key={degree} value={degree}>{label} - {formatCurrency(hazardRule.degrees[degree])}</option>)}
                        </select>
                    </label>
                    {hazardPay && hazardNeedsConfirmation(courtConfig, competence, inputs) && (
                        <div>
                            <label className={styles.checkboxLabel}>
                                <input type="checkbox" className={styles.checkbox} checked={hazardPay.besidesTableParcel === true}
                                    onChange={event => onChange({ hazardPay: { ...hazardPay, besidesTableParcel: event.target.checked } })} />
                                <span>Meu contracheque paga a insalubridade além das outras parcelas da tabela</span>
                            </label>
                            <p className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-400">
                                A tabela deste cargo já inclui uma parcela em reais que pode ser a própria insalubridade. Se for, escolha “Não recebo insalubridade”.
                            </p>
                        </div>
                    )}
                    <StateCivilParcelResult parcels={parcels.filter(parcel => parcel.id === 'insalubridade')} memory={memory} label="Insalubridade" />
                </StateCivilCard>
            )}
        </>
    );
};
