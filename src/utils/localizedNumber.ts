/**
 * Leitura dos números que a pessoa digita. O campo nativo `type="number"` lê conforme o idioma do
 * navegador e descarta sem avisar o que não reconhece; aqui a regra é a mesma em qualquer idioma.
 */
export type NumericKind = 'money' | 'hours' | 'decimal';

export type NumericReading =
    | { status: 'empty' }
    | { status: 'ok'; value: number }
    /** Ainda pode virar um número válido com a próxima tecla; só é erro ao sair do campo. */
    | { status: 'incomplete'; message: string }
    | { status: 'invalid'; message: string };

/** Acima disso, o mais provável é "1h30" digitado sem os dois-pontos. */
export const HOURS_ALERT_THRESHOLD = 100;

const MESSAGES = {
    negative: 'Digite o valor sem o sinal de menos.',
    money: 'Valor não reconhecido. Use, por exemplo, 1.234,56.',
    moneyDecimals: 'Use até duas casas nos centavos. Por exemplo, 1.234,56.',
    hours: 'Horas não reconhecidas. Use, por exemplo, 1:30 ou 1,5.',
    minutes: 'Os minutos vão de 00 a 59.',
    minutesDigits: 'Complete os minutos com dois dígitos. Por exemplo, 1:30.',
    decimal: 'Número não reconhecido. Use, por exemplo, 12,5.',
};

const invalid = (message: string): NumericReading => ({ status: 'invalid', message });
const incomplete = (message: string): NumericReading => ({ status: 'incomplete', message });
const ok = (text: string): NumericReading => {
    const value = Number(text);
    return Number.isFinite(value) ? { status: 'ok', value } : invalid(MESSAGES.decimal);
};

const readMoney = (text: string): NumericReading => {
    const source = text.replace(/^R\$/i, '');
    if (!source) return incomplete(MESSAGES.money);
    if (/^\d+$/.test(source)) return ok(source);

    // Com vírgula, ela separa os centavos e os pontos só podem ser de milhar.
    const comma = source.match(/^(\d[\d.]*|),(\d*)$/);
    if (comma) {
        if (comma[2].length > 2) return invalid(MESSAGES.moneyDecimals);
        if (!comma[1] && !comma[2]) return incomplete(MESSAGES.money);
        return ok(`${comma[1].replace(/\./g, '') || '0'}.${comma[2] || '0'}`);
    }

    // Sem vírgula, "1.234" é milhar e "1234.56" ou "1.5" são centavos.
    if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(source)) return ok(source.replace(/\./g, ''));
    const dot = source.match(/^(\d*)\.(\d{0,2})$/);
    if (dot) return dot[1] || dot[2] ? ok(`${dot[1] || '0'}.${dot[2] || '0'}`) : incomplete(MESSAGES.money);
    if (/^[1-9]\d{0,2}(\.\d{3})+\.\d{0,2}$/.test(source)) return incomplete(MESSAGES.money);
    return invalid(/^\d+\.\d{3,}$/.test(source) ? MESSAGES.moneyDecimals : MESSAGES.money);
};

const readHours = (text: string): NumericReading => {
    const clock = text.match(/^(\d{1,4})(?::|h)(\d*)(?:m|mi|min)?$/i);
    if (clock) {
        const [, hours, minutes] = clock;
        if (!minutes) return /h$/i.test(text) ? ok(hours) : incomplete(MESSAGES.minutesDigits);
        if (minutes.length === 1) return incomplete(MESSAGES.minutesDigits);
        if (minutes.length > 2 || Number(minutes) > 59) return invalid(MESSAGES.minutes);
        return { status: 'ok', value: (Number(hours) * 60 + Number(minutes)) / 60 };
    }
    const decimal = text.match(/^(\d{0,4})(?:[.,](\d{0,2}))?$/);
    if (!decimal) return invalid(MESSAGES.hours);
    if (!decimal[1] && !decimal[2]) return incomplete(MESSAGES.hours);
    return ok(`${decimal[1] || '0'}.${decimal[2] || '0'}`);
};

const readDecimal = (text: string): NumericReading => {
    const decimal = text.match(/^(\d*)(?:[.,](\d*))?%?$/);
    if (!decimal) return invalid(MESSAGES.decimal);
    if (!decimal[1] && !decimal[2]) return incomplete(MESSAGES.decimal);
    return ok(`${decimal[1] || '0'}.${decimal[2] || '0'}`);
};

const READERS = { money: readMoney, hours: readHours, decimal: readDecimal };

export const readNumericText = (kind: NumericKind, text: string): NumericReading => {
    const source = text.replace(/\s/g, '');
    if (!source) return { status: 'empty' };
    if (/^(R\$)?[-−–]/i.test(source)) return invalid(MESSAGES.negative);
    return READERS[kind](source);
};

/** Minutos inteiros correspondentes, ou `null` quando a fração não fecha em minutos (7,33 h). */
const wholeMinutes = (hours: number): number | null => {
    const minutes = Math.round(hours * 60);
    return Math.abs(hours * 60 - minutes) < 1e-6 ? minutes : null;
};

const formatDecimal = (value: number, maximumFractionDigits: number) =>
    value.toLocaleString('pt-BR', { maximumFractionDigits, useGrouping: false });

const HOURS_FRACTION_DIGITS = 4;
const DECIMAL_FRACTION_DIGITS = 10;

/** Texto exibido no campo para um valor que já está na simulação. */
export const formatNumericText = (kind: NumericKind, value: number): string => {
    if (kind === 'money') return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (kind === 'decimal') return formatDecimal(value, DECIMAL_FRACTION_DIGITS);
    if (Number.isInteger(value)) return String(value);
    const minutes = wholeMinutes(value);
    return minutes === null
        ? formatDecimal(value, HOURS_FRACTION_DIGITS)
        : `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
};

/** "1h30", "2 horas" ou, quando a fração não fecha em minutos, "cerca de 7h20". */
export const formatHoursReading = (value: number): string => {
    if (Number.isInteger(value)) return `${value} ${value === 1 ? 'hora' : 'horas'}`;
    const exact = wholeMinutes(value);
    const minutes = exact ?? Math.round(value * 60);
    const label = `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
    return exact === null ? `cerca de ${label}` : label;
};
