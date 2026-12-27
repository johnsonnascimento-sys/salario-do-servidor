import type { StateCivilMonthlyBase, StateCivilParcel, StateCivilPayrollRules, StateCivilPendency } from '../../../../types/stateCivilPayroll';

/** Bases da folha do mês. As de AQ, tempo de serviço, 13º, férias e teto só geram aviso quando são usadas. */
const MONTHLY_BASES: StateCivilMonthlyBase[] = ['spprev', 'iamspe', 'irrf'];

/** Pendência que não vem da incidência de uma parcela, como o arredondamento. */
export interface StateCivilPendencySource {
    id: string;
    subject: string;
    affectsNet: boolean;
}

/**
 * Avisos das regras adotadas sem confirmação, na ordem da configuração e um por código.
 * `netBases` são as bases que geram desconto nesta folha: só elas tornam o líquido não definitivo.
 */
export function collectStateCivilPendencies(
    rules: StateCivilPayrollRules,
    parcels: StateCivilParcel[],
    netBases: StateCivilMonthlyBase[],
    others: StateCivilPendencySource[] = [],
): StateCivilPendency[] {
    const sources: StateCivilPendencySource[] = [
        ...parcels.filter(parcel => parcel.amount > 0).flatMap(parcel => {
            const pending = rules.rubrics.find(item => item.id === parcel.id)?.pending ?? {};
            return MONTHLY_BASES.flatMap(base => {
                const id = pending[base];
                return id ? [{ id, subject: parcel.label, affectsNet: netBases.includes(base) }] : [];
            });
        }),
        ...others,
    ];
    const unknown = sources.find(source => !rules.pendencies.some(item => item.id === source.id));
    if (unknown) throw new Error(`Pendência ${unknown.id} (${unknown.subject}): aviso não cadastrado na configuração.`);
    return rules.pendencies.flatMap(({ id, message }) => {
        const matches = sources.filter(source => source.id === id);
        return matches.length === 0 ? [] : [{
            id, message,
            subjects: [...new Set(matches.map(source => source.subject))],
            affectsNet: matches.some(source => source.affectsNet),
        }];
    });
}
