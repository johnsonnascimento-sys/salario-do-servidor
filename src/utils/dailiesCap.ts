interface LdoCapInput {
    dailiesQty: number;
    dailiesRate: number;
    embarkationAdditional: number;
    enabled: boolean;
    perDiemLimit: number;
    embarkationDay?: 'ida' | 'volta' | 'ida_e_volta' | 'indefinido';
}

const round2 = (value: number) => Math.round(value * 100) / 100;

function capTravelDays(qty: number, rate: number, additional: number, limit: number, embarkationDay: NonNullable<LdoCapInput['embarkationDay']>) {
    if (qty <= 1) return Math.min(qty * rate + additional, limit);
    const finalFraction = qty % 1 || 1;
    const intermediateDays = Math.max(0, qty - finalFraction - 1);
    const cappedTotal = (departure: number, arrival: number) => round2(
        Math.min(rate + departure, limit) + intermediateDays * Math.min(rate, limit) + Math.min(finalFraction * rate + arrival, limit)
    );
    if (embarkationDay === 'ida_e_volta') {
        const departure = round2(additional / 2);
        return cappedTotal(departure, additional - departure);
    }
    if (embarkationDay === 'ida') return cappedTotal(additional, 0);
    if (embarkationDay === 'volta') return cappedTotal(0, additional);
    const departureTotal = cappedTotal(additional, 0);
    if (departureTotal !== cappedTotal(0, additional)) {
        throw new Error('Diárias: informe se a indenização por trecho é da ida ou da volta para aplicar o limite diário.');
    }
    return departureTotal;
}

export const applyLdoCapToDailiesGross = ({
    dailiesQty,
    dailiesRate,
    embarkationAdditional,
    enabled,
    perDiemLimit,
    embarkationDay
}: LdoCapInput) => {
    const normalizedQty = Math.max(0, Number(dailiesQty) || 0);
    const normalizedRate = Math.max(0, Number(dailiesRate) || 0);
    const normalizedEmbarkation = Math.max(0, Number(embarkationAdditional) || 0);
    const gross = round2((normalizedQty * normalizedRate) + normalizedEmbarkation);

    if (!enabled || perDiemLimit <= 0) {
        return {
            gross,
            maxAllowed: gross,
            cut: 0
        };
    }

    const normalizedLimit = Math.max(0, Number(perDiemLimit) || 0);
    const fullDays = Math.floor(normalizedQty);
    const partialQty = Math.max(0, normalizedQty - fullDays);
    const partialAmount = (partialQty * normalizedRate) + normalizedEmbarkation;
    const maxAllowed = embarkationDay
        ? round2(capTravelDays(normalizedQty, normalizedRate, normalizedEmbarkation, normalizedLimit, embarkationDay))
        : round2((fullDays * normalizedLimit) + Math.min(partialAmount, normalizedLimit));
    const cut = round2(Math.max(0, gross - maxAllowed));

    return {
        gross,
        maxAllowed,
        cut
    };
};
