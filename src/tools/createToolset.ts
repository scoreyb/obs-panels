// Runs a design's tools for one panel. No DOM: give it a clock and it tells you the values.
//   const set = createToolset(design, panel, { now, rng, shownAt });
//   set.lookup('clock.remaining')  -> value for renderTemplate (params resolve too)
//   set.values()                   -> { 'clock.remaining': 42, 'clock.done': false, ... }

import type { Design } from '../shared/design/Design';
import type { Panel } from '../shared/model/Panel';
import { paramValues } from '../shared/params/paramValues';
import { templateLookup } from '../shared/params/templateLookup';
import { withFormat } from '../shared/template/withFormat';
import type { ToolModule } from './ToolModule';
import type { Toolset } from './Toolset';
import type { ToolsetEnv } from './ToolsetEnv';
import { getTool } from './getTool';
import { resolveToolConfig } from './resolveToolConfig';
import { withPanelSettings } from './withPanelSettings';

export function createToolset(design: Pick<Design, 'params' | 'tools'> | null | undefined, panel?: Pick<Panel, 'content' | 'toolState'> | { content?: Partial<Panel['content']>; toolState?: Panel['toolState'] } | null, env: ToolsetEnv = {}): Toolset {
    const now = env.now || Date.now;
    const shownAt = typeof env.shownAt === 'number' ? env.shownAt : now();
    const params = templateLookup(design, panel);
    const rawParams = paramValues(design, panel);
    const tools: Toolset['tools'] = [];
    for (const own of (design && design.tools) || []) {
        const cfg = withPanelSettings(own, panel && panel.content);
        const mod = getTool(cfg.kind);
        if (!mod) continue;
        const ctx = { now, shownAt, rng: env.rng || Math.random, state: (panel && panel.toolState && panel.toolState[cfg.id]) || {}, params, onChange: env.onChange || (() => {}) };
        tools.push({ id: cfg.id, mod, inst: mod.create(resolveToolConfig(mod, cfg, params, (n) => (Object.hasOwn(rawParams, n) ? rawParams[n] : undefined)), ctx) });
    }
    const typed = (t: { mod: ToolModule }, name: string, v: unknown) => (t.mod.values.find((x) => x.name === name) || {}).type === 'duration' ? withFormat(v, 'time') : v;
    return {
        tools,
        needsTick: tools.some((t) => t.mod.ticks !== false),
        start: () => tools.forEach((t) => t.inst.start()),
        stop: () => tools.forEach((t) => t.inst.stop()),
        values() {
            const out: Record<string, unknown> = {};
            for (const t of tools) for (const [k, v] of Object.entries(t.inst.values())) out[`${t.id}.${k}`] = v;
            return out;
        },
        raw(name) {
            const dot = name.indexOf('.');
            if (dot < 0) return Object.hasOwn(rawParams, name) ? rawParams[name] : undefined;
            const t = tools.find((x) => x.id === name.slice(0, dot));
            const vals = t ? t.inst.values() : {};
            return Object.hasOwn(vals, name.slice(dot + 1)) ? vals[name.slice(dot + 1)] : undefined;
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
