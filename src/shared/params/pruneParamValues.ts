import type { Param } from './Param';
import type { ParamValueMap } from './ParamValueMap';
import { normalizeParamValue } from './normalizeParamValue';
import { sanitizeParamValues } from './sanitizeParamValues';

/** Stored values for the parameters the design declares (typed, clamped); anything else is dropped. */
export function pruneParamValues(params: Param[] | null | undefined, raw: unknown): ParamValueMap {
    const have = sanitizeParamValues(raw);
    const out: ParamValueMap = {};
    for (const p of params || []) if (Object.hasOwn(have, p.id)) out[p.id] = normalizeParamValue(p, have[p.id]);
    return out;
}
