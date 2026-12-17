// Design parameters: the settings a design declares beyond title and body.
//
//   design.params = [{ id, label, type, default, ...type options }]
//   panel.content.params = { [id]: value }      (what the person using the design chose)
//
// Pure functions, no DOM. Everything coming in (files, storage, the editor) is passed through
// normalizeParams() / normalizeParamValue(), so nothing downstream has to re-validate.

import { colourOr, isObj, num } from './validate.js';
import { withFormat } from './template.js';

export const PARAM_TYPES = ['text', 'number', 'duration', 'choice', 'toggle', 'list', 'colour'];
export const PARAM_TYPE_LABELS = { text: 'Text', number: 'Number', duration: 'Duration', choice: 'Choice', toggle: 'Toggle', list: 'List', colour: 'Colour' };
export const PARAM_ID = /^[a-z][a-z0-9_]{0,31}$/;
export const MAX_PARAMS = 20;
export const MAX_LABEL = 60;
export const MAX_TEXT = 500;
export const MAX_LIST_ITEMS = 50;
export const MAX_OPTIONS = 30;
const MAX_DURATION = 7 * 86400;

// ---- durations ----

const UNITS = /^(?:(\d+(?:\.\d+)?)\s*h(?:ours?|rs?)?)?\s*(?:(\d+(?:\.\d+)?)\s*m(?:ins?|inutes?)?)?\s*(?:(\d+(?:\.\d+)?)\s*s(?:ecs?|econds?)?)?$/;

/**
 * Seconds from "90", "90s", "10m", "1h30m", "1h 30m 5s", "5:00" (mm:ss) or "1:05:00" (h:mm:ss).
 * A number is taken as seconds. Returns null when the text is not a duration.
 */
export function parseDuration(input) {
    if (typeof input === 'number') return Number.isFinite(input) && input >= 0 ? input : null;
    if (typeof input !== 'string') return null;
    const s = input.trim().toLowerCase();
    if (!s || s.length > 40) return null;
    if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
    let m = /^(\d{1,5}):(\d{1,2})(?::(\d{1,2}))?$/.exec(s);
    if (m) {
        if (m[3] === undefined) return Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null;
        return Number(m[2]) < 60 && Number(m[3]) < 60 ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
    }
    m = UNITS.exec(s);
    if (m && (m[1] || m[2] || m[3])) return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
    return null;
}

/** Seconds as short text that parseDuration() reads back: 0s, 45s, 10m, 1m30s, 1h30m. */
export function formatDuration(seconds) {
    const t = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
    const h = Math.floor(t / 3600);
    const m = Math.floor(t / 60) % 60;
    const s = t % 60;
    return [h && h + 'h', m && m + 'm', (s || !t) && s + 's'].filter(Boolean).join('');
}

// ---- definitions ----

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const strList = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, MAX_LIST_ITEMS).map((x) => x.slice(0, MAX_TEXT)) : []);

function normalizeOptions(raw) {
    const out = [];
    const seen = new Set();
    for (const o of Array.isArray(raw) ? raw : []) {
        const value = (typeof o === 'string' ? o : isObj(o) && (typeof o.value === 'string' || typeof o.value === 'number') ? String(o.value) : '').trim().slice(0, MAX_LABEL);
        if (!value || seen.has(value)) continue;
        seen.add(value);
        const label = isObj(o) && typeof o.label === 'string' && o.label.trim() ? o.label.trim().slice(0, MAX_LABEL) : value;
        out.push({ value, label });
        if (out.length >= MAX_OPTIONS) break;
    }
    return out;
}

/** One definition, or null when it is unusable (bad id, unknown type, a choice with no options). */
export function normalizeParam(raw) {
    if (!isObj(raw) || typeof raw.id !== 'string' || !PARAM_ID.test(raw.id) || !PARAM_TYPES.includes(raw.type)) return null;
    const label = str(raw.label, 200).trim().slice(0, MAX_LABEL) || raw.id;
    const base = { id: raw.id, label, type: raw.type };
    let p;
    switch (raw.type) {
        case 'text':
            p = { ...base, default: str(raw.default, MAX_TEXT) };
            break;
        case 'number': {
            const min = num(raw.min, 0, -1e9, 1e9);
            const max = Math.max(min, num(raw.max, 1000, -1e9, 1e9));
            p = { ...base, default: num(raw.default, Math.min(Math.max(0, min), max), min, max), min, max, step: num(raw.step, 1, 0.001, 1e6), unit: str(raw.unit, 12).trim() };
            break;
        }
        case 'duration': {
            const min = num(raw.min, 0, 0, MAX_DURATION);
            const max = Math.max(min, num(raw.max, 86400, 0, MAX_DURATION));
            const d = parseDuration(raw.default);
            p = { ...base, default: num(d === null ? 0 : d, 0, min, max), min, max };
            break;
        }
        case 'choice': {
            const options = normalizeOptions(raw.options);
            if (!options.length) return null;
            p = { ...base, default: options.some((o) => o.value === raw.default) ? raw.default : options[0].value, options };
            break;
        }
        case 'toggle':
            p = { ...base, default: raw.default === true };
            break;
        case 'list':
            p = { ...base, default: strList(raw.default) };
            break;
        default: // colour
            p = { ...base, default: colourOr(raw.default, '#ffffff') };
    }
    const help = str(raw.help, 200).trim();
    if (help) p.help = help;
    return p;
}

/** The design's parameter list: valid, unique ids, at most MAX_PARAMS, every field clamped. */
export function normalizeParams(list) {
    const out = [];
    const seen = new Set();
    for (const raw of Array.isArray(list) ? list : []) {
        const p = normalizeParam(raw);
        if (!p || seen.has(p.id)) continue;
        seen.add(p.id);
        out.push(p);
        if (out.length >= MAX_PARAMS) break;
    }
    return out;
}

/** A fresh definition of a type for the editor's "Add field" (id and label are made unique by the caller). */
export function newParam(type, id, label) {
    const extra = { choice: { options: [{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }] }, duration: { default: 600 }, number: { default: 10 } }[type] || {};
    return normalizeParam({ id, label, type, ...extra });
}

// ---- values ----

/** A value for this parameter: the given one when valid for its type (clamped, trimmed), otherwise its default. */
export function normalizeParamValue(param, value) {
    switch (param.type) {
        case 'text':
            return typeof value === 'string' ? value.slice(0, MAX_TEXT) : typeof value === 'number' && Number.isFinite(value) ? String(value) : param.default;
        case 'number': {
            const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
            return typeof n === 'number' && Number.isFinite(n) ? num(n, param.default, param.min, param.max) : param.default;
        }
        case 'duration': {
            const d = parseDuration(value);
            return d === null ? param.default : num(d, param.default, param.min, param.max);
        }
        case 'choice':
            return param.options.some((o) => o.value === value) ? value : param.default;
        case 'toggle':
            return typeof value === 'boolean' ? value : param.default;
        case 'list':
            return Array.isArray(value) ? strList(value) : param.default;
        default:
            return colourOr(value, param.default);
    }
}

/** What panel.content.params may hold before the design is known: id -> string | number | boolean | string[]. */
export function sanitizeParamValues(raw) {
    const out = {};
    if (!isObj(raw)) return out;
    for (const [k, v] of Object.entries(raw)) {
        if (!PARAM_ID.test(k) || Object.keys(out).length >= MAX_PARAMS) continue;
        if (typeof v === 'string') out[k] = v.slice(0, MAX_TEXT);
        else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
        else if (typeof v === 'boolean') out[k] = v;
        else if (Array.isArray(v)) out[k] = strList(v);
    }
    return out;
}

/** Stored values for the parameters the design declares (typed, clamped); anything else is dropped. */
export function pruneParamValues(params, raw) {
    const have = sanitizeParamValues(raw);
    const out = {};
    for (const p of params || []) if (Object.hasOwn(have, p.id)) out[p.id] = normalizeParamValue(p, have[p.id]);
    return out;
}

/** Every declared parameter with its value: the panel's own where set, otherwise the design's default. */
export function paramValues(design, panel) {
    const stored = panel && panel.content && panel.content.params;
    const out = {};
    for (const p of (design && design.params) || []) {
        const v = isObj(stored) && Object.hasOwn(stored, p.id) ? normalizeParamValue(p, stored[p.id]) : p.default;
        out[p.id] = Array.isArray(v) ? [...v] : v;
    }
    return out;
}

/** Lookup for renderTemplate(): parameter values. Durations show as mm:ss unless a format is given; a choice shows its label ({id|value} gives the raw value). */
export function templateLookup(design, panel) {
    const values = paramValues(design, panel);
    const defs = Object.fromEntries(((design && design.params) || []).map((p) => [p.id, p]));
    return (name) => {
        if (!Object.hasOwn(values, name)) return undefined;
        const p = defs[name];
        if (p.type === 'duration') return withFormat(values[name], 'time');
        if (p.type === 'choice') return withFormat((p.options.find((o) => o.value === values[name]) || {}).label ?? values[name], '', values[name]);
        return values[name];
    };
}
