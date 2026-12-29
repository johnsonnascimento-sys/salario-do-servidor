import React, { useState } from 'react';
import type { CalculatorState } from '../../../types';
import { formatCurrency } from '../../../utils/calculations';
import { getDailiesPresentation, transportLegs } from '../dailiesPresentation';
import { CheckField, DailiesSection, hintClass, linkClass, nonNegative, NumberField, SegmentedChoice } from './DailiesControls';

interface Props {
    title: string;
    state: CalculatorState;
    info: ReturnType<typeof getDailiesPresentation>;
    /** O limite por dia precisa saber se o trecho é o da ida ou o da volta. */
    directionMatters: boolean;
    embarkationNotice?: string;
    update: (field: keyof CalculatorState, value: any) => void;
    styles: any;
}

type Route = 'nenhum' | 'ida' | 'volta' | 'metade' | 'completo';
const allLegs = transportLegs.map(leg => leg.id as string);
const routeLegs: Record<Exclude<Route, 'metade'>, string[]> = { nenhum: [], ida: allLegs.slice(0, 2), volta: allLegs.slice(2), completo: allLegs };
const sameLegs = (a: string[], b: string[]) => a.length === b.length && b.every(leg => a.includes(leg));

export const DailiesTransportSection: React.FC<Props> = ({ title, state, info, directionMatters, embarkationNotice, update, styles }) => {
    const [legsOpen, setLegsOpen] = useState(false);
    const { ownVehicleConfig, ownVehicle } = info;
    const selector = info.embarkationMode === 'selector';
    const legs = Array.isArray(state.diariasTrechosTransporte) ? state.diariasTrechosTransporte
        : state.diariasEmbarque === 'completo' ? allLegs : state.diariasEmbarque === 'metade' ? allLegs.slice(0, 2) : [];
    const directionOf = (next: string[]) => next.length > 0 && next.length < 4
        ? next.every(leg => routeLegs.ida.includes(leg)) ? 'ida' : next.every(leg => routeLegs.volta.includes(leg)) ? 'volta' : undefined : undefined;
    const setDirection = (direction?: 'ida' | 'volta') => { if (directionMatters && direction !== state.diariasEmbarqueSentido) update('diariasEmbarqueSentido', direction); };
    const selectLegs = (next: string[]) => {
        update('diariasTrechosTransporte', next);
        update('diariasEmbarque', next.length === 4 ? 'completo' : next.length ? 'metade' : 'nenhum');
        setDirection(directionOf(next));
    };
    const route: Route | null = selector
        ? state.diariasEmbarque === 'metade' && directionMatters ? state.diariasEmbarqueSentido ?? null : state.diariasEmbarque
        : (['nenhum', 'ida', 'volta', 'completo'] as const).find(item => sameLegs(legs, routeLegs[item])) ?? null;
    const chooseRoute = (next: Route) => {
        if (!selector) { selectLegs(routeLegs[next as keyof typeof routeLegs]); return; }
        update('diariasEmbarque', next === 'ida' || next === 'volta' ? 'metade' : next);
        setDirection(next === 'ida' || next === 'volta' ? next : undefined);
    };
    const options: Array<{ value: Route; label: string }> = selector && !directionMatters
        ? [{ value: 'nenhum', label: 'Nenhum' }, ...(info.half > 0 ? [{ value: 'metade' as const, label: 'Só ida ou só volta' }] : []), { value: 'completo', label: 'Ida e volta' }]
        : [{ value: 'nenhum', label: 'Nenhum' }, { value: 'ida', label: 'Só ida' }, { value: 'volta', label: 'Só volta' }, { value: 'completo', label: 'Ida e volta' }];
    const partial = !selector && route === null;
    const askDirection = directionMatters && !info.abroad && state.diariasEmbarque === 'metade' && !state.diariasEmbarqueSentido;

    const shown = info.additional > 0 ? info.additional : info.full;
    const paid = info.paidAdditional(shown);

    return <DailiesSection title={title}>
        {!info.embarkationCurrency ? <p className={hintClass}>{embarkationNotice ?? 'Não entra no cálculo da viagem internacional. Veja o motivo em Ver detalhamento do cálculo.'}</p> : <>
            <SegmentedChoice legend={info.label} value={route} options={options} onChange={chooseRoute} />
            {info.askCities && info.additional > 0 && <NumberField styles={styles} step="1" label="Cidades de destino" value={state.diariasCidadesDestino ?? 1}
                hint="O adicional é pago uma vez por cidade de destino." onChange={value => update('diariasCidadesDestino', Math.floor(nonNegative(value)))} />}
            <p className={hintClass}>{info.additional > 0 ? 'Valor' : 'Ida e volta'}: {info.embarkationMoney(paid)}.{paid < shown && ` Sem o limite por diária, seriam ${info.embarkationMoney(shown)}.`}{selector ? '' : ' Não é pago no trecho feito em veículo oficial.'}</p>
            {!selector && <>
                {!partial && <button type="button" className={linkClass} aria-expanded={legsOpen} onClick={() => setLegsOpen(!legsOpen)}>Usei veículo oficial em parte do caminho</button>}
                {(legsOpen || partial) && <fieldset>
                    <legend className={styles.label}>Trechos sem veículo oficial</legend>
                    {transportLegs.map(leg => <CheckField key={leg.id} styles={styles} label={leg.label} checked={legs.includes(leg.id)}
                        onChange={checked => selectLegs(checked ? [...legs, leg.id] : legs.filter(item => item !== leg.id))} />)}
                </fieldset>}
            </>}
            {askDirection && <label className={styles.label}>Sentido do trecho indenizado
                <select className={styles.input} value="" onChange={event => update('diariasEmbarqueSentido', event.target.value || undefined)}>
                    <option value="">Selecione</option><option value="ida">Ida</option><option value="volta">Volta</option>
                </select>
            </label>}
            {embarkationNotice && <p className={hintClass}>{embarkationNotice}</p>}
        </>}
        {ownVehicleConfig?.enabled && <div className="space-y-3">
            <NumberField styles={styles} step="1" label="Deslocamento em veículo próprio (km ida e volta)" value={state.diariasVeiculoProprioKm}
                hint={`Indenização de ${formatCurrency(ownVehicleConfig.ratePerKm)}/km${ownVehicleConfig.maxKmPerTrip ? `, limitada a ${ownVehicleConfig.maxKmPerTrip.toLocaleString('pt-BR')} km por viagem` : ''}.${ownVehicle.capped ? ` Aplicado o limite máximo de ${ownVehicle.kmConsiderado.toLocaleString('pt-BR')} km (${formatCurrency(ownVehicle.valor)}).` : ''}`}
                onChange={value => update('diariasVeiculoProprioKm', nonNegative(value))} />
            {ownVehicleConfig.requireAirCostComparison && (state.diariasVeiculoProprioKm ?? 0) > 0 && <div className="space-y-2">
                <label className={styles.label}>Há voo regular na sede?
                    <select className={styles.input} value={String(state.diariasComparacaoAerea?.vooRegular ?? '')}
                        onChange={event => update('diariasComparacaoAerea', event.target.value === '' ? undefined : { vooRegular: event.target.value === 'true' })}>
                        <option value="">Selecione</option><option value="false">Não</option><option value="true">Sim</option>
                    </select>
                </label>
                {state.diariasComparacaoAerea?.vooRegular && <>
                    <p className={hintClass}>Compare o custo total de cada opção para a mesma viagem. Inclua a indenização no custo em veículo próprio.</p>
                    {([{ field: 'custoVeiculo', label: 'Custo total em veículo próprio' }, { field: 'custoAereo', label: 'Custo total por transporte aéreo' }] as const).map(({ field, label }) =>
                        <NumberField key={field} styles={styles} step="0.01" label={label} value={state.diariasComparacaoAerea?.[field]}
                            onChange={value => update('diariasComparacaoAerea', { ...state.diariasComparacaoAerea, [field]: value === '' ? undefined : nonNegative(value) })} />)}
                </>}
            </div>}
        </div>}
    </DailiesSection>;
};
