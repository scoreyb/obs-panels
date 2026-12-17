import { PARAM_ID } from '../shared/params/PARAM_ID';
import { normalizeParamValue } from '../shared/params/normalizeParamValue';
import { hasTokens } from '../shared/template/hasTokens';
import { isObj } from '../shared/validate/isObj';
import type { ToolConfig } from './ToolConfig';
import { getTool } from './getTool';

const TEMPLATABLE = ['number', 'duration', 'choice', 'toggle', 'colour', 'list'];

/** One tool config: known kind, valid id not in `taken`, every setting valid for its type (or a template). */
export function normalizeTool(raw: unknown, taken: Set<string> = new Set()): ToolConfig | null {
    if (!isObj(raw) || typeof raw.id !== 'string' || !PARAM_ID.test(raw.id) || taken.has(raw.id)) return null;
    const mod = getTool(raw.kind);
    if (!mod) return null;
    const out: ToolConfig = { id: raw.id, kind: mod.kind };
    for (const s of mod.settings) {
        const v = raw[s.id];
        out[s.id] = typeof v === 'string' && TEMPLATABLE.includes(s.type) && hasTokens(v) ? v.slice(0, 200) : normalizeParamValue(s, v);
    }
    const flagged = Array.isArray(raw.panelSettings) ? raw.panelSettings : [];
    out.panelSettings = mod.settings.map((s) => s.id).filter((id) => flagged.includes(id));
    return out;
}
