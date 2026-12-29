export interface PotentialDayCapInput {
    /** Diárias pagas, com a fração do dia de retorno (2,5 = dois dias inteiros e meia diária). */
    dailiesQty: number;
    dailiesRate: number;
    embarkationAdditional: number;
    embarkationDay?: 'ida' | 'volta' | 'ida_e_volta' | 'indefinido';
    perDiemLimit: number;
    /** Redução por hospedagem fornecida. O dia que já tem meia diária não é reduzido de novo. */
    lodgingGloss: number;
    /** Desconto dos auxílios em cada dia da viagem. */
    dayDeductions: number[];
}

const round2 = (value: number) => Math.round(value * 100) / 100;

export const splitTravelDays = (dailiesQty: number): number[] => {
    const full = Math.floor(dailiesQty);
    const partial = round2(dailiesQty - full);
    return [...Array.from({ length: full }, () => 1), ...(partial > 0 ? [partial] : [])];
};

/** No lançamento por quantidade, os dias de desconto ocupam os primeiros dias da viagem. */
export const spreadDiscountDays = (days: number, length: number): number[] =>
    Array.from({ length }, (_, index) => Math.max(0, Math.min(1, days - index)));

/**
 * Limite da LDO conferido dia a dia: diária do dia, mais a parte do adicional, menos o desconto dos auxílios.
 * O dia de meia diária usa metade do limite.
 */
export const applyPotentialDayCap = ({
    dailiesQty, dailiesRate, embarkationAdditional, embarkationDay, perDiemLimit, lodgingGloss, dayDeductions,
}: PotentialDayCapInput): { cut: number; gloss: number } => {
    const fractions = splitTravelDays(dailiesQty);
    const last = fractions.length - 1;
    if (last < 0) return { cut: 0, gloss: 0 };
    const payable = fractions.map(fraction => Math.min(fraction, Math.max(0, 1 - lodgingGloss)));
    const gloss = round2(fractions.reduce((sum, fraction, index) => sum + (fraction - payable[index]) * dailiesRate, 0));
    const cutWith = (departure: number, arrival: number) => perDiemLimit <= 0 ? 0 : round2(payable.reduce((sum, fraction, index) => {
        const additional = (index === 0 ? departure : 0) + (index === last ? arrival : 0);
        const potential = fraction * dailiesRate + additional - (dayDeductions[index] ?? 0);
        return sum + Math.max(0, round2(potential - perDiemLimit * fraction));
    }, 0));

    if (embarkationDay === 'ida') return { cut: cutWith(embarkationAdditional, 0), gloss };
    if (embarkationDay === 'volta') return { cut: cutWith(0, embarkationAdditional), gloss };
    if (embarkationDay === 'ida_e_volta') {
        const departure = round2(embarkationAdditional / 2);
        return { cut: cutWith(departure, embarkationAdditional - departure), gloss };
    }
    const cut = cutWith(embarkationAdditional, 0);
    if (cut !== cutWith(0, embarkationAdditional)) {
        throw new Error('Diárias: informe se o adicional é da ida ou da volta para aplicar o limite diário.');
    }
    return { cut, gloss };
};

/**
 * Limite da LDO conferido no total da viagem: diárias mais adicional, menos os descontos, até o limite vezes o
 * número de diárias. A hospedagem fornecida reduz o dia à metade, sem reduzir de novo a meia diária.
 * Com `dayDeductions`, cada dia sem o adicional para antes no próprio limite.
 */
export const applyTripTotalCap = ({
    dailiesQty, dailiesRate, embarkationAdditional, perDiemLimit, lodgingGloss, deductions, dayDeductions,
}: Omit<PotentialDayCapInput, 'embarkationDay' | 'dayDeductions'> & { deductions: number; dayDeductions?: number[] }): { cut: number; gloss: number } => {
    const days = splitTravelDays(dailiesQty).map(fraction => Math.min(fraction, Math.max(0, 1 - lodgingGloss)));
    const payable = days.reduce((sum, fraction) => sum + fraction, 0);
    const dayCut = dayDeductions && perDiemLimit > 0 ? days.reduce((sum, fraction, index) =>
        sum + Math.max(0, fraction * dailiesRate - (dayDeductions[index] ?? 0) - perDiemLimit * fraction), 0) : 0;
    const gloss = round2((dailiesQty - payable) * dailiesRate);
    const net = payable * dailiesRate + embarkationAdditional - deductions - dayCut;
    return { cut: perDiemLimit > 0 ? round2(dayCut + Math.max(0, round2(net - perDiemLimit * payable))) : 0, gloss };
};

/**
 * Limite da LDO sobre uma diária cheia mais o adicional, antes dos descontos. A diária para no limite e o
 * adicional completa o que faltar, sem depender do dia, do sentido ou da duração da viagem.
 */
export const applyAdditionalUpToLimit = ({
    dailiesQty, dailiesRate, embarkationAdditional, perDiemLimit, lodgingGloss,
}: Omit<PotentialDayCapInput, 'embarkationDay' | 'dayDeductions'>): { cut: number; gloss: number } => {
    const rate = perDiemLimit > 0 ? Math.min(dailiesRate, perDiemLimit) : dailiesRate;
    const additional = perDiemLimit > 0 ? Math.min(embarkationAdditional, round2(perDiemLimit - rate)) : embarkationAdditional;
    const gross = round2(dailiesQty * dailiesRate + embarkationAdditional);
    const allowed = round2(dailiesQty * rate + additional);
    const gloss = splitTravelDays(dailiesQty).reduce((sum, fraction) => sum + Math.max(0, fraction - (1 - lodgingGloss)) * rate, 0);
    return { cut: round2(Math.max(0, gross - allowed)), gloss: round2(gloss) };
};
