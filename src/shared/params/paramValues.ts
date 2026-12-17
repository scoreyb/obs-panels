import { isObj } from '../validate/isObj';
import type { Panel } from '../model/Panel';
import type { Param } from './Param';
import type { ParamValueMap } from './ParamValueMap';
import { normalizeParamValue } from './normalizeParamValue';

/** Every declared parameter with its value: the panel's own where set, otherwise the design's default. */
export function paramValues(design: { params?: Param[] } | null | undefined, panel?: { content?: Partial<Panel['content']> } | null): ParamValueMap {
    const stored = panel && panel.content && panel.content.params;
    const out: ParamValueMap = {};
    for (const p of (design && design.params) || []) {
        const v = isObj(stored) && Object.hasOwn(stored, p.id) ? normalizeParamValue(p, stored[p.id]) : p.default;
        out[p.id] = Array.isArray(v) ? [...v] : v;
    }
    return out;
}
