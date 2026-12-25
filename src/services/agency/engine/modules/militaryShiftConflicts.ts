import type { MilitaryShiftConflictMemory, MilitaryShiftRecord } from '../../../../types/militaryPayroll';

export interface ShiftConflictCheckInput {
    shiftRecords?: MilitaryShiftRecord[];
    dutyShifts: number;
    mealTotalShifts: number;
    foodAllowanceDays: number;
    travelDailiesCount?: number;
    /** Meses (AAAA-MM) cujos turnos discriminam os totais desta folha. */
    competences?: string[];
    /** Mês do serviço da diária de alimentação. */
    mealCompetence?: string;
    /** Mês do serviço da DEJEM, só quando a pessoa o informou. */
    dutyCompetence?: string;
}

/**
 * Cruza identificador, data e turno para impedir sobreposição entre DEJEM,
 * auxílio-alimentação, diária de alimentação e diária de viagem.
 *
 * - Turno de DEJEM não gera auxílio-alimentação nem diária de alimentação.
 * - Serviços distintos no mesmo mês são permitidos.
 * - Quando há apenas totais agregados sem discriminação por data/turno,
 *   sinaliza `requires_discrimination` antes de afirmar ausência de sobreposição.
 */
export function validateMilitaryShiftConflicts(input: ShiftConflictCheckInput): MilitaryShiftConflictMemory {
    const records = input.shiftRecords ?? [];
    const messages: string[] = [];

    if (records.length > 0) {
        const seenIds = new Set<string>();
        const bySlot = new Map<string, MilitaryShiftRecord[]>();

        for (const record of records) {
            const id = String(record.id ?? '').trim();
            if (!id) throw new Error('Registro de turno sem identificador.');
            if (seenIds.has(id)) {
                throw new Error(`Conflito de turno: identificador duplicado (${id}).`);
            }
            seenIds.add(id);

            const date = String(record.date ?? '').trim();
            const shift = String(record.shift ?? '').trim().toLowerCase();
            if (!date || !shift) {
                throw new Error(`Registro de turno (${id}) deve informar data e turno.`);
            }

            if (record.kind === 'diaria_alimentacao' && record.mealProvided) {
                throw new Error(
                    `Vedação na diária de alimentação (${date}, turno ${shift}): alimentação fornecida no mesmo serviço (Decreto nº 64.744/2020).`,
                );
            }

            const slotKey = `${date}::${shift}`;
            const list = bySlot.get(slotKey) ?? [];
            list.push(record);
            bySlot.set(slotKey, list);
        }

        for (const [slotKey, items] of bySlot.entries()) {
            const [date, shift] = slotKey.split('::');
            const hasDejem = items.some(item => item.kind === 'dejem');
            const hasMealDaily = items.some(item => item.kind === 'diaria_alimentacao');
            const hasFoodAllowance = items.some(item => item.kind === 'auxilio_alimentacao');
            const hasTravelDaily = items.some(item => item.kind === 'diaria_viagem');

            if (hasDejem && (hasMealDaily || hasFoodAllowance)) {
                const conflicted = [
                    hasMealDaily ? 'diária de alimentação' : '',
                    hasFoodAllowance ? 'auxílio-alimentação' : '',
                ].filter(Boolean).join(' e ');
                throw new Error(
                    `Conflito de turno (${date}, turno ${shift}): turno de DEJEM não gera ${conflicted} no mesmo turno (LC nº 1.227/2013, art. 4º).`,
                );
            }

            if (hasMealDaily && hasTravelDaily) {
                throw new Error(
                    `Conflito de turno (${date}, turno ${shift}): diária de alimentação vedada com diária de diligência/viagem no mesmo serviço (Decreto nº 64.744/2020).`,
                );
            }

            if (hasTravelDaily && hasFoodAllowance) {
                throw new Error(
                    `Conflito de turno (${date}, turno ${shift}): diária de viagem vedada com auxílio-alimentação no mesmo período (Decreto nº 48.292/2003).`,
                );
            }
        }
    }

    const counted = input.competences
        ? records.filter(item => input.competences!.includes(String(item.date).slice(0, 7)))
        : records;
    const dejemRecords = counted.filter(item => item.kind === 'dejem').length;
    const mealRecords = (input.mealCompetence ? records.filter(item => String(item.date).startsWith(input.mealCompetence!)) : counted)
        .filter(item => item.kind === 'diaria_alimentacao').length;
    const foodRecords = counted.filter(item => item.kind === 'auxilio_alimentacao').length;
    const travelRecords = counted.filter(item => item.kind === 'diaria_viagem').length;
    const travelCount = input.travelDailiesCount ?? 0;

    // DEJEM e alimentação de meses diferentes não caem no mesmo turno.
    const dutyMealApart = Boolean(input.dutyCompetence && input.mealCompetence && input.dutyCompetence !== input.mealCompetence);
    const hasAggregateOverlapRisk =
        (input.dutyShifts > 0 && (input.foodAllowanceDays > 0 || (input.mealTotalShifts > 0 && !dutyMealApart)))
        || (travelCount > 0 && (input.mealTotalShifts > 0 || input.foodAllowanceDays > 0));
    const missingDejemRecords = input.dutyShifts > dejemRecords;
    const missingTravelRecords = travelCount > travelRecords;
    const missingBenefitRecords =
        (input.mealTotalShifts > 0 && input.mealTotalShifts > mealRecords)
        || (input.foodAllowanceDays > 0 && input.foodAllowanceDays > foodRecords);

    if (hasAggregateOverlapRisk && (missingDejemRecords || missingTravelRecords || missingBenefitRecords)) {
        messages.push(
            'Foram informados apenas totais agregados de jornada/viagem e alimentação. Discrimine identificador, data e turno de cada lançamento antes de afirmar ausência de sobreposição.',
        );
        return { status: 'requires_discrimination', messages };
    }

    return { status: 'ok', messages };
}
