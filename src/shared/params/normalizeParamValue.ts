import { colourOr } from '../validate/colourOr';
import { num } from '../validate/num';
import { PARAM_LIMITS } from './PARAM_LIMITS';
import type { Param } from './Param';
import type { ParamValue } from './ParamValue';
import { parseDuration } from './parseDuration';
import { strList } from './strList';

/** A value for this parameter: the given one when valid for its type (clamped, trimmed), otherwise its default. */
export function normalizeParamValue(param: Param, value: unknown): ParamValue {
    switch (param.type) {
        case 'text':
            return typeof value === 'string' ? value.slice(0, PARAM_LIMITS.text) : typeof value === 'number' && Number.isFinite(value) ? String(value) : param.default;
        case 'number': {
            const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
            return typeof n === 'number' && Number.isFinite(n) ? num(n, param.default as number, param.min as number, param.max as number) : param.default;
        }
        case 'duration': {
            const d = parseDuration(value);
            return d === null ? param.default : num(d, param.default as number, param.min as number, param.max as number);
        }
        case 'choice':
            return (param.options || []).some((o) => o.value === value) ? (value as string) : param.default;
        case 'toggle':
            return typeof value === 'boolean' ? value : param.default;
        case 'list':
            return Array.isArray(value) ? strList(value) : param.default;
        default:
            return colourOr(value, param.default as string);
    }
}
