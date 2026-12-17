import { defs } from './schema.js';

/** "HH:MM" (24 hour) to { h, m }, or null. */
export function parseClockTime(text) {
    const m = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(typeof text === 'string' ? text : '');
    return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? { h: Number(m[1]), m: Number(m[2]) } : null;
}

/** The first moment at or after `from` (ms) when the local clock reads h:m. Rolls over midnight. */
export function nextOccurrence(from, h, m) {
    const d = new Date(from);
    d.setHours(h, m, 0, 0);
    if (d.getTime() < from) d.setDate(d.getDate() + 1);
    return d.getTime();
}

export default {
    kind: 'countdown',
    label: 'Countdown',
    settings: defs([
        { id: 'duration', label: 'Duration', type: 'duration', default: 600, max: 604800 },
        { id: 'start', label: 'Starts', type: 'choice', options: [{ value: 'shown', label: 'When the panel is shown' }, { value: 'time', label: 'Counts to a time of day' }], default: 'shown' },
        { id: 'target', label: 'Time of day', type: 'text', default: '', help: 'HH:MM, 24 hour. Used when it counts to a time of day.' },
    ]),
    values: [
        { name: 'remaining', type: 'duration', label: 'Time left' },
        { name: 'done', type: 'bool', label: 'Finished' },
        { name: 'elapsed', type: 'duration', label: 'Time passed' },
    ],
    create(cfg, ctx) {
        const t0 = ctx.shownAt;
        const clock = cfg.start === 'time' ? parseClockTime(cfg.target) : null;
        const end = cfg.start === 'time' ? (clock ? nextOccurrence(t0, clock.h, clock.m) : t0) : t0 + cfg.duration * 1000;
        return {
            start() {},
            stop() {},
            values() {
                const now = ctx.now();
                return { remaining: Math.max(0, (end - now) / 1000), done: now >= end, elapsed: Math.max(0, Math.min(now, end) - t0) / 1000 };
            },
        };
    },
};
