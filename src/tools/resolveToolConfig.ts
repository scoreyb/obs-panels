import { normalizeParamValue } from '../shared/params/normalizeParamValue';
import { renderTemplate } from '../shared/template/renderTemplate';
import type { ToolConfig } from './ToolConfig';
import type { ToolModule } from './ToolModule';
import type { ToolSettings } from './ToolSettings';

const TRUE_WORDS = ['true', 'yes', 'on', '1'];

const WHOLE = /^\{([a-z][a-z0-9_]*)\}$/;

/** The field a setting's value is exactly `{field}` for (a list may be that one line), or null. */
function wholeRef(v: unknown): string | null {
    const s = typeof v === 'string' ? v : Array.isArray(v) && v.length === 1 && typeof v[0] === 'string' ? v[0] : null;
    return s === null ? null : (WHOLE.exec(s.trim())?.[1] ?? null);
}

/**
 * Settings ready for create(): templates filled from `lookup` (a name -> value function), then read as their type. A value that is
 * exactly `{field}` takes the field's plain value (`raw`), so a list, a duration or a toggle can come from a field of its type.
 */
export function resolveToolConfig(mod: ToolModule, config: ToolConfig | Record<string, unknown>, lookup: (name: string) => unknown, raw?: (name: string) => unknown): ToolSettings {
    const out: ToolSettings = {};
    for (const s of mod.settings) {
        const v = config[s.id] === undefined ? s.default : config[s.id];
        const ref = raw && s.type !== 'text' ? wholeRef(v) : null;
        if (ref !== null && raw!(ref) !== undefined) {
            out[s.id] = normalizeParamValue(s, raw!(ref));
            continue;
        }
        if (s.type === 'text') out[s.id] = renderTemplate(String(v), lookup);
        else if (s.type === 'list') out[s.id] = (Array.isArray(v) ? v : typeof v === 'string' ? [v] : []).map((x) => renderTemplate(x, lookup));
        else if (typeof v === 'string') {
            const r = renderTemplate(v, lookup);
            out[s.id] = s.type === 'toggle' ? TRUE_WORDS.includes(r.trim().toLowerCase()) : normalizeParamValue(s, r);
        } else out[s.id] = normalizeParamValue(s, v);
    }
    return out;
}
