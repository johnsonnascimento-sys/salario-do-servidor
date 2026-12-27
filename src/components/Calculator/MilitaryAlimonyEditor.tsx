import React from 'react';
import type { MilitaryAlimonyInput, MilitaryAlimonyMemory, MilitaryInputs } from '../../types/militaryPayroll';
import { StateAlimonyEditor } from './alimony/StateAlimonyEditor';

interface Props {
    inputs: MilitaryInputs;
    memory?: MilitaryAlimonyMemory;
    ready: boolean;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

/** Pensão alimentícia da folha militar, no editor comum às folhas estaduais. */
export const MilitaryAlimonyEditor: React.FC<Props> = ({ inputs, memory, ready, onChange }) => {
    const alimony: MilitaryAlimonyInput = inputs.alimony ?? { amount: 0 };
    return (
        <StateAlimonyEditor alimony={alimony} composition={memory?.composition} ready={ready}
            deductionsHint="Descontos avulsos adicionados na etapa Descontos aparecem aqui. Marque os que devem ser abatidos da base da pensão."
            onChange={patch => onChange({ alimony: { ...alimony, ...patch } })} />
    );
};
