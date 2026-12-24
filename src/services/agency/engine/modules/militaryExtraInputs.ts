import type {
    MilitaryEventKind,
    MilitaryInputs,
    MilitaryPayMode,
    MilitaryThirteenthInput,
    MilitaryVacationInput,
} from '../../../../types/militaryPayroll';

export const FULL_VACATION_DAYS = 30;

type ExtraInputs = { payMode?: MilitaryPayMode; thirteenth?: MilitaryThirteenthInput; vacation?: MilitaryVacationInput };

/** 13º e férias da folha, inclusive de holerites antigos que guardavam só `payMode`. */
export function resolveMilitaryExtraInputs({ payMode, thirteenth, vacation }: ExtraInputs): Pick<ExtraInputs, 'thirteenth' | 'vacation'> {
    const legacyThirteenth: MilitaryThirteenthInput | undefined = payMode === 'natalina_1'
        ? { part: 'adiantamento' }
        : payMode === 'natalina_2' ? { part: 'acerto' } : undefined;
    return {
        thirteenth: thirteenth ?? legacyThirteenth,
        vacation: vacation ?? (payMode === 'ferias' ? { days: FULL_VACATION_DAYS } : undefined),
    };
}

/** Tipos de evento acessórios que as escolhas da folha ativam. */
export function activeMilitaryEventKinds(inputs: ExtraInputs): MilitaryEventKind[] {
    const { thirteenth, vacation } = resolveMilitaryExtraInputs(inputs);
    return [
        ...(thirteenth ? [thirteenth.part === 'adiantamento' ? 'decimo_adiantamento' as const : 'decimo_acerto' as const] : []),
        ...(vacation ? ['ferias_terco' as const] : []),
    ];
}

const withoutKinds = (inputs: MilitaryInputs, kinds: MilitaryEventKind[]): Partial<MilitaryInputs> =>
    inputs.events ? { events: inputs.events.filter(event => !kinds.includes(event.kind)) } : {};

/** Troca ou retira o 13º sem mexer nas férias nem nos demais eventos. */
export function changeMilitaryThirteenth(inputs: MilitaryInputs, thirteenth: MilitaryThirteenthInput | undefined): Partial<MilitaryInputs> {
    const kept = thirteenth ? activeMilitaryEventKinds({ thirteenth })[0] : undefined;
    const dropped = (['decimo_adiantamento', 'decimo_acerto'] as MilitaryEventKind[]).filter(kind => kind !== kept);
    return {
        thirteenth,
        payMode: inputs.payMode.startsWith('natalina') ? 'mensal' : inputs.payMode,
        ...withoutKinds(inputs, dropped),
    };
}

/** Troca ou retira as férias sem mexer no 13º nem nos demais eventos. */
export function changeMilitaryVacation(inputs: MilitaryInputs, vacation: MilitaryVacationInput | undefined): Partial<MilitaryInputs> {
    return {
        vacation,
        payMode: inputs.payMode === 'ferias' ? 'mensal' : inputs.payMode,
        ...(vacation ? {} : withoutKinds(inputs, ['ferias_terco'])),
    };
}

/** Desfaz a remoção do 13º ou das férias sobre as escolhas atuais, sem apagar o que foi editado depois. */
export function restoreMilitaryExtra(
    current: MilitaryInputs,
    before: MilitaryInputs,
    extra: 'thirteenth' | 'vacation',
): Partial<MilitaryInputs> {
    const kinds = activeMilitaryEventKinds({ [extra]: resolveMilitaryExtraInputs(before)[extra] });
    const removedEvents = (before.events ?? []).filter(event =>
        kinds.includes(event.kind) && !current.events?.some(item => item.id === event.id));
    return {
        [extra]: resolveMilitaryExtraInputs(before)[extra],
        ...(removedEvents.length ? { events: [...(current.events ?? []), ...removedEvents] } : {}),
    };
}
