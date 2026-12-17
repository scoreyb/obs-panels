import { defs } from './schema.js';

export default {
    kind: 'rotate',
    label: 'Rotate',
    settings: defs([
        { id: 'items', label: 'Items', type: 'list', default: [] },
        { id: 'every', label: 'Change every', type: 'duration', default: 10, min: 1, max: 86400 },
    ]),
    values: [
        { name: 'item', type: 'text', label: 'Current item' },
        { name: 'index', type: 'number', label: 'Position (1 is the first item)' },
    ],
    create(cfg, ctx) {
        const items = cfg.items.filter((s) => s.trim() !== '');
        const every = Math.max(1, cfg.every) * 1000;
        return {
            start() {},
            stop() {},
            values() {
                if (!items.length) return { item: '', index: 0 };
                const i = Math.floor(Math.max(0, ctx.now() - ctx.shownAt) / every) % items.length;
                return { item: items[i], index: i + 1 };
            },
        };
    },
};
