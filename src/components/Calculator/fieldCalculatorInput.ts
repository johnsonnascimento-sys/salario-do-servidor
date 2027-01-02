import { parseInputValue } from './fieldCalculatorExpression';

export const isEligibleInput = (element: EventTarget | null): element is HTMLInputElement => {
    if (!(element instanceof HTMLInputElement)) {
        return false;
    }

    if (element.disabled || element.readOnly) {
        return false;
    }

    if (element.type === 'number') {
        return true;
    }

    return element.dataset.calculator === 'true';
};

/** O campo de reais ou de horas informa o número já lido; o texto dele pode ser "1.234" ou "1:30". */
export const readInputValue = (input: HTMLInputElement): number | null =>
    input.dataset.numericValue === undefined
        ? parseInputValue(input.value, input.type === 'number')
        : parseInputValue(input.dataset.numericValue, true);

export const formatValueForInput = (value: number, input: HTMLInputElement): string => {
    if (input.type === 'number') {
        if (input.step === '1') {
            return Math.round(value).toString();
        }
        if (Number.isInteger(value)) {
            return value.toString();
        }
        const rounded = Math.round(value * 100) / 100;
        return rounded.toFixed(2);
    }

    return value.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};

export const setNativeInputValue = (element: HTMLInputElement, value: string) => {
    const prototype = window.HTMLInputElement.prototype;
    const nativeSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;

    const tracker = (element as any)._valueTracker;
    if (tracker) {
        tracker.setValue(value === '' ? '__force_update__' : '');
    }

    if (nativeSetter) {
        nativeSetter.call(element, value);
    } else {
        element.value = value;
    }

    element.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
    element.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
};

const BUTTON_SIZE = 36;

/** Fim da área livre: a barra fixa de resultados cobre o rodapé no celular, mas não os painéis abertos sobre ela. */
const getVisibleBottom = (input: HTMLInputElement) => {
    const bar = input.closest('[role="dialog"]') ? null : document.querySelector('[data-calculator-results-bar]')?.getBoundingClientRect();
    return bar && bar.height > 0 ? Math.min(window.innerHeight, bar.top) : window.innerHeight;
};

export const getAnchorPosition = (input: HTMLInputElement) => {
    const rect = input.getBoundingClientRect();
    const buttonTop = Math.max(12, rect.top - 6);
    const buttonLeft = Math.max(12, Math.min(window.innerWidth - 120, rect.right - 108));

    const panelWidth = Math.min(360, window.innerWidth - 24);
    const spaceRight = window.innerWidth - rect.right;
    const canPlaceRight = spaceRight >= panelWidth + 12;

    let panelLeft = canPlaceRight ? rect.right + 8 : rect.left - panelWidth - 8;
    if (panelLeft < 12) panelLeft = 12;
    if (panelLeft + panelWidth > window.innerWidth - 12) panelLeft = window.innerWidth - panelWidth - 12;

    let panelTop = rect.top;
    const maxTop = window.innerHeight - 420;
    if (panelTop > maxTop) panelTop = maxTop;
    if (panelTop < 12) panelTop = 12;

    return {
        /** Campo fora da área visível ou atrás da barra de resultados: o botão flutuante ficaria por cima de outros. */
        offscreen: rect.bottom <= 0 || buttonTop + BUTTON_SIZE > getVisibleBottom(input),
        buttonTop,
        buttonLeft,
        panelTop,
        panelLeft,
        panelWidth
    };
};
