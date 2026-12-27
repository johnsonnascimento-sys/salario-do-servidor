import React, { useState } from 'react';
import {
    changeStateCivilPosition,
    changeStateCivilSituation,
    changeStateCivilWorkplace,
    stateCivilCompetence,
    stateCivilInputsOf,
    stateCivilParcelsOf,
    stateCivilPositionOptions,
    stateCivilSteps,
    type StateCivilChange,
} from '../../services/agency/adapters/stateCivilStateToParams';
import type { CalculatorState, CourtConfig } from '../../types';
import type { StateCivilPayrollMemory, StateCivilSituation, StateCivilWorkplaceId } from '../../types/stateCivilPayroll';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../../services/agency/engine/decimalPrecision';
import { formatCurrency } from '../../utils/calculations';
import { formatPercentValue, STATE_CIVIL_SITUATION_LABELS, STATE_CIVIL_WORKPLACE_LABELS, stateCivilStepName } from '../../utils/stateCivilPayslip';
import { StateCivilAmountList, StateCivilCard, StateCivilPendencyNotes, stateCivilTextClass } from './StateCivilCard';
import { styles } from './styles';

interface Props {
    courtConfig: CourtConfig;
    state: CalculatorState;
    memory?: StateCivilPayrollMemory;
    onChange: (change: StateCivilChange) => void;
}

const SITUATIONS: StateCivilSituation[] = ['efetivo', 'efetivo_em_comissao', 'so_comissao'];
const normalize = (value: string) => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Situação, cargo, lotação e grau, com as parcelas da tabela logo abaixo. */
export const StateCivilBasicSection: React.FC<Props> = ({ courtConfig, state, memory, onChange }: Props) => {
    const [query, setQuery] = useState('');
    const inputs = stateCivilInputsOf(state);
    const competence = stateCivilCompetence(state);
    const positions = stateCivilPositionOptions(courtConfig, competence, inputs.situation);
    const position = positions.find(item => item.id === inputs.positionId);
    const words = normalize(query).split(/\s+/).filter(Boolean);
    const matches = positions.filter(item => words.every(word => normalize(item.label).includes(word)));
    // O cargo escolhido continua na lista, para a busca não parecer que o trocou.
    const listed = position && !matches.includes(position) ? [position, ...matches] : matches;
    const steps = stateCivilSteps(courtConfig, competence, position?.reference);
    // Gratificações e adicionais têm cartão próprio.
    const parcels = stateCivilParcelsOf(state, courtConfig, memory).filter(parcel => parcel.origin === undefined);
    const total = centsToCurrency(sumClosedCents(parcels.map(parcel => roundHalfUpToCents(parcel.amount))));
    const stepName = stateCivilStepName(inputs.situation);
    const workplaces = (Object.keys(STATE_CIVIL_WORKPLACE_LABELS) as StateCivilWorkplaceId[]);
    const set = (patch: Partial<typeof inputs>) => onChange({ inputs: { ...inputs, ...patch }, removed: [] });

    return (
        <StateCivilCard id="dados-principais" title="Dados principais" source={parcels[0]?.source} help={
            <>
                <p>O cargo define a referência da tabela. O grau (A a R) ou o nível (1 ou 2) define o padrão de vencimento.</p>
                <p>A Gratificação Judiciária e as outras parcelas são percentuais de um padrão de referência. Em gabinete, o que passa da tabela geral aparece em linha própria.</p>
            </>
        }>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="block md:col-span-2">
                    <span className={styles.label}>Situação</span>
                    <select className={styles.input} value={inputs.situation}
                        onChange={event => onChange(changeStateCivilSituation(courtConfig, competence, inputs, event.target.value as StateCivilSituation))}>
                        {SITUATIONS.map(item => (
                            <option key={item} value={item} disabled={item === 'efetivo_em_comissao'}>
                                {STATE_CIVIL_SITUATION_LABELS[item]}{item === 'efetivo_em_comissao' ? ' (ainda não disponível)' : ''}
                            </option>
                        ))}
                    </select>
                </label>

                <div className="space-y-2 md:col-span-2">
                    <label className="block">
                        <span className={styles.label}>Buscar cargo</span>
                        <input type="search" className={styles.input} value={query} placeholder="Digite parte do nome" autoComplete="off"
                            onChange={event => setQuery(event.target.value)} />
                    </label>
                    <p role="status" className="text-body-xs text-neutral-600 dark:text-neutral-400">
                        {words.length === 0 ? `${positions.length} cargos na lista.`
                            : matches.length === 0 ? 'Nenhum cargo com esse nome. Confira a situação escolhida.'
                                : matches.length === 1 ? '1 cargo encontrado. Escolha-o na lista abaixo.'
                                    : `${matches.length} cargos encontrados. Escolha na lista abaixo.`}
                    </p>
                    <label className="block">
                        <span className={styles.label}>Cargo</span>
                        <select className={styles.input} value={position?.id ?? ''}
                            onChange={event => onChange(changeStateCivilPosition(courtConfig, competence, inputs, event.target.value))}>
                            {!position && <option value="">Escolha o cargo</option>}
                            {listed.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                        </select>
                    </label>
                    {position && (
                        <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                            {courtConfig.careerCatalog?.cargoLabels?.[position.reference] ?? `Referência ${position.reference}`}
                        </p>
                    )}
                </div>

                <label className="block">
                    <span className={styles.label}>Lotação</span>
                    <select className={styles.input} value={inputs.workplace} disabled={!position}
                        onChange={event => onChange(changeStateCivilWorkplace(courtConfig, competence, inputs, event.target.value as StateCivilWorkplaceId))}>
                        {workplaces.map(item => {
                            const offered = !position || Boolean(position.workplaces[item]);
                            return (
                                <option key={item} value={item} disabled={!offered}>
                                    {STATE_CIVIL_WORKPLACE_LABELS[item]}{offered ? '' : ' (sem tabela para este cargo)'}
                                </option>
                            );
                        })}
                    </select>
                </label>
                <label className="block">
                    <span className={styles.label}>{stepName === 'nível' ? 'Nível' : 'Grau'}</span>
                    <select className={styles.input} value={inputs.step} disabled={!position} onChange={event => set({ step: event.target.value })}>
                        {!steps.some(([step]) => step === inputs.step) && <option value={inputs.step}>Escolha o cargo primeiro</option>}
                        {steps.map(([step, salary]) => <option key={step} value={step}>{step} - padrão de {formatCurrency(salary)}</option>)}
                    </select>
                </label>
            </div>

            {parcels.length > 0 ? (
                <div aria-live="polite">
                    <StateCivilAmountList label="Parcelas da tabela" lines={[
                        ...parcels.map(parcel => ({
                            label: parcel.label,
                            detail: parcel.percent !== undefined && parcel.percentBase !== undefined
                                ? `${formatPercentValue(parcel.percent)} de ${formatCurrency(parcel.percentBase)}` : undefined,
                            value: formatCurrency(parcel.amount),
                        })),
                        { label: 'Total da tabela', value: formatCurrency(total), emphasized: true },
                    ]} />
                </div>
            ) : <p className={stateCivilTextClass}>Escolha o cargo para ver as parcelas da tabela.</p>}
            <StateCivilPendencyNotes memory={memory} subjects={parcels.map(parcel => parcel.label)} />
        </StateCivilCard>
    );
};
