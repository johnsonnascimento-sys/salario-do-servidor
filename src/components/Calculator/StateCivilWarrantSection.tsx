import React from 'react';
import { missingStateCivilAnswers, stateCivilCompetence, stateCivilInputsOf } from '../../services/agency/adapters/stateCivilStateToParams';
import {
    isStateCivilWarrantEligible, stateCivilWarrantNotice,
} from '../../services/agency/engine/modules/stateCivilWarrantReimbursement';
import type { StateCivilWarrantDeposit, StateCivilWarrantInput } from '../../types/stateCivilPayroll';
import { CheckField, NumberField, TextField } from './MilitaryFields';
import { StateCivilCard, stateCivilTextClass, type StateCivilSectionProps } from './StateCivilCard';
import { StateCivilWarrantResult } from './StateCivilWarrantResult';
import { styles } from './styles';

/** Diligências do Oficial de Justiça: ressarcimento em quadro próprio. */
export const StateCivilWarrantSection: React.FC<StateCivilSectionProps> = ({ courtConfig, state, memory, onChange }: StateCivilSectionProps) => {
    const { rules } = courtConfig.stateCivilPayroll!;
    const inputs = stateCivilInputsOf(state);
    // A busca e o endereço #diligencias precisam de um cartão em qualquer cargo.
    if (!isStateCivilWarrantEligible(rules, inputs)) {
        return (
            <StateCivilCard id="diligencias" title="Diligências do Oficial de Justiça">
                <p className={stateCivilTextClass}>Só o Oficial de Justiça, fora de cargo em comissão, recebe o ressarcimento de diligências.</p>
            </StateCivilCard>
        );
    }
    const { warrants } = inputs;
    const competence = stateCivilCompetence(state);
    const notice = stateCivilWarrantNotice(rules, warrants?.month);
    const problem = missingStateCivilAnswers(courtConfig, competence, inputs).find(item => item.id === 'diligencias')?.message;
    const set = (patch: Partial<StateCivilWarrantInput>) => onChange({ warrants: { ...warrants, ...patch } });
    const deposits = warrants?.deposits ?? [];
    const setDeposit = (id: number, patch: Partial<StateCivilWarrantDeposit>) =>
        set({ deposits: deposits.map(item => item.id === id ? { ...item, ...patch } : item) });

    return (
        <StateCivilCard id="diligencias" title="Diligências do Oficial de Justiça" help={
            <>
                <p>É ressarcimento de despesa. Fica fora do líquido do contracheque, da previdência, do IAMSPE e do Imposto de Renda.</p>
                <p>As cotas e a antecipação vêm do comunicado do mês em que os mandados foram cumpridos. Sem o comunicado no cadastro, informe o valor recebido.</p>
                <p>Nos mandados pagos, a data do depósito da guia define a UFESP.</p>
            </>
        }>
            <CheckField label="Simular diligências" checked={Boolean(warrants)} onChange={checked => onChange({ warrants: checked ? {} : undefined })} />
            {warrants && (
                <>
                    <div className="grid max-w-xl grid-cols-1 gap-4 sm:grid-cols-2">
                        <TextField label="Mês de cumprimento" type="month" value={warrants.month} onChange={month => set({ month: month || undefined })} />
                        <NumberField label="Valor recebido (R$)" kind="money" value={warrants.informedAmount} onChange={informedAmount => set({ informedAmount })} />
                    </div>
                    {warrants.informedAmount ? <p className={stateCivilTextClass}>Vale o valor recebido. Apague-o para calcular pelas quantidades.</p>
                        : warrants.month && !notice ? <p className={stateCivilTextClass}>Sem comunicado deste mês no cadastro: informe o valor recebido.</p>
                            : notice && (
                                <div className="space-y-4">
                                    <div className="max-w-xs"><NumberField label="Cotas da justiça gratuita" value={warrants.freeQuotas} onChange={freeQuotas => set({ freeQuotas })} /></div>
                                    <CheckField label="Recebi a antecipação deste mês" checked={warrants.includesAdvance} onChange={includesAdvance => set({ includesAdvance })} />
                                    {deposits.map((deposit, index) => (
                                        <fieldset key={deposit.id} className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800">
                                            <legend className="px-1 text-body-sm font-semibold">Guia {index + 1}</legend>
                                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                                <TextField label="Data do depósito" type="date" value={deposit.date} onChange={date => setDeposit(deposit.id, { date })} />
                                                <NumberField label="Com deslocamento" value={deposit.withDisplacement} onChange={withDisplacement => setDeposit(deposit.id, { withDisplacement })} />
                                                <NumberField label="Sem deslocamento" value={deposit.withoutDisplacement} onChange={withoutDisplacement => setDeposit(deposit.id, { withoutDisplacement })} />
                                            </div>
                                            <button type="button" className="mt-2 min-h-11 text-body-sm font-semibold underline underline-offset-4"
                                                onClick={() => set({ deposits: deposits.filter(item => item.id !== deposit.id) })}>Remover guia {index + 1}</button>
                                        </fieldset>
                                    ))}
                                    <button type="button" className={`${styles.input} !w-auto min-h-11 font-semibold`}
                                        onClick={() => set({ deposits: [...deposits, { id: Math.max(0, ...deposits.map(item => item.id)) + 1, date: '' }] })}>
                                        Adicionar guia de mandados pagos
                                    </button>
                                </div>
                            )}
                </>
            )}
            {problem && <p role="status" className="text-body-sm font-semibold text-warning-800 dark:text-warning-200">{problem}</p>}
            {memory?.warrants && <StateCivilWarrantResult warrants={memory.warrants} memory={memory} />}
        </StateCivilCard>
    );
};
