import { normalizeParamValue } from '../shared/params/normalizeParamValue';
import { renderTemplate } from '../shared/template/renderTemplate';
import type { ToolConfig } from './ToolConfig';
import type { ToolModule } from './ToolModule';
import type { ToolSettings } from './ToolSettings';

const TRUE_WORDS = ['true', 'yes', 'on', '1'];

/** Settings ready for create(): templates filled from `lookup` (a name -> value function), then read as their type. */
export function resolveToolConfig(mod: ToolModule, config: ToolConfig | Record<string, unknown>, lookup: (name: string) => unknown): ToolSettings {
    const out: ToolSettings = {};
    for (const s of mod.settings) {
        const v = config[s.id] === undefined ? s.default : config[s.id];
        if (s.type === 'text') out[s.id] = renderTemplate(String(v), lookup);
        else if (s.type === 'list') out[s.id] = (Array.isArray(v) ? v : []).map((x) => renderTemplate(x, lookup));
        else if (typeof v === 'string') {
            const r = renderTemplate(v, lookup);
            out[s.id] = s.type === 'toggle' ? TRUE_WORDS.includes(r.trim().toLowerCase()) : normalizeParamValue(s, r);
        } else out[s.id] = normalizeParamValue(s, v);
    }
    return out;
}
