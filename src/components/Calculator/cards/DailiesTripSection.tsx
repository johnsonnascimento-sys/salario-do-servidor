import React, { useState } from 'react';
import type { CalculatorState, CourtConfig, DailiesAbroadInput } from '../../../types';
import { formatTravelDate, getDailiesPresentation } from '../dailiesPresentation';
import { BusinessDaysField, CheckField, DailiesSection, hintClass, linkClass, nonNegative, NumberField, SegmentedChoice } from './DailiesControls';

type Update = (field: keyof CalculatorState, value: any) => void;
interface Props {
    title: string;
    state: CalculatorState;
    info: ReturnType<typeof getDailiesPresentation>;
    config?: CourtConfig | null;
    update: Update;
    styles: any;
    foodEnabled: boolean;
    transportEnabled: boolean;
    splitDays: boolean;
    abroadDiscount: boolean;
}

const optional = (value: string) => { const number = Number(value); return Number.isFinite(number) && number > 0 ? number : undefined; };
const missingDays = 'Sem os dias úteis, nenhum auxílio é descontado. Se foi tudo em fim de semana ou feriado, deixe 0.';
const warningClass = 'text-body-xs font-semibold text-warning-700 dark:text-warning-300';

export const DailiesTripSection: React.FC<Props> = ({ title, state, info, config, update, styles, foodEnabled, transportEnabled, splitDays, abroadDiscount }) => {
    const id = React.useId();
    const { abroad, period } = info;
    const [byQuantity, setByQuantity] = useState(false);
    const [overnight, setOvernight] = useState(false);
    const [holidaysOpen, setHolidaysOpen] = useState(false);
    // Lançamento novo começa pelas datas; quantidade já informada continua por quantidade.
    const showDates = state.diariasModoDesconto === 'periodo' || (!byQuantity && !state.diariasQtd);
    const holidays = state.diariasFeriados || [];
    const anyDiscount = foodEnabled || transportEnabled;
    const food = state.diariasDiasDescontoAlimentacao || 0;
    const transport = state.diariasDiasDescontoTransporte || 0;
    const setNationalDays = (nextFood: number, nextTransport: number) => {
        if (nextFood !== food) update('diariasDiasDescontoAlimentacao', nextFood);
        if (nextTransport !== transport) update('diariasDiasDescontoTransporte', nextTransport);
    };
    const changeMode = (mode: 'periodo' | 'manual') => {
        update('diariasModoDesconto', mode);
        if (mode === 'periodo') setNationalDays(0, 0);
        else { update('diariasDataInicio', ''); update('diariasDataFim', ''); update('diariasFeriados', []); }
    };
    const changeDestination = (international: boolean) => {
        update('diariasExterior', international ? { ativo: true } : undefined);
        update('diariasQtd', 0);
        changeMode('manual');
        setNationalDays(0, 0);
        setByQuantity(false);
        setOvernight(false);
    };
    const changeDate = (start: boolean, value: string) => {
        if (state.diariasModoDesconto !== 'periodo') changeMode('periodo');
        const nextStart = start ? value : state.diariasDataInicio;
        const nextEnd = start ? state.diariasDataFim : value;
        const end = nextEnd && nextStart && nextEnd < nextStart ? nextStart : nextEnd;
        update(start ? 'diariasDataInicio' : 'diariasDataFim', start ? nextStart : end);
        if (start && end !== state.diariasDataFim) update('diariasDataFim', end);
        const kept = holidays.filter(date => (!nextStart || date >= nextStart) && (!end || date <= end));
        if (kept.length !== holidays.length) update('diariasFeriados', kept);
    };
    const toggleHoliday = (date: string) => update('diariasFeriados', holidays.includes(date) ? holidays.filter(item => item !== date) : [...holidays, date].sort());
    const quantityWarning = anyDiscount && state.diariasQtd > 0 && !food && !transport;
    const nationalDays = (label: string, hint: string) => <>
        <BusinessDaysField label={label} food={food} transport={transport} foodEnabled={foodEnabled} transportEnabled={transportEnabled}
            split={splitDays} onChange={setNationalDays} styles={styles} max={state.diariasQtd || undefined} hint={hint} />
    </>;

    const trip = state.diariasExterior ?? { ativo: true };
    const changeTrip = (patch: Partial<DailiesAbroadInput>) => update('diariasExterior', { ...trip, ativo: true, ...patch });
    const abroadFood = trip.diasDescAlimentacao ?? 0;
    const abroadTransport = trip.diasDescTransporte ?? 0;
    const inBrazil = overnight || state.diariasQtd > 0;

    return <DailiesSection title={title}>
        {config?.dailies?.abroad && <SegmentedChoice legend="Tipo de viagem" value={abroad ? 'internacional' : 'nacional'}
            options={[{ value: 'nacional', label: 'Nacional' }, { value: 'internacional', label: 'Internacional' }]}
            onChange={value => changeDestination(value === 'internacional')} />}
        {abroad ? <>
            <div role="group" aria-label="No exterior" className="space-y-3">
                <div className="grid gap-4 sm:grid-cols-2">
                    <NumberField styles={styles} step="1" label="Dias no exterior" value={trip.dias} hint="Conte todos os dias, sem meia diária na volta." onChange={value => changeTrip({ dias: optional(value) })} />
                    <NumberField styles={styles} step="0.0001" label="Cotação do dólar (R$)" value={trip.cotacao} hint="A do dia da ordem bancária." onChange={value => changeTrip({ cotacao: optional(value) })} />
                </div>
                {(trip.dias ?? 0) > 0 && !trip.cotacao && <p role="status" className={warningClass}>Informe a cotação para somar esta viagem em reais.</p>}
                {(trip.dias ?? 0) > 0 && abroadDiscount && <>
                    <BusinessDaysField label="Dias úteis no exterior" food={abroadFood} transport={abroadTransport} foodEnabled={foodEnabled} transportEnabled={transportEnabled}
                        split={splitDays} step="1" max={trip.dias} styles={styles} hint="Para descontar os auxílios já pagos no mês."
                        onChange={(nextFood, nextTransport) => changeTrip({ diasDescAlimentacao: nextFood || undefined, diasDescTransporte: nextTransport || undefined })} />
                    {anyDiscount && !abroadFood && !abroadTransport && <p className={warningClass}>{missingDays}</p>}
                </>}
            </div>
            <div className="space-y-3">
                <CheckField styles={styles} label="Dormi no Brasil, fora da sede, na ida ou na volta" checked={inBrazil} onChange={checked => {
                    setOvernight(checked);
                    if (!checked) { update('diariasQtd', 0); setNationalDays(0, 0); }
                }} />
                {inBrazil && <div className="grid gap-4 sm:grid-cols-2">
                    <NumberField styles={styles} label="Diárias no Brasil" value={state.diariasQtd} hint="Pagas pela tabela nacional." onChange={value => update('diariasQtd', nonNegative(value))} />
                    {nationalDays('Dias úteis no Brasil', 'Para descontar os auxílios já pagos no mês.')}
                </div>}
                {quantityWarning && <p className={warningClass}>{missingDays}</p>}
            </div>
        </> : showDates ? <>
            <div className="grid gap-4 sm:grid-cols-2">
                <div><label htmlFor={`${id}-start`} className={styles.label}>Saída</label><input id={`${id}-start`} type="date" className={styles.input} value={state.diariasDataInicio} max={state.diariasDataFim || undefined} onChange={event => changeDate(true, event.target.value)} /></div>
                <div><label htmlFor={`${id}-end`} className={styles.label}>Volta</label><input id={`${id}-end`} type="date" className={styles.input} value={state.diariasDataFim} min={state.diariasDataInicio || undefined} onChange={event => changeDate(false, event.target.value)} /></div>
            </div>
            {period && <p className={hintClass}>{period.payableDays.toLocaleString('pt-BR')} {period.payableDays <= 1 ? 'diária' : 'diárias'}{period.halfDailyApplied ? ', com meia na volta' : ''}.{anyDiscount ? ` Desconto dos auxílios em ${period.discountDays.toLocaleString('pt-BR')} ${period.discountDays <= 1 ? 'dia útil' : 'dias úteis'}${period.halfDiscountApplied ? ', com meio na volta' : ''}.` : ''}</p>}
            <div className="flex flex-wrap gap-x-5">
                {period && info.weekdays.length > 0 && <button type="button" className={linkClass} aria-expanded={holidaysOpen} onClick={() => setHolidaysOpen(!holidaysOpen)}>{holidays.length ? `Feriados marcados: ${holidays.length}` : 'Marcar feriado'}</button>}
                <button type="button" className={linkClass} onClick={() => { setByQuantity(true); changeMode('manual'); }}>Não sei as datas</button>
            </div>
            {holidaysOpen && period && <div className="space-y-2">
                <p className={hintClass}>Marque os feriados e pontos facultativos. A diária continua sendo paga e o auxílio desse dia não é descontado.</p>
                <div className="flex flex-wrap gap-2">{info.weekdays.map(day => <button key={day.isoDate} type="button" aria-pressed={holidays.includes(day.isoDate)} onClick={() => toggleHoliday(day.isoDate)}
                    className={`min-h-11 rounded-lg border border-neutral-300 px-3 text-body-xs font-semibold focus-visible:outline focus-visible:outline-2 dark:border-neutral-600 ${holidays.includes(day.isoDate) ? 'bg-brand-ink text-white dark:bg-neutral-200 dark:text-neutral-900' : ''}`}>{day.weekdayLabel}, {formatTravelDate(day.isoDate)}{day.isoDate === period.returnDate ? ' (volta)' : ''}</button>)}</div>
            </div>}
        </> : <>
            <div className="grid gap-4 sm:grid-cols-2">
                <NumberField styles={styles} label="Quantidade de diárias" value={state.diariasQtd} hint="Use 0,5 para meia diária." onChange={value => { setByQuantity(true); update('diariasQtd', nonNegative(value)); }} />
                {nationalDays('Dias úteis da viagem', `Para descontar os auxílios já pagos no mês.${info.rules.halfDiscountOnBusinessReturnDay ? ' O dia da volta conta meio.' : ''}`)}
            </div>
            {quantityWarning && <p role="status" className={warningClass}>{missingDays}</p>}
            <button type="button" className={linkClass} onClick={() => { setByQuantity(false); update('diariasQtd', 0); changeMode('periodo'); }}>Usar as datas da viagem</button>
        </>}
        {config?.dailies?.normativeInfo?.cardNotice && <p className={hintClass}>{config.dailies.normativeInfo.cardNotice}</p>}
    </DailiesSection>;
};
