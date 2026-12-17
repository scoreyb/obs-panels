import { isObj } from '../validate/isObj';

/** Deep merge of plain objects/arrays-as-values; used to build presets from overrides. */
export function mergeDesign<T extends object>(base: T, over?: object | null): T {
    const out = structuredClone(base) as Record<string, unknown>;
    for (const [k, v] of Object.entries(over || {})) {
        const cur = out[k];
        out[k] = isObj(v) && isObj(cur) ? mergeDesign(cur, v) : v;
    }
    return out as T;
}
