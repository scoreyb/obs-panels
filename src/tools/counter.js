import { defs } from './schema.js';

export default {
    kind: 'counter',
    label: 'Counter',
    ticks: false, // changes only when someone presses a button in the dock
    settings: defs([
        { id: 'start', label: 'Start at', type: 'number', default: 0, min: -1000000, max: 1000000 },
        { id: 'step', label: 'Step', type: 'number', default: 1, min: 0.001, max: 1000000, step: 0.001 },
    ]),
    values: [{ name: 'count', type: 'number', label: 'Count' }],
    actions: [['dec', '−'], ['inc', '+'], ['reset', 'Reset']],
    /** The panel's saved state for this tool after an action. */
    act(action, cfg, state) {
        const now = typeof state.count === 'number' ? state.count : cfg.start;
        if (action === 'inc') return { count: now + cfg.step };
        if (action === 'dec') return { count: now - cfg.step };
        return {};
    },
    create(cfg, ctx) {
        return { start() {}, stop() {}, values: () => ({ count: typeof ctx.state.count === 'number' ? ctx.state.count : cfg.start }) };
    },
};
