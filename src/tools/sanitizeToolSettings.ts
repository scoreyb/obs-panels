import { MAX_PARAMS } from '../shared/params/MAX_PARAMS';
import { PARAM_ID } from '../shared/params/PARAM_ID';
import { sanitizeParamValues } from '../shared/params/sanitizeParamValues';
import { isObj } from '../shared/validate/isObj';
import { MAX_TOOLS } from './MAX_TOOLS';
import type { ToolSettingValues } from './ToolSettingValues';

/** What content.toolSettings may hold before the design is known: tool id -> setting name -> string | number | boolean | string[]. */
export function sanitizeToolSettings(raw: unknown): ToolSettingValues {
    const out: ToolSettingValues = {};
    if (!isObj(raw)) return out;
    for (const [id, values] of Object.entries(raw)) {
        if (!PARAM_ID.test(id) || Object.keys(out).length >= MAX_TOOLS || !isObj(values)) continue;
        const clean = sanitizeParamValues(values);
        if (Object.keys(clean).length <= MAX_PARAMS) out[id] = clean;
    }
    return out;
}
