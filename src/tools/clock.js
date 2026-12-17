import { defs } from './schema.js';

const pad = (n) => String(n).padStart(2, '0');

export function formatClock(date, format, seconds) {
    const h = date.getHours();
    const tail = (seconds ? ':' + pad(date.getSeconds()) : '');
    if (format === '12h') return `${h % 12 || 12}:${pad(date.getMinutes())}${tail} ${h < 12 ? 'AM' : 'PM'}`;
    return `${pad(h)}:${pad(date.getMinutes())}${tail}`;
}

export default {
    kind: 'clock',
    label: 'Clock',
    settings: defs([
        { id: 'format', label: 'Format', type: 'choice', options: [{ value: '24h', label: '24 hour' }, { value: '12h', label: '12 hour' }], default: '24h' },
        { id: 'seconds', label: 'Show seconds', type: 'toggle', default: false },
    ]),
    values: [
        { name: 'time', type: 'text', label: 'Time of day' },
        { name: 'date', type: 'text', label: 'Date' },
    ],
    create(cfg, ctx) {
        return {
            start() {},
            stop() {},
            values() {
                const d = new Date(ctx.now());
                return { time: formatClock(d, cfg.format, cfg.seconds), date: d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) };
            },
        };
    },
};
