// The tool registry. A design lists tool instances as plain data: design.tools = [{ id, kind, ...settings }].
// Each module says which settings it has and which values it publishes; nothing in a design is ever code.
//
// module: { kind, label, settings: [param-like schema], values: [{ name, type, label }],
//           create(config, ctx) -> { start(), stop(), values() }, ticks?, actions?, act?() }
//   ctx: { now(), shownAt, rng(), state, params(name), onChange() }
// Setting values of the number, duration, choice, toggle and colour types may be a template such as "{minutes}m":
// it is filled from the design's params, then read as that type (see resolveToolConfig).

import { PARAM_ID, normalizeParamValue } from '../shared/params.js';
import { isObj } from '../shared/validate.js';
import { hasTokens, renderTemplate } from '../shared/template.js';
import clock from './clock.js';
import counter from './counter.js';
import countdown from './countdown.js';
import countup from './countup.js';
import random from './random.js';
import rotate from './rotate.js';

export const TOOLS = [countdown, countup, clock, random, rotate, counter];
export const MAX_TOOLS = 10;
const TEMPLATABLE = ['number', 'duration', 'choice', 'toggle', 'colour'];

export const getTool = (kind) => TOOLS.find((t) => t.kind === kind) || null;

/** One tool config: known kind, valid id not in `taken`, every setting valid for its type (or a template). */
export function normalizeTool(raw, taken = new Set()) {
    if (!isObj(raw) || typeof raw.id !== 'string' || !PARAM_ID.test(raw.id) || taken.has(raw.id)) return null;
    const mod = getTool(raw.kind);
    if (!mod) return null;
    const out = { id: raw.id, kind: mod.kind };
    for (const s of mod.settings) {
        const v = raw[s.id];
        out[s.id] = typeof v === 'string' && TEMPLATABLE.includes(s.type) && hasTokens(v) ? v.slice(0, 200) : normalizeParamValue(s, v);
    }
    return out;
}

/** The design's tools: at most MAX_TOOLS, ids unique and different from every param id. */
export function normalizeTools(list, paramIds = []) {
    const taken = new Set(paramIds);
    const out = [];
    for (const raw of Array.isArray(list) ? list : []) {
        const t = normalizeTool(raw, taken);
        if (!t) continue;
        taken.add(t.id);
        out.push(t);
        if (out.length >= MAX_TOOLS) break;
    }
    return out;
}

/** Saved state of stateful tools on a panel: { [toolId]: { count } }. */
export function normalizeToolState(raw) {
    const out = {};
    if (!isObj(raw)) return out;
    for (const [k, v] of Object.entries(raw)) {
        if (!PARAM_ID.test(k) || Object.keys(out).length >= MAX_TOOLS || !isObj(v)) continue;
        out[k] = typeof v.count === 'number' && Number.isFinite(v.count) ? { count: Math.max(-1e9, Math.min(1e9, v.count)) } : {};
    }
    return out;
}

const TRUE_WORDS = ['true', 'yes', 'on', '1'];

/** Settings ready for create(): templates filled from `lookup` (a name -> value function), then read as their type. */
export function resolveToolConfig(mod, config, lookup) {
    const out = {};
    for (const s of mod.settings) {
        const v = config[s.id] === undefined ? s.default : config[s.id];
        if (s.type === 'text') out[s.id] = renderTemplate(String(v), lookup);
        else if (s.type === 'list') out[s.id] = (Array.isArray(v) ? v : []).map((x) => renderTemplate(x, lookup));
        else if (typeof v === 'string') {
            const r = renderTemplate(v, lookup);
            out[s.id] = s.type === 'toggle' ? TRUE_WORDS.includes(r.trim().toLowerCase()) : normalizeParamValue(s, r);
        } else out[s.id] = normalizeParamValue(s, v);
    }
    return out;
}

/** Everything that may appear in a {placeholder}: [{ name, insert, label, group }] for params, then each tool's values. */
export function placeholderList(design) {
    const out = ((design && design.params) || []).map((p) => ({ name: p.id, insert: p.id, label: p.label, group: 'field' }));
    for (const t of (design && design.tools) || []) {
        const mod = getTool(t.kind);
        if (!mod) continue;
        for (const v of mod.values) out.push({ name: `${t.id}.${v.name}`, insert: `${t.id}.${v.name}${v.type === 'duration' ? '|mm:ss' : ''}`, label: v.label, group: t.id });
    }
    return out;
}

export const placeholderNames = (design) => placeholderList(design).map((p) => p.name);
