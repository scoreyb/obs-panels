import { SHOWN_START, defs } from './schema.js';

export default {
    kind: 'countup',
    label: 'Count up',
    settings: defs([SHOWN_START]),
    values: [{ name: 'elapsed', type: 'duration', label: 'Time since shown' }],
    create(cfg, ctx) {
        return { start() {}, stop() {}, values: () => ({ elapsed: Math.max(0, ctx.now() - ctx.shownAt) / 1000 }) };
    },
};
