import React from 'react';
import { stateCivilPositionOf } from '../../services/agency/adapters/stateCivilAddons';
import {
    changeStateCivilCommission,
    EMPTY_COMMISSION,
    stateCivilCompetence,
    stateCivilInputsOf,
    stateCivilParcelsOf,
    stateCivilPositionOptions,
    stateCivilSteps,
    type StateCivilChange,
} from '../../services/agency/adapters/stateCivilStateToParams';
import type { StateCivilCommissionInput, StateCivilWorkplaceId } from '../../types/stateCivilPayroll';
import { formatCurrency } from '../../utils/calculations';
import { STATE_CIVIL_WORKPLACE_LABELS } from '../../utils/stateCivilPayslip';
import { StateCivilCard, type StateCivilSectionProps } from './StateCivilCard';
import { StateCivilTableParcels } from './StateCivilTableParcels';
import { styles } from './styles';

type Props = Omit<StateCivilSectionProps, 'onChange'> & { onChange: (change: StateCivilChange) => void };

/** Classe, lotação, nível e opção do servidor efetivo nomeado para cargo em comissão. */
export const StateCivilCommissionSection: React.FC<Props> = ({ courtConfig, state, memory, onChange }: Props) => {
    const inputs = stateCivilInputsOf(state);
    const commission = inputs.commission ?? EMPTY_COMMISSION;
    const competence = stateCivilCompetence(state);
    const position = stateCivilPositionOf(courtConfig, competence, commission);
    const steps = stateCivilSteps(courtConfig, competence, position?.reference);
    const parcels = stateCivilParcelsOf(state, courtConfig, memory).filter(parcel => parcel.origin === undefined);
    const set = (patch: Partial<StateCivilCommissionInput>) => onChange(changeStateCivilCommission(courtConfig, competence, inputs, patch));

    return (
        <StateCivilCard id="cargo-em-comissao" title="Cargo em comissão" source={parcels.at(-1)?.source} help={
            <>
                <p>As rubricas do cargo efetivo continuam, e uma rubrica própria paga o que falta para o total da classe.</p>
                <p>A SPPREV incide só sobre o cargo efetivo. Em Previdência, marque a opção se você contribui também sobre a diferença.</p>
            </>
        }>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="block md:col-span-2">
                    <span className={styles.label}>Classe em comissão</span>
                    <select className={styles.input} value={position?.id ?? ''} onChange={event => set({ positionId: event.target.value })}>
                        {!position && <option value="">Escolha o cargo em comissão</option>}
                        {stateCivilPositionOptions(courtConfig, competence, 'so_comissao').map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                    </select>
                </label>
                <label className="block">
                    <span className={styles.label}>Lotação da comissão</span>
                    <select className={styles.input} value={commission.workplace} disabled={!position} onChange={event => set({ workplace: event.target.value as StateCivilWorkplaceId })}>
                        {(Object.keys(STATE_CIVIL_WORKPLACE_LABELS) as StateCivilWorkplaceId[]).map(item => {
                            const offered = !position || Boolean(position.workplaces[item]);
                            return <option key={item} value={item} disabled={!offered}>{STATE_CIVIL_WORKPLACE_LABELS[item]}{offered ? '' : ' (sem tabela para este cargo)'}</option>;
                        })}
                    </select>
                </label>
                <label className="block">
                    <span className={styles.label}>Nível da comissão</span>
                    <select className={styles.input} value={commission.step} disabled={!position} onChange={event => set({ step: event.target.value })}>
                        {!position && <option value={commission.step}>Escolha o cargo primeiro</option>}
                        {steps.map(([step, salary]) => <option key={step} value={step}>{step} - padrão de {formatCurrency(salary)}</option>)}
                    </select>
                </label>
            </div>
            <label className={styles.checkboxLabel}>
                <input type="checkbox" className={styles.checkbox} checked={commission.keepsOwnPay === true} onChange={event => set({ keepsOwnPay: event.target.checked })} />
                <span>Optei pelo vencimento do meu cargo efetivo</span>
            </label>
            <StateCivilTableParcels parcels={parcels} memory={memory} emptyText="Escolha os dois cargos para ver as parcelas da tabela." />
        </StateCivilCard>
    );
};
