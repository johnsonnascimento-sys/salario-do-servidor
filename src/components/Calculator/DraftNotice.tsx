import React, { useState } from 'react';

interface DraftNoticeProps {
    /** O preenchimento desta aba acabou de voltar para a tela. */
    restored: boolean;
    /** O navegador não deixou guardar o rascunho. */
    blocked: boolean;
    onDiscard: () => void;
}

const buttonClass = 'min-h-11 px-1 font-semibold text-brand-blue underline underline-offset-4 dark:text-brand-sky';

/** Diz que o rascunho voltou, com a opção de apagar, ou que o navegador não permite guardar. */
export const DraftNotice: React.FC<DraftNoticeProps> = ({ restored, blocked, onDiscard }) => {
    const [closed, setClosed] = useState<'restored' | 'blocked' | null>(null);
    const kind = blocked ? 'blocked' : restored ? 'restored' : null;
    if (!kind || closed === kind) return null;
    return (
        <div role="status" data-draft-notice className="mb-6 rounded-xl border border-brand-blue/25 bg-brand-blue/5 px-4 pb-1 pt-3 text-body-sm text-brand-ink dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-neutral-100">
            <p>
                {kind === 'blocked'
                    ? 'Este navegador não deixa guardar o rascunho. A simulação funciona, mas recarregar a página apaga o preenchimento.'
                    : 'Recuperamos o que você preencheu nesta aba. Nome, observações e documentos citados não são guardados: preencha de novo, se precisar.'}
            </p>
            <div className="flex flex-wrap gap-x-5">
                {kind === 'restored' && <button type="button" className={buttonClass} onClick={onDiscard}>Apagar rascunho</button>}
                <button type="button" aria-label="Fechar aviso do rascunho" className={buttonClass} onClick={() => setClosed(kind)}>Fechar</button>
            </div>
        </div>
    );
};
