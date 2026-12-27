import React from 'react';
import { stateCivilCompetence, stateCivilInputsOf, stateCivilParcelsOf } from '../../services/agency/adapters/stateCivilStateToParams';
import { INCORPORATED_REPRESENTATION_ID } from '../../services/agency/engine/modules/stateCivilGratifications';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { StateCivilInputs } from '../../types/stateCivilPayroll';
import { formatPercentValue, stateCivilServiceTimeText } from '../../utils/stateCivilPayslip';
import { parseStateCivilNumber, StateCivilCard, StateCivilParcelResult, stateCivilTextClass, type StateCivilSectionProps } from './StateCivilCard';
import { styles } from './styles';

type ServiceTime = NonNullable<StateCivilInputs['serviceTime']>;

/** Quinquênios, sexta-parte e décimos incorporados. */
export const StateCivilServiceTimeSection: React.FC<StateCivilSectionProps> = ({ courtConfig, state, memory, onChange }: StateCivilSectionProps) => {
    const { rules } = courtConfig.stateCivilPayroll!;
    const inputs = stateCivilInputsOf(state);
    const rule = resolveMonth(rules.service_time.versions, stateCivilCompetence(state));
    const parcels = stateCivilParcelsOf(state, courtConfig, memory);
    const { serviceTime, qualification } = inputs;
    const set = (patch: Partial<ServiceTime>) => serviceTime && onChange({ serviceTime: { ...serviceTime, ...patch } });
    const reflection = rules.service_time.reflects_qualification;
    const notice = memory?.pendencies.find(item => item.id === 'tempo_servico');
    const comparesSalary = Boolean(inputs.incorporatedAmount) && (inputs.situation === 'efetivo_em_comissao' || Boolean(inputs.substitutions?.length));
    const legalNote = rules.pendencies.find(item => item.id === reflection.pending_id)?.message;

    return (
        <div className="space-y-4">
            <StateCivilCard id="tempo-servico" title="Quinquênios e sexta-parte" source={rule?.source} help={rule && (
                <>
                    <p>Cada {rule.quinquennium_years} anos de serviço dão {formatPercentValue(rule.quinquennium_percent)}. Aos {rule.sixth_part_years} anos entra também a sexta-parte.</p>
                    <p>O quinquênio completo até o dia 1º entra no mês inteiro. O que se completa depois entra no mês seguinte, com aviso.</p>
                </>
            )}>
                <label className="block max-w-md">
                    <span className={styles.label}>Como informar o tempo</span>
                    <select className={styles.input} value={serviceTime?.mode ?? ''} onChange={event => onChange({
                        serviceTime: event.target.value ? { ...serviceTime, mode: event.target.value as ServiceTime['mode'] } : undefined,
                    })}>
                        <option value="">Não recebo quinquênios</option>
                        <option value="periods">Pela quantidade de quinquênios</option>
                        <option value="admission">Pela data de ingresso</option>
                    </select>
                </label>
                {serviceTime?.mode === 'periods' && (
                    <label className="block max-w-xs">
                        <span className={styles.label}>Quinquênios completos</span>
                        <input type="number" inputMode="numeric" min={0} step={1} className={styles.input} value={serviceTime.periods ?? ''} placeholder="Quantidade"
                            onChange={event => set({ periods: parseStateCivilNumber(event.target.value) })} />
                    </label>
                )}
                {serviceTime?.mode === 'admission' && (
                    <div className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className="block">
                            <span className={styles.label}>Data de ingresso</span>
                            <input type="date" className={styles.input} value={serviceTime.admissionDate ?? ''} onChange={event => set({ admissionDate: event.target.value })} />
                        </label>
                        <label className="block">
                            <span className={styles.label}>Dias que não contam</span>
                            <input type="number" inputMode="numeric" min={0} step={1} className={styles.input} value={serviceTime.interruptionDays ?? ''} placeholder="0"
                                onChange={event => set({ interruptionDays: parseStateCivilNumber(event.target.value) })} />
                        </label>
                    </div>
                )}
                {serviceTime && qualification && (
                    <div>
                        <label className={styles.checkboxLabel}>
                            <input type="checkbox" className={styles.checkbox} checked={serviceTime.includesQualification ?? reflection.default}
                                onChange={event => set({ includesQualification: event.target.checked })} />
                            <span>Incluir o AQ na conta dos quinquênios e da sexta-parte</span>
                        </label>
                        {legalNote && <p className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-400">{legalNote}</p>}
                    </div>
                )}
                {memory?.serviceTime && <p className={stateCivilTextClass}>{stateCivilServiceTimeText(memory.serviceTime)}</p>}
                {notice && <p role="status" className="text-body-sm font-semibold text-warning-800 dark:text-warning-200">{notice.message}</p>}
                <StateCivilParcelResult parcels={parcels.filter(parcel => parcel.origin === 'tempo_servico')} memory={memory} label="Quinquênios e sexta-parte" />
            </StateCivilCard>

            {inputs.situation !== 'so_comissao' && (
                <StateCivilCard id="decimos" title="Décimos incorporados" help={
                    <p>Copie do contracheque o valor mensal já incorporado. O simulador não calcula a incorporação. Os décimos entram no AQ, nos quinquênios e na sexta-parte.</p>
                }>
                    <label className="block max-w-xs">
                        <span className={styles.label}>Valor mensal (R$)</span>
                        <input type="number" inputMode="decimal" min={0} step="0.01" className={styles.input} value={inputs.incorporatedAmount ?? ''} placeholder="0,00"
                            onChange={event => onChange({ incorporatedAmount: parseStateCivilNumber(event.target.value) })} />
                    </label>
                    {comparesSalary && (
                        <label className="block max-w-xs">
                            <span className={styles.label}>Parte de Gratificação Judiciária (R$)</span>
                            <input type="number" inputMode="decimal" min={0} step="0.01" className={styles.input} value={inputs.incorporatedJudicialAmount ?? ''} placeholder="0,00"
                                onChange={event => onChange({ incorporatedJudicialAmount: parseStateCivilNumber(event.target.value) })} />
                            <span className="mt-1 block text-body-xs text-neutral-600 dark:text-neutral-400">
                                Os décimos do salário base são abatidos da diferença da comissão ou da substituição. Esta parte não é.
                            </span>
                        </label>
                    )}
                    <StateCivilParcelResult parcels={parcels.filter(parcel => parcel.id === 'decimos')} memory={memory} label="Décimos incorporados" />
                </StateCivilCard>
            )}
            {inputs.situation !== 'so_comissao' && rules.rubrics.some(item => item.id === INCORPORATED_REPRESENTATION_ID) && (
                <StateCivilCard id="representacao-incorporada" title="Representação incorporada" help={
                    <p>Copie do contracheque o valor mensal da gratificação de representação já incorporada, como a do código 005.001. Ela entra nos quinquênios e na sexta-parte. A que depende de designação fica em Compensações especiais.</p>
                }>
                    <label className="block max-w-xs">
                        <span className={styles.label}>Representação incorporada por mês (R$)</span>
                        <input type="number" inputMode="decimal" min={0} step="0.01" className={styles.input} value={inputs.incorporatedRepresentation ?? ''} placeholder="0,00"
                            onChange={event => onChange({ incorporatedRepresentation: parseStateCivilNumber(event.target.value) })} />
                    </label>
                    <StateCivilParcelResult parcels={parcels.filter(parcel => parcel.id === INCORPORATED_REPRESENTATION_ID)} memory={memory} label="Representação incorporada" />
                </StateCivilCard>
            )}
        </div>
    );
};
