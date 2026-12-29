/**
 * Leva a pessoa ao campo de reais ou de horas cujo texto não foi reconhecido. Devolve `true` quando
 * há um. Quem fecha um painel, troca de etapa, salva ou exporta consulta antes: ao sair da tela, o
 * texto se perderia sem aviso.
 */
export const focusInvalidEntry = (): boolean => {
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return false;
    // Com um painel aberto por cima, só ele está ao alcance da pessoa.
    const scope = document.querySelector('dialog[open]') ?? document;
    const field = Array.from(scope.querySelectorAll<HTMLInputElement>('input[data-invalid-entry]'))
        .find(input => !input.closest('[hidden]') && !input.matches(':disabled'));
    if (!field) return false;
    for (let details = field.closest('details'); details; details = details.parentElement?.closest('details') ?? null) details.open = true;
    // Sair e voltar mostra a mensagem de um texto ainda incompleto, como "1:".
    field.blur();
    field.focus({ preventScroll: true });
    field.scrollIntoView({ block: 'center' });
    return true;
};

/** Executa a ação só quando não há texto inválido à vista. */
export const unlessInvalidEntry = <Args extends unknown[]>(action: (...args: Args) => unknown) => (...args: Args) => {
    if (!focusInvalidEntry()) action(...args);
};
