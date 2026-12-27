import type { CourtConfig } from '../../../../types';
import { calculateStateCeiling, type StateCeilingParcel, type StateCeilingResult } from './stateCeiling';

export {
    formatCeilingAmount,
    type StateCeilingParcel as MilitaryCeilingParcel,
    type StateCeilingResult as MilitaryCeilingResult,
} from './stateCeiling';

/** Teto da folha mensal militar (CE/SP, art. 115, XII; STF, Tema 639), com o caso misto na pendência P-09. */
export const calculateMilitaryCeiling = (config: CourtConfig, competence: string, parcels: StateCeilingParcel[]): StateCeilingResult =>
    calculateStateCeiling(config, competence, parcels, { medicalBase: 'da CBPM', mixedPendingId: 'P-09' });
