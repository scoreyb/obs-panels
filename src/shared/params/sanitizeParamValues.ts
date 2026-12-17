import { isObj } from '../validate/isObj';
import { MAX_PARAMS } from './MAX_PARAMS';
import { PARAM_ID } from './PARAM_ID';
import { PARAM_LIMITS } from './PARAM_LIMITS';
import type { ParamValueMap } from './ParamValueMap';
import { strList } from './strList';

/** What panel.content.params may hold before the design is known: id -> string | number | boolean | string[]. */
export function sanitizeParamValues(raw: unknown): ParamValueMap {
    const out: ParamValueMap = {};
    if (!isObj(raw)) return out;
    for (const [k, v] of Object.entries(raw)) {
        if (!PARAM_ID.test(k) || Object.keys(out).length >= MAX_PARAMS) continue;
        if (typeof v === 'string') out[k] = v.slice(0, PARAM_LIMITS.text);
        else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
        else if (typeof v === 'boolean') out[k] = v;
        else if (Array.isArray(v)) out[k] = strList(v);
    }
    return out;
}
