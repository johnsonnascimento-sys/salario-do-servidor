import type { CalculatorState } from '../../types';
import { formatCurrency } from '../../utils/calculations';
import { formatUsd } from '../../utils/dailiesAbroad';
import type { getDailiesPresentation } from './dailiesPresentation';
import { roundCurrency } from './dynamicPayrollForm.helpers';

export interface DailiesAccountRow { id: string; label: string; value: string; discount?: boolean }

const count = (value: number) => value.toLocaleString('pt-BR');
const days = (value: number) => `${count(value)} ${value <= 1 ? 'dia' : 'dias'}`;

/** Conta do card, na ordem em que o motor chega ao total. Só lê resultados já calculados. */
export function buildDailiesAccount(result: CalculatorState, info: ReturnType<typeof getDailiesPresentation>): { rows: DailiesAccountRow[]; total: string } {
    const rows: DailiesAccountRow[] = [];
    let sum = 0;
    const credit = (id: string, label: string, value: number) => { if (value > 0) { sum += value; rows.push({ id, label, value: formatCurrency(value) }); } };
    const discount = (id: string, label: string, value: number) => { if (value > 0) { sum -= value; rows.push({ id, label, value: `− ${formatCurrency(value)}`, discount: true }); } };
    const trip = info.abroad ? result.diariasExteriorMemory : undefined;
    const vehicle = result.diariasVeiculoProprioValor || 0;

    if (trip && trip.dias > 0) {
        rows.push({ id: 'exterior', label: `${days(trip.dias)} no exterior × ${formatUsd(trip.valorUnitarioUsd)}`, value: formatUsd(trip.diariasUsd) });
        if (trip.embarqueUsd > 0) rows.push({ id: 'embarque-usd', label: info.label, value: formatUsd(trip.embarqueUsd) });
        if (trip.glosaUsd > 0) rows.push({ id: 'fornecido-usd', label: 'Redução pelo que foi fornecido', value: `− ${formatUsd(trip.glosaUsd)}`, discount: true });
        if (trip.cotacao) {
            const rate = trip.cotacao.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
            credit('cambio', `${formatUsd(trip.totalUsd)} × R$ ${rate}`, roundCurrency(trip.diariasBrl - trip.glosaBrl + (trip.embarqueUsd > 0 ? trip.embarqueBrl : 0)));
            if (trip.embarqueUsd <= 0) credit('embarque', info.label, trip.embarqueBrl);
        }
    }

    const quantity = info.period ? info.period.payableDays : result.diariasQtd || 0;
    const additional = !info.abroad && result.diariasBruto > 0 ? info.additional : 0;
    const national = roundCurrency((result.diariasBruto || 0) - vehicle - additional - (trip ? trip.diariasBrl + trip.embarqueBrl : 0));
    const unit = result.commissionProfile ? result.diariasValorUnitario : info.dailyRate;
    if (quantity > 0) credit('nacional', `${count(quantity)} ${quantity <= 1 ? 'diária' : 'diárias'}${info.abroad ? ' no Brasil' : ''}${unit ? ` × ${formatCurrency(unit)}` : ''}`, national);
    credit('embarque-nacional', info.label, roundCurrency(additional));
    credit('veiculo', `Veículo próprio (${count(info.ownVehicle.kmConsiderado)} km)`, vehicle);
    discount('fornecido', `Redução pelo que foi fornecido${trip?.glosaBrl ? ' no Brasil' : ''}`, roundCurrency((result.diariasGlosa || 0) - (trip?.glosaBrl ?? 0)));
    discount('ldo', 'Corte pelo limite da LDO', result.diariasCorteLdo || 0);
    discount('alimentacao', `Auxílio-alimentação já pago (${days(result.diariasDiasDescontoAlimentacaoCalc || 0)})`, result.diariasDescAlim || 0);
    discount('transporte', `Auxílio-transporte já pago (${days(result.diariasDiasDescontoTransporteCalc || 0)})`, result.diariasDescTransp || 0);

    const net = result.diariasValorTotal || 0;
    if (net - sum > 0.05) rows.push({ id: 'minimo', label: 'Desconto acima das diárias, não cobrado aqui', value: formatCurrency(net - sum) });
    const pendingUsd = trip && trip.dias > 0 && !trip.cotacao ? formatUsd(trip.totalUsd) : '';
    return { rows, total: pendingUsd ? `${pendingUsd}${net > 0 ? ` + ${formatCurrency(net)}` : ''}` : formatCurrency(net) };
}
