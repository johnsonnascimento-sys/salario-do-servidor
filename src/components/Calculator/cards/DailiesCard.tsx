import React, { useState } from 'react';
import { CalculatorState, CourtConfig } from '../../../types';
import { buildDailiesAccount } from '../dailiesAccount';
import { DailiesCalculationNotes } from '../DailiesCalculationNotes';
import { PresetGrossSummary } from '../PresetGrossSummary';
import { getDailiesPresentation } from '../dailiesPresentation';
import { useDailiesPreview } from '../hooks/useDailiesPreview';
import { CheckField, DailiesDisclosure, DailiesSection, formatPercent, hintClass, NumberField } from './DailiesControls';
import { DailiesSpecialSection, getTripReductions } from './DailiesSpecialSection';
import { DailiesTransportSection } from './DailiesTransportSection';
import { DailiesTripSection } from './DailiesTripSection';

interface DailiesCardProps {
    state: CalculatorState;
    inputState?: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    styles: any;
    courtConfig?: CourtConfig | null;
    competenciaReferencia: string;
    calculationReady?: boolean;
    calculationPending?: boolean;
}

const benefits = [
    { key: 'hospedagem', field: 'diariasExtHospedagem', label: 'Hospedagem' },
    { key: 'alimentacao', field: 'diariasExtAlimentacao', label: 'Alimentação' },
    { key: 'transporte', field: 'diariasExtTransporte', label: 'Transporte' },
] as const;

/** Uma tela só, na ordem da viagem. Cada escolha aparece em um único lugar e vale na hora. */
export const DailiesCard: React.FC<DailiesCardProps> = ({ state: result, inputState, update, styles, courtConfig, calculationReady = false, calculationPending = false }) => {
    const state = inputState ?? result;
    const [splitDays, setSplitDays] = useState(false);
    const [askAbroadDiscount, setAskAbroadDiscount] = useState(false);
    const info = getDailiesPresentation(state, courtConfig);
    const { abroad, period } = info;
    const dailies = courtConfig?.dailies;
    const trip = abroad ? state.diariasExterior : undefined;
    const mandatory = dailies?.discountRules?.mandatoryBenefitDiscounts === true;
    const foodEnabled = mandatory || state.diariasDescontarAlimentacao;
    const transportEnabled = mandatory || state.diariasDescontarTransporte;
    const discountNotice = abroad ? dailies?.abroad?.discountNotice : undefined;
    const abroadDiscount = dailies?.abroad?.benefitDiscounts !== false
        && (!discountNotice || askAbroadDiscount || Boolean(trip?.diasDescAlimentacao || trip?.diasDescTransporte));
    // Sem dia de diária nacional, não há o que descontar quando o órgão poupa os dias no exterior.
    const hasDiscounts = !abroad || dailies?.abroad?.benefitDiscounts !== false || state.diariasQtd > 0;
    const daysDiffer = (state.diariasDiasDescontoAlimentacao || 0) !== (state.diariasDiasDescontoTransporte || 0)
        || (trip?.diasDescAlimentacao ?? 0) !== (trip?.diasDescTransporte ?? 0);
    const datesMode = !abroad && state.diariasModoDesconto === 'periodo';
    const filled = datesMode ? Boolean(period) : state.diariasQtd > 0 || Boolean(trip?.dias) || (state.diariasVeiculoProprioKm ?? 0) > 0;
    const ready = calculationReady && filled;
    const failure = useDailiesPreview(state, courtConfig, filled && !calculationReady && !calculationPending);
    const account = ready ? buildDailiesAccount(result, info) : null;

    const nationalGloss = !abroad || state.diariasQtd > 0 ? dailies?.externalGloss : undefined;
    const abroadGloss = abroad ? dailies?.abroad?.externalGloss : undefined;
    const provided = benefits.map(item => {
        const home = nationalGloss?.[item.key] ?? 0;
        const away = abroadGloss?.[item.key] ?? 0;
        const text = abroadGloss && nationalGloss && home !== away
            ? [away && `reduz ${formatPercent(away)} no exterior`, home && `${away ? '' : 'reduz '}${formatPercent(home)} no Brasil`].filter(Boolean).join(' e ')
            : `reduz ${formatPercent(away || home)}`;
        return { ...item, active: home > 0 || away > 0, text };
    }).filter(item => item.active);
    const glossLimit = abroad ? dailies?.abroad?.externalGlossLimit : undefined;
    const showSpecial = !info.isMagistrate || getTripReductions(state, info, courtConfig).length > 0;
    const discounted = [foodEnabled && 'alimentação', transportEnabled && 'transporte'].filter(Boolean).join(' e ');
    let step = 0;
    const title = (text: string) => `${++step}. ${text}`;

    return <div className="space-y-5 text-neutral-700 dark:text-neutral-200">
        <DailiesTripSection title={title('Viagem')} state={state} info={info} config={courtConfig} update={update} styles={styles}
            foodEnabled={foodEnabled} transportEnabled={transportEnabled} splitDays={splitDays} abroadDiscount={abroadDiscount} />
        {state.commissionProfile?.kind === 'external' && /^fc/i.test(state.funcao) && <NumberField styles={styles} step="0.01" label="Valor diário documentado para a função"
            hint="Informe quando o valor da diária não estiver previsto na configuração do órgão." value={state.commissionProfile.documentedDailyRate}
            onChange={value => update('commissionProfile', { ...state.commissionProfile, documentedDailyRate: value === '' ? undefined : Number(value) })} />}
        <DailiesTransportSection title={title(info.label)} state={state} info={info} directionMatters={Boolean(dailies?.ldoCap?.allocateEmbarkationByDay)}
            embarkationNotice={abroad ? dailies?.abroad?.embarkationNotice : undefined} update={update} styles={styles} />
        {provided.length > 0 && <DailiesSection title={title('O que foi fornecido a você')}>
            <div>{provided.map(item => <CheckField key={item.key} styles={styles} label={`${item.label} (${item.text})`} checked={Boolean(state[item.field])} onChange={checked => update(item.field, checked)} />)}</div>
            {glossLimit !== undefined && provided.length > 1 && <p className={hintClass}>No exterior, a redução nunca passa de {formatPercent(glossLimit)}.</p>}
        </DailiesSection>}
        {showSpecial && <DailiesSpecialSection title={title('Situações especiais')} state={state} info={info} config={courtConfig} update={update} styles={styles} />}

        {hasDiscounts && <DailiesDisclosure title={title('Desconto dos auxílios')} summary={discounted || 'nenhum'}>
            {mandatory ? <p className={hintClass}>A norma manda descontar os auxílios nos dias úteis com diária.</p> : <>
                <CheckField styles={styles} label="Descontar auxílio-alimentação" checked={state.diariasDescontarAlimentacao} onChange={checked => update('diariasDescontarAlimentacao', checked)} />
                <CheckField styles={styles} label="Descontar auxílio-transporte" checked={state.diariasDescontarTransporte} onChange={checked => update('diariasDescontarTransporte', checked)} />
            </>}
            {!datesMode && foodEnabled && transportEnabled && <CheckField styles={styles} label="Informar dias diferentes para cada auxílio" checked={splitDays || daysDiffer} onChange={checked => {
                setSplitDays(checked);
                if (checked || !daysDiffer) return;
                update('diariasDiasDescontoTransporte', state.diariasDiasDescontoAlimentacao);
                if (trip) update('diariasExterior', { ...trip, diasDescTransporte: trip.diasDescAlimentacao });
            }} />}
            {discountNotice && discounted && <>
                <CheckField styles={styles} label="Descontar também nos dias no exterior" checked={abroadDiscount} onChange={checked => {
                    setAskAbroadDiscount(checked);
                    if (!checked && trip) update('diariasExterior', { ...trip, diasDescAlimentacao: undefined, diasDescTransporte: undefined });
                }} />
                <p className={hintClass}>{discountNotice}</p>
            </>}
        </DailiesDisclosure>}
        <div className="space-y-2">
            {!account && <p role="status" className={failure.error ? 'text-body-xs text-error-600 dark:text-error-400' : hintClass}>
                {!filled ? 'Preencha a viagem para calcular.' : failure.error ?? 'Atualizando cálculo…'}
            </p>}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-body-xs text-neutral-600 dark:text-neutral-400">Total das diárias</span>
                <output aria-label="Total das diárias" className="font-mono text-body font-semibold text-neutral-900 dark:text-neutral-100">{account?.total ?? '—'}</output>
            </div>
        </div>
        {account && <PresetGrossSummary compact lines={account.rows.map(row => ({ label: row.label, value: 0, displayValue: row.value, isDiscount: Boolean(row.discount) }))}>
            {abroad && dailies?.abroad?.notices?.map(notice => <p key={notice} className={`pt-2 ${hintClass}`}>{notice}</p>)}
            {courtConfig && <DailiesCalculationNotes state={result} config={courtConfig} />}
        </PresetGrossSummary>}
    </div>;
};
