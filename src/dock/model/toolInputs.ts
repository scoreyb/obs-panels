import type { Panel } from '../../shared/model/Panel';
import { templateLookup } from '../../shared/params/templateLookup';
import { paramValues } from '../../shared/params/paramValues';
import { getTool } from '../../tools/getTool';
import { resolveToolConfig } from '../../tools/resolveToolConfig';
import { withPanelSettings } from '../../tools/withPanelSettings';
import type { ParamValue } from '../../shared/params/ParamValue';
import type { ToolInput } from './ToolInput';

/** The tool settings a panel's design leaves to the dock, with the value each runs with now. */
export function toolInputs(panel: Panel): ToolInput[] {
    const raw = paramValues(panel.design, panel);
    const out: ToolInput[] = [];
    for (const t of panel.design.tools) {
        const mod = getTool(t.kind);
        const flagged = Array.isArray(t.panelSettings) ? t.panelSettings : [];
        if (!mod || !flagged.length) continue;
        const now = resolveToolConfig(mod, withPanelSettings(t, panel.content), templateLookup(panel.design, panel), (n) => raw[n]);
        for (const setting of mod.settings) if (flagged.includes(setting.id)) out.push({ toolId: t.id, tool: mod.label, setting, value: now[setting.id] as ParamValue });
    }
    return out;
}
