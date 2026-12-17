import type { ToolModule } from './ToolModule';

/** The settings a newly added tool leaves to the dock: the content-like ones (a list of items, a countdown's length or target, a counter's start). */
export function defaultPanelSettings(mod: ToolModule): string[] {
    const content = (kind: string, id: string) => (mod.kind === 'countdown' && ['duration', 'start', 'target'].includes(id)) || (mod.kind === 'counter' && id === 'start') || (kind === 'list');
    return mod.settings.filter((s) => content(s.type, s.id)).map((s) => s.id);
}
