import React, { useState, useEffect, useRef, useId } from 'react';
import { Heart, X, QrCode } from 'lucide-react';
import { getPixKey, getPixQrCode } from '../services/settingsService';

interface DonationModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function DonationModal({ isOpen, onClose }: DonationModalProps) {
    const [pixKey, setPixKey] = useState<string | null>(null);
    const [pixLoading, setPixLoading] = useState(true);
    const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [qrLoadError, setQrLoadError] = useState(false);
    const [pixError, setPixError] = useState('');
    const dialogRef = useRef<HTMLDivElement>(null);
    const titleId = useId();

    useEffect(() => {
        if (!isOpen) return;
        const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialogRef.current?.focus();
        return () => {
            document.body.style.overflow = previousOverflow;
            if (previousFocus?.isConnected) previousFocus.focus();
        };
    }, [isOpen]);

    useEffect(() => {
        if (isOpen) {
            let active = true;
            setQrLoadError(false);
            setPixError('');
            setPixLoading(true);
            setPixKey(null);
            setQrCodeUrl(null);

            Promise.all([getPixKey(), getPixQrCode()]).then(([key, qr]) => {
                if (!active) return;
                setPixKey(key);
                setQrCodeUrl(qr);
                setPixLoading(false);
            }).catch(() => {
                if (!active) return;
                setPixKey(null);
                setQrCodeUrl(null);
                setPixLoading(false);
                setPixError('Os dados de apoio estão indisponíveis.');
            });
            return () => { active = false; };
        }
    }, [isOpen]);

    const handleCopyPix = async () => {
        if (!pixKey) return;
        try {
            await navigator.clipboard.writeText(pixKey);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Erro ao copiar:', err);
            setPixError('Não foi possível copiar a chave. Selecione e copie o texto exibido.');
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-modal flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
                onKeyDown={event => {
                    if (event.key === 'Escape') { event.preventDefault(); onClose(); }
                    if (event.key !== 'Tab') return;
                    const controls = Array.from<HTMLElement>(dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]') ?? []).filter(element => element.getClientRects().length > 0);
                    const first = controls[0];
                    const last = controls[controls.length - 1];
                    if (!first) { event.preventDefault(); return; }
                    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
                        event.preventDefault(); last.focus();
                    } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialogRef.current)) {
                        event.preventDefault(); first.focus();
                    }
                }}
                className="bg-white dark:bg-neutral-800 rounded-3xl max-w-lg w-full max-h-[calc(100dvh-2rem)] overflow-y-auto shadow-2xl animate-in fade-in zoom-in duration-300">
                {/* Header */}
                <div className="bg-gradient-to-r from-error-500 to-error-600 p-6 text-white relative">
                    <button
                        type="button"
                        aria-label="Fechar pedido de apoio"
                        onClick={onClose}
                        className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/20 dark:bg-transparent dark:hover:bg-neutral-900/40 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-white/20 dark:bg-neutral-900/40 rounded-xl flex items-center justify-center">
                            <Heart className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 id={titleId} className="text-h4 font-bold">Apoie o projeto via Pix</h2>
                            <p className="text-body text-white/80">
                                Seu arquivo já foi enviado para download.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {pixError && <p role="status" className="text-body text-neutral-700 dark:text-neutral-200">{pixError}</p>}
                    <p className="text-neutral-600 dark:text-neutral-300 text-body leading-relaxed">
                        O <strong>Salário do Servidor</strong> é mantido por uma única pessoa, com recursos próprios.
                        Se esta ferramenta te ajudou, considere fazer uma contribuição via Pix.
                        <strong> Qualquer valor faz diferença!</strong>
                    </p>

                    {/* QR Code Section */}
                    {pixLoading ? (
                        <div className="bg-neutral-50 dark:bg-neutral-900 rounded-2xl p-6 flex flex-col items-center gap-3">
                            <span className="text-body-xs text-neutral-500 dark:text-neutral-400">
                                Carregando dados de apoio...
                            </span>
                        </div>
                    ) : pixKey ? (
                        <div className="bg-neutral-50 dark:bg-neutral-900 rounded-2xl p-6 flex flex-col items-center gap-4">
                            {qrCodeUrl && !qrLoadError ? (
                                <img
                                    src={qrCodeUrl}
                                    alt="QR Code Pix"
                                    className="w-32 h-32 bg-white dark:bg-neutral-900 p-2 rounded-xl"
                                    onError={() => setQrLoadError(true)}
                                />
                            ) : (
                                <div className="w-32 h-32 bg-neutral-200 dark:bg-neutral-700 rounded-xl flex items-center justify-center">
                                    <QrCode className="w-8 h-8 text-neutral-400" />
                                </div>
                            )}

                            <div className="flex items-center gap-2 bg-white dark:bg-neutral-800 py-2 px-4 rounded-lg border border-neutral-200 dark:border-neutral-700">
                                <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-300 truncate max-w-44">
                                    {pixKey}
                                </span>
                                <button
                                    onClick={handleCopyPix}
                                    className="text-secondary hover:text-secondary/80 transition-colors text-body-xs font-bold"
                                >
                                    {copied ? '✓ Copiado!' : 'Copiar'}
                                </button>
                            </div>
                        </div>
                    ) : (
                        !pixError && (
                            <p role="status" className="text-body-xs text-neutral-500 dark:text-neutral-400 text-center">
                                Os dados de contribuição via Pix estão temporariamente indisponíveis.
                            </p>
                        )
                    )}

                    <button type="button" onClick={onClose}
                        className="btn btn-lg w-full bg-brand-blue text-white hover:bg-brand-blue-dark">
                        Concluir
                    </button>
                </div>
            </div>
        </div>
    );
}
