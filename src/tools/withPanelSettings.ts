import type { ToolConfig } from './ToolConfig';
import type { ToolSettingValues } from './ToolSettingValues';

/** The tool as this panel runs it: the settings the design leaves to the panel take the panel's own value where it has one. */
export function withPanelSettings(cfg: ToolConfig, content?: { toolSettings?: ToolSettingValues } | null): ToolConfig {
    const mine = content?.toolSettings?.[cfg.id];
    const flagged = cfg.panelSettings;
    if (!mine || !Array.isArray(flagged)) return cfg;
    const out: ToolConfig = { ...cfg };
    for (const k of flagged) if (typeof k === 'string' && Object.hasOwn(mine, k)) out[k] = mine[k];
    return out;
}
