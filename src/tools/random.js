import { defs } from './schema.js';

const MAX_SLOTS = 5000;

export default {
    kind: 'random',
    label: 'Random pick',
    settings: defs([
        { id: 'items', label: 'Items', type: 'list', default: [] },
        { id: 'every', label: 'Change every', type: 'duration', default: 10, min: 1, max: 86400 },
    ]),
    values: [{ name: 'item', type: 'text', label: 'Current item' }],
    create(cfg, ctx) {
        const items = cfg.items.filter((s) => s.trim() !== '');
        const every = Math.max(1, cfg.every) * 1000;
        const rng = ctx.rng || Math.random;
        const picks = []; // one pick per time slot, made once, never the same item twice in a row
        const pick = (prev) => {
            if (items.length < 2) return 0;
            if (prev === undefined) return Math.floor(rng() * items.length);
            const r = Math.floor(rng() * (items.length - 1));
            return r >= prev ? r + 1 : r;
        };
        return {
            start() {},
            stop() {},
            values() {
                if (!items.length) return { item: '' };
                const slot = Math.max(0, Math.floor((ctx.now() - ctx.shownAt) / every));
                while (picks.length <= slot && picks.length < MAX_SLOTS) picks.push(pick(picks[picks.length - 1]));
                return { item: items[picks[Math.min(slot, picks.length - 1)]] };
            },
        };
    },
};
