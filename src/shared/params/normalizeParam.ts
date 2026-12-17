import { colourOr } from '../validate/colourOr';
import { isObj } from '../validate/isObj';
import { num } from '../validate/num';
import { PARAM_ID } from './PARAM_ID';
import { PARAM_LIMITS } from './PARAM_LIMITS';
import { PARAM_TYPES } from './PARAM_TYPES';
import type { Param } from './Param';
import type { ParamOption } from './ParamOption';
import { parseDuration } from './parseDuration';
import { strList } from './strList';

const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');

function normalizeOptions(raw: unknown): ParamOption[] {
    const out: ParamOption[] = [];
    const seen = new Set<string>();
    for (const o of Array.isArray(raw) ? raw : []) {
        const value = (typeof o === 'string' ? o : isObj(o) && (typeof o.value === 'string' || typeof o.value === 'number') ? String(o.value) : '').trim().slice(0, PARAM_LIMITS.label);
        if (!value || seen.has(value)) continue;
        seen.add(value);
        const label = isObj(o) && typeof o.label === 'string' && o.label.trim() ? o.label.trim().slice(0, PARAM_LIMITS.label) : value;
        out.push({ value, label });
        if (out.length >= PARAM_LIMITS.options) break;
    }
    return out;
}

/** One definition, or null when it is unusable (bad id, unknown type, a choice with no options). */
export function normalizeParam(raw: unknown): Param | null {
    if (!isObj(raw) || typeof raw.id !== 'string' || !PARAM_ID.test(raw.id) || !(PARAM_TYPES as readonly unknown[]).includes(raw.type)) return null;
    const type = raw.type as Param['type'];
    const label = str(raw.label, 200).trim().slice(0, PARAM_LIMITS.label) || raw.id;
    const base = { id: raw.id, label, type };
    let p: Param;
    switch (type) {
        case 'text':
            p = { ...base, default: str(raw.default, PARAM_LIMITS.text) };
            break;
        case 'number': {
            const min = num(raw.min, 0, -1e9, 1e9);
            const max = Math.max(min, num(raw.max, 1000, -1e9, 1e9));
            p = { ...base, default: num(raw.default, Math.min(Math.max(0, min), max), min, max), min, max, step: num(raw.step, 1, 0.001, 1e6), unit: str(raw.unit, 12).trim() };
            break;
        }
        case 'duration': {
            const min = num(raw.min, 0, 0, PARAM_LIMITS.duration);
            const max = Math.max(min, num(raw.max, 86400, 0, PARAM_LIMITS.duration));
            const d = parseDuration(raw.default);
            p = { ...base, default: num(d === null ? 0 : d, 0, min, max), min, max };
            break;
        }
        case 'choice': {
            const options = normalizeOptions(raw.options);
            if (!options.length) return null;
            p = { ...base, default: options.some((o) => o.value === raw.default) ? (raw.default as string) : options[0].value, options };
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
