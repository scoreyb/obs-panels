import { formatDurationValue } from './formatDurationValue';

const DURATION_FORMATS = ['mm:ss', 'hh:mm:ss', 'm', 's', 'time'];

/** Format one value. Unknown formats, or a format that does not suit the value, fall back to plain text. */
export function formatValue(value: unknown, format = ''): string {
    if (value === undefined || value === null) return '';
    if (typeof value === 'number') {
        if (!Number.isFinite(value)) return '';
        if (/^0(\.0{1,6})?$/.test(format)) return value.toFixed(format.length > 1 ? format.length - 2 : 0);
        if (DURATION_FORMATS.includes(format)) return formatDurationValue(value, format);
        if (format === 'upper' || format === 'lower') return formatValue(String(value), format);
        return String(Math.round(value * 1e6) / 1e6);
    }
    if (typeof value === 'boolean') return formatValue(value ? 'yes' : 'no', format);
    const s = Array.isArray(value) ? value.join(', ') : String(value);
    if (format === 'upper') return s.toUpperCase();
    if (format === 'lower') return s.toLowerCase();
    return s;
}
