import React from 'react';
import { CalculatorState, CourtConfig } from '../../types';
import { formatCurrency } from '../../utils/calculations';
import { formatUsd } from '../../utils/dailiesAbroad';
import { formatTravelDate, formatTravelDates, getDailiesPresentation } from './dailiesPresentation';

export const DailiesHelp: React.FC<{ config: CourtConfig }> = ({ config }) => {
    const info = config.dailies?.normativeInfo;
    const norms = [...new Set([info?.localRuleLabel, info?.branchRuleLabel, info?.generalRuleLabel].filter(Boolean))];
    return <>
        {norms.map(norm => <span key={norm} className="mt-2 block">{norm}</span>)}
        {!norms.length && <span className="mt-2 block">Regulamentação do órgão selecionado.</span>}
        <span className="mt-2 block">Os valores seguem a tabela vigente de diárias e não acompanham o mês/ano selecionado na folha.</span>
        <span className="mt-2 block">Informe as datas da viagem sempre que puder: fins de semana e os feriados que você marcar saem do desconto dos auxílios, e a diária desses dias continua sendo paga. Sem as datas, informe a quantidade de diárias e os dias úteis.</span>
        <span className="mt-2 block">O desconto de auxílio-transporte é proporcional ao valor do benefício após a cota-parte.</span>
        {config.dailies?.embarkationDescription && <span className="mt-2 block">{config.dailies.embarkationDescription}</span>}
        {config.dailies?.abroad && <span className="mt-2 block">Viagem internacional: {config.dailies.abroad.source}. O valor em reais usa a cotação que você informar.</span>}
        {info?.notes?.map((note, index) => <span key={index} className="mt-2 block">{note}</span>)}
    </>;
};

export const DailiesCalculationNotes: React.FC<{ state: CalculatorState; config: CourtConfig }> = ({ state, config }) => {
    const { normProfile, rules, period, dailyRate, assisted, ownVehicle, ownVehicleConfig, abroad, rateMoney, perDiemLimit } = getDailiesPresentation(state, config);
    const trip = abroad ? state.diariasExteriorMemory : undefined;
    return <div className="space-y-2 pt-3 text-body-xs text-neutral-600 dark:text-neutral-300" aria-label="Memória da viagem">
        {trip && <>
            <p>Exterior: {trip.dias.toLocaleString('pt-BR')} {trip.dias === 1 ? 'dia' : 'dias'} × {formatUsd(trip.valorUnitarioUsd)} = {formatUsd(trip.diariasUsd)}, sem meia diária no retorno.</p>
            <p>{trip.cotacao ? `Cotação informada: R$ ${trip.cotacao.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} por dólar.` : 'Sem cotação: a parte em dólar não foi somada em reais.'}</p>
            <p>O limite da LDO vale para viagem no território nacional e não reduz os dias no exterior.</p>
            <p>Fonte: {config.dailies?.abroad?.source}.</p>
        </>}
        <p>{trip ? 'Diária nacional unitária' : 'Diária unitária'}: {formatCurrency(dailyRate)}.</p>
        {assisted && <p>Autoridade assistida: {assisted.authorityLabel}. Referência: {rateMoney(assisted.authorityRate)}; percentual aplicado: {((assisted.percentage || 0) * 100).toLocaleString('pt-BR')}%.</p>}
        {ownVehicleConfig?.enabled && (state.diariasVeiculoProprioKm ?? 0) > 0 && (
            <p>Veículo próprio: {(state.diariasVeiculoProprioKm ?? 0).toLocaleString('pt-BR')} km informados; {ownVehicle.kmConsiderado.toLocaleString('pt-BR')} km considerados{ownVehicleConfig.maxKmPerTrip ? ` (limite de ${ownVehicleConfig.maxKmPerTrip.toLocaleString('pt-BR')} km por viagem)` : ''} × {formatCurrency(ownVehicle.ratePerKm)}/km = {formatCurrency(ownVehicle.valor)}.</p>
        )}
        {period && <>
            <p>Período: {formatTravelDate(state.diariasDataInicio)} a {formatTravelDate(state.diariasDataFim)}. Dias de calendário: {period.totalDays.toLocaleString('pt-BR')}; diárias pagas: {period.payableDays.toLocaleString('pt-BR')}.</p>
            <p>Retorno: {formatTravelDate(period.returnDate)} ({period.returnDateIsBusinessDay ? 'dia útil' : period.returnDateIsWeekend ? 'fim de semana' : 'feriado'}). {period.halfDailyApplied ? 'Meia diária aplicada.' : 'Sem meia diária.'} {period.halfDiscountApplied ? 'Meio desconto de auxílios aplicado quando selecionado.' : 'Sem meio desconto de auxílios.'}</p>
            <p>Dias considerados para desconto: {period.discountDays.toLocaleString('pt-BR')}; dias excluídos: {period.excludedDays.toLocaleString('pt-BR')}.</p>
            <p>Fins de semana excluídos dos descontos: {formatTravelDates(period.weekendExcludedDates)}.</p>
            <p>Feriados excluídos dos descontos: {formatTravelDates(period.holidayExcludedDates)}.</p>
        </>}
        {Boolean(config.dailies?.ldoCap?.enabled && perDiemLimit) && <p>Limite da LDO por diária nacional{config.dailies?.ldoCap?.afterDiscountsTotal ? `, conferido no total da viagem, depois dos descontos${config.dailies.ldoCap.assistedByDay && assisted ? ', e também em cada dia' : ''}` : ''}: {formatCurrency(perDiemLimit)}.{config.dailies?.ldoCap?.earlierLimits?.length ? ' É o limite do mês da folha.' : ''}</p>}
        <p>Divisores: auxílio-alimentação {rules.foodDivisor} dias; auxílio-transporte {rules.transportDivisor} dias.</p>
        <p>{config.dailies?.derivedFromMinister?.referenceLabel ?? (normProfile === 'mpu' ? 'Diária de referência do PGR (equivalente a Ministro do STF)' : 'Diária de referência do Ministro do STF')}: {config.dailies?.derivedFromMinister?.ministerPerDiem ? formatCurrency(config.dailies.derivedFromMinister.ministerPerDiem) : 'não configurada'}.</p>
        <p>Os valores seguem a tabela vigente de diárias, independentemente da competência da folha.</p>
    </div>;
};
