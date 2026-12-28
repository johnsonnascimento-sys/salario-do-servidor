import React from 'react';
import type { CalculatorState, CourtConfig } from '../../../types';
import { resolveDailiesDailyRate } from '../../../utils/dailiesRules';
import type { getDailiesPresentation } from '../dailiesPresentation';
import { CheckField, formatPercent, hintClass, SegmentedChoice } from './DailiesControls';

interface Props {
    title: string;
    state: CalculatorState;
    info: ReturnType<typeof getDailiesPresentation>;
    config?: CourtConfig | null;
    update: (field: keyof CalculatorState, value: any) => void;
    styles: any;
}

export const getTripReductions = (state: CalculatorState, info: ReturnType<typeof getDailiesPresentation>, config?: CourtConfig | null) =>
    ((info.abroad && !state.diariasQtd ? info.rateConfig : config?.dailies)?.rateReductions ?? []).filter(item => !(item.serverOnly && info.isMagistrate));

/** Fechada por padrão; o título resume o que está marcado. */
export const DailiesSpecialSection: React.FC<Props> = ({ title, state, info, config, update, styles }) => {
    const id = React.useId();
    const isMpu = info.normProfile === 'mpu';
    const derived = config?.dailies?.derivedFromMinister;
    const reductions = getTripReductions(state, info, config);
    const role = state.diariasEquipeTrabalho ? 'equipe' : state.diariasAssessoramentoMagistrado ? 'assistencia' : 'nenhuma';
    const defaultTeam = isMpu
        ? (/analista/i.test(state.cargo) || /^cc[1-4]$/i.test(state.funcao) ? 'cc5' : 'analista')
        : (/analista/i.test(state.cargo) ? 'cj' : 'analista');
    const teamOptions = isMpu ? [
        { id: 'cc5', label: 'Cargo em Comissão (CC-5 a CC-7 / CNE)', cargo: 'Analista do MPU', funcao: 'CC-5' },
        { id: 'analista', label: 'Analista do MPU / CC-1 a CC-4', cargo: 'Analista do MPU', funcao: '' },
    ] : [
        { id: 'cj', label: 'Cargo em Comissão (CJ)', cargo: 'Analista Judiciário', funcao: 'CJ-4' },
        { id: 'analista', label: 'Analista Judiciário', cargo: 'Analista Judiciário', funcao: '' },
        ...(/auxiliar/i.test(state.cargo) ? [{ id: 'tecnico', label: 'Técnico Judiciário', cargo: 'Técnico Judiciário', funcao: '' }] : []),
    ];
    const chooseRole = (next: string) => {
        update('diariasEquipeTrabalho', next === 'equipe');
        if (next === 'equipe' && !state.diariasEquipeTrabalhoMaiorCargo) update('diariasEquipeTrabalhoMaiorCargo', defaultTeam);
        update('diariasAssessoramentoMagistrado', next === 'assistencia');
        if (next !== 'assistencia') update('diariasAcompanhamentoIntegral', false);
    };
    const toggleReduction = (reductionId: string, checked: boolean) => update('diariasReducoes', checked
        ? [...(state.diariasReducoes ?? []), reductionId] : (state.diariasReducoes ?? []).filter(item => item !== reductionId));
    const assistance = isMpu ? 'Assessoramento a membro' : 'Assistência a magistrado';
    const active = [
        !info.isMagistrate && role === 'equipe' && 'equipe de trabalho',
        !info.isMagistrate && role === 'assistencia' && assistance.toLowerCase(),
        ...reductions.filter(item => state.diariasReducoes?.includes(item.id)).map(item => `diária a ${formatPercent(item.factor)}`),
    ].filter(Boolean).join(', ');

    return <details className="group border-b border-neutral-200 pb-3 dark:border-neutral-700">
        <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-2 focus-visible:outline focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
            <h4 className="text-body-lg font-bold">{title}</h4>
            <span className="text-body-xs">{active || 'nenhuma'} <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-180">⌄</span></span>
        </summary>
        <div className="space-y-4 pt-3">
            {!info.isMagistrate && <>
                <SegmentedChoice legend="Condição da viagem" value={role} onChange={chooseRole}
                    options={[{ value: 'nenhuma', label: 'Nenhuma' }, { value: 'equipe', label: 'Equipe de trabalho' }, { value: 'assistencia', label: assistance }]} />
                {role === 'equipe' && <div>
                    <label htmlFor={`${id}-team`} className={styles.label}>Maior diária entre os membros da equipe</label>
                    <select id={`${id}-team`} className={styles.input} value={state.diariasEquipeTrabalhoMaiorCargo || defaultTeam} onChange={event => update('diariasEquipeTrabalhoMaiorCargo', event.target.value)}>
                        {teamOptions.map(option => <option key={option.id} value={option.id}>{option.label} — {info.rateMoney(resolveDailiesDailyRate({ dailiesConfig: info.rateConfig, cargo: option.cargo, funcao: option.funcao, hasCommissionRole: Boolean(option.funcao) }))}</option>)}
                    </select>
                    <p className={`mt-1 ${hintClass}`}>Vale a maior entre a sua diária e a da equipe.</p>
                </div>}
                {role === 'assistencia' && <div className="space-y-2">
                    <div>
                        <label htmlFor={`${id}-authority`} className={styles.label}>Autoridade assistida</label>
                        <select id={`${id}-authority`} className={styles.input} value={info.params.diariasAutoridadeAssistida} onChange={event => update('diariasAutoridadeAssistida', event.target.value)}>
                            {info.authorityOptions.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
                        </select>
                    </div>
                    <CheckField styles={styles} checked={Boolean(state.diariasAcompanhamentoIntegral)} onChange={checked => update('diariasAcompanhamentoIntegral', checked)}
                        label={`${isMpu ? 'Assessoramento técnico especial, em tempo integral e na mesma hospedagem' : 'Acompanhamento em tempo integral, na mesma hospedagem'}${derived?.fullTimeAccompanimentPercentage ? ` (${formatPercent(derived.fullTimeAccompanimentPercentage)})` : ''}`} />
                    {info.assisted && <p className={hintClass}>Diária aplicada: {info.rateMoney(info.assisted.serverRate)} ({formatPercent(info.assisted.percentage)} da diária da autoridade).</p>}
                </div>}
            </>}
            {reductions.map(item => <div key={item.id}>
                <CheckField styles={styles} label={`${item.label} (${formatPercent(item.factor)} da diária)`} checked={Boolean(state.diariasReducoes?.includes(item.id))} onChange={checked => toggleReduction(item.id, checked)} />
                {item.reference && <p className={hintClass}>{item.reference}</p>}
            </div>)}
        </div>
    </details>;
};
