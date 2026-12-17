import { normalizeParamValue } from '../shared/params/normalizeParamValue';
import type { ToolConfig } from './ToolConfig';
import type { ToolSettingValues } from './ToolSettingValues';
import { getTool } from './getTool';
import { sanitizeToolSettings } from './sanitizeToolSettings';

/**
 * A panel's own tool settings for the tools the design has: the design's setting types are typed and clamped, and settings this
 * build does not know of (a newer build's) are kept as they were. Values for tools the design does not have are dropped.
 */
export function pruneToolSettings(tools: ToolConfig[] | null | undefined, raw: unknown): ToolSettingValues {
    const have = sanitizeToolSettings(raw);
    const out: ToolSettingValues = {};
    for (const t of tools || []) {
        const mine = have[t.id];
        const mod = getTool(t.kind);
        if (!mine || !mod) continue;
        out[t.id] = Object.fromEntries(Object.entries(mine).map(([k, v]) => {
            const s = mod.settings.find((x) => x.id === k);
            return [k, s ? normalizeParamValue(s, v) : v];
        }));
    }
    return out;
}
