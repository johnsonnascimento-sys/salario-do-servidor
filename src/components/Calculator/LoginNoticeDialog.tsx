import React, { useEffect, useId, useRef } from 'react';
import { LogIn } from 'lucide-react';

interface LoginNoticeDialogProps {
    open: boolean;
    /** O preenchimento volta depois do login. */
    draftKept: boolean;
    onLogin: () => void;
    onClose: () => void;
}

/** Antes do login: avisa que o cadastro está em beta fechado e que PDF e Excel não pedem conta. */
export const LoginNoticeDialog: React.FC<LoginNoticeDialogProps> = ({ open, draftKept, onLogin, onClose }) => {
    const id = useId();
    const dialogRef = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (open && dialog && !dialog.open) dialog.showModal();
    }, [open]);

    if (!open) return null;
    return (
        <dialog
            ref={dialogRef} aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`}
            onClose={onClose}
            className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-5 text-neutral-900 shadow-2xl backdrop:bg-brand-ink/60 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
        >
            <h2 id={`${id}-title`} className="text-h4 font-bold text-brand-ink dark:text-white">Entre para usar Meus Contracheques</h2>
            <div id={`${id}-text`} className="mt-3 space-y-2 text-body text-neutral-700 dark:text-neutral-300">
                <p>
                    Salvar contracheques exige conta. <strong>O cadastro está em beta fechado</strong>: por enquanto, só CPFs e e-mails autorizados criam conta.
                </p>
                <p>PDF e Excel não exigem conta.</p>
                <p>
                    {draftKept
                        ? 'O que você preencheu fica guardado nesta aba e volta depois do login.'
                        : 'Este navegador não deixa guardar o preenchimento. Exporte antes de entrar.'}
                </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" onClick={onLogin} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-body-sm font-bold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:focus-visible:outline-brand-sky">
                    <LogIn size={17} aria-hidden="true" />
                    Já tenho conta
                </button>
                <button type="button" onClick={() => dialogRef.current?.close()} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-body-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800 dark:focus-visible:outline-brand-sky">
                    Continuar simulando
                </button>
            </div>
        </dialog>
    );
};
