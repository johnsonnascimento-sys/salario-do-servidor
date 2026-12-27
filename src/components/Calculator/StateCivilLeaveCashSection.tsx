import React from 'react';
import { missingStateCivilAnswers, stateCivilCompetence, stateCivilInputsOf } from '../../services/agency/adapters/stateCivilStateToParams';
import { LEAVE_CASH_KINDS } from '../../services/agency/engine/modules/stateCivilLeaveCash';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { StateCivilLeaveCashInput, StateCivilLeaveCashKind } from '../../types/stateCivilEvents';
import { stateCivilLeaveCashText } from '../../utils/stateCivilEventText';
import { MilitaryExtraShell } from './MilitaryExtraShell';
import { CheckField, NumberField } from './MilitaryFields';
import { StateCivilCard, StateCivilYesNo, type StateCivilSectionProps } from './StateCivilCard';
import { StateCivilEventResult } from './StateCivilEventResult';

/** Licença-prêmio e férias pagas em dinheiro, cada uma com as suas linhas, fora das bases do mês. */
export const StateCivilLeaveCashSection: React.FC<StateCivilSectionProps> = ({ courtConfig, state, memory, onChange }: StateCivilSectionProps) => {
    const { rules } = courtConfig.stateCivilPayroll!;
    const inputs = stateCivilInputsOf(state);
    const { leaveCash = {} } = inputs;
    const competence = stateCivilCompetence(state);
    const rule = resolveMonth(rules.leave_cash.versions, competence);
    const problem = missingStateCivilAnswers(courtConfig, competence, inputs).find(item => item.id === 'pecunia')?.message;
    const save = (kind: StateCivilLeaveCashKind, value: StateCivilLeaveCashInput | undefined) => {
        const { [kind]: _, ...others } = leaveCash;
        const next = value ? { ...others, [kind]: value } : others;
        onChange({ leaveCash: Object.keys(next).length > 0 ? next : undefined });
    };

    return (
        <StateCivilCard id="licenca-premio" title="Licença-prêmio e férias em dinheiro" source={rule?.source} help={rule && (
            <>
                <p>O pagamento depende de programa do Tribunal, de saldo e de autorização. Informe os dias que serão pagos.</p>
                <p>Cada dia vale um {rule.month_day_divisor} avos da remuneração do mês. Nas férias, o terço entra se ainda não foi pago.</p>
                <p>Sem Imposto de Renda quando os dias não foram gozados por necessidade do serviço.</p>
            </>
        )}>
            {LEAVE_CASH_KINDS.map(({ kind, id, label }) => {
                const leave = leaveCash[kind];
                const event = memory?.events?.find(item => item.id === id);
                const set = (patch: Partial<StateCivilLeaveCashInput>) => save(kind, { ...leave, ...patch });
                return (
                    <div key={kind} className="space-y-4">
                        <CheckField label={label} checked={Boolean(leave)} onChange={checked => save(kind, checked ? {} : undefined)} />
                        {leave && (
                            <MilitaryExtraShell title={`Personalizar ${label.toLowerCase()}`} saved={leave} onApply={next => save(kind, next)} onPersonalizingChange={() => undefined}
                                composition={event?.composition} manualLabel="Valor bruto no demonstrativo (R$)"
                                rows={event ? [{ label: event.creditLabel, gross: event.gross, net: event.net }] : undefined}
                                summary={(
                                    <div className="space-y-4">
                                        <div className="max-w-xs"><NumberField label="Dias pagos em dinheiro" value={leave.days} onChange={days => set({ days })} /></div>
                                        {kind === 'ferias' && (
                                            <StateCivilYesNo name={`${id}-terco`} legend="O terço destas férias já foi pago?" value={leave.thirdPaid}
                                                options={{ yes: 'Sim, já foi pago', no: 'Não, entra agora' }} onChange={thirdPaid => set({ thirdPaid })} />
                                        )}
                                        <StateCivilYesNo name={`${id}-motivo`} legend="Os dias não foram gozados por necessidade do serviço?" value={leave.serviceNeed}
                                            hint="A resposta decide o Imposto de Renda."
                                            options={{ yes: 'Sim, o gozo foi indeferido', no: 'Não, foi por outro motivo' }} onChange={serviceNeed => set({ serviceNeed })} />
                                    </div>
                                )}>
                                {() => null}
                            </MilitaryExtraShell>
                        )}
                        {event && <StateCivilEventResult event={event} memory={memory} detail={event.manual ? 'Valor informado por você' : event.leaveCash && stateCivilLeaveCashText(event.leaveCash)} />}
                    </div>
                );
            })}
            {problem && <p role="status" className="text-body-sm font-semibold text-warning-800 dark:text-warning-200">{problem}</p>}
        </StateCivilCard>
    );
};
