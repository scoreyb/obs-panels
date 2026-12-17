// Runs a design's tools for one panel. No DOM: give it a clock and it tells you the values.
//   const set = createToolset(design, panel, { now, rng, shownAt });
//   set.lookup('clock.remaining')  -> value for renderTemplate (params resolve too)
//   set.values()                   -> { 'clock.remaining': 42, 'clock.done': false, ... }

import { templateLookup } from '../shared/params.js';
import { withFormat } from '../shared/template.js';
import { getTool, resolveToolConfig } from './index.js';

export function createToolset(design, panel, env = {}) {
    const now = env.now || Date.now;
    const shownAt = typeof env.shownAt === 'number' ? env.shownAt : now();
    const params = templateLookup(design, panel);
    const tools = [];
    for (const cfg of (design && design.tools) || []) {
        const mod = getTool(cfg.kind);
        if (!mod) continue;
        const ctx = { now, shownAt, rng: env.rng || Math.random, state: (panel && panel.toolState && panel.toolState[cfg.id]) || {}, params, onChange: env.onChange || (() => {}) };
        tools.push({ id: cfg.id, mod, inst: mod.create(resolveToolConfig(mod, cfg, params), ctx) });
    }
    const typed = (t, name, v) => (t.mod.values.find((x) => x.name === name) || {}).type === 'duration' ? withFormat(v, 'time') : v;
    return {
        tools,
        /** true when some tool's values change with time (a counter's do not) */
        needsTick: tools.some((t) => t.mod.ticks !== false),
        start: () => tools.forEach((t) => t.inst.start()),
        stop: () => tools.forEach((t) => t.inst.stop()),
        values() {
            const out = {};
            for (const t of tools) for (const [k, v] of Object.entries(t.inst.values())) out[`${t.id}.${k}`] = v;
            return out;
        },
        lookup(name) {
            const dot = name.indexOf('.');
            if (dot < 0) return params(name);
            const t = tools.find((x) => x.id === name.slice(0, dot));
            if (!t) return undefined;
            const key = name.slice(dot + 1);
            const vals = t.inst.values();
            return Object.hasOwn(vals, key) ? typed(t, key, vals[key]) : undefined;
        },
    };
}
