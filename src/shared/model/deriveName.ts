import type { Design } from '../design/Design';
import { PRESETS } from '../presets/PRESETS';
import type { PanelContent } from './PanelContent';

/** A readable default name: "<preset> · <title>". */
export function deriveName(design: Pick<Design, 'presetId'>, content: Partial<PanelContent>): string {
    const preset = PRESETS.find((p) => p.id === design.presetId);
    const what = content.title || content.label || content.subtitle || (content.tickerEntries && content.tickerEntries.find((e) => e.enabled && e.text)?.text) || (content.tickerItems && content.tickerItems[0]) || '';
    return `${preset ? preset.name : 'Custom'}${what ? ' · ' + what : ''}`.slice(0, 100);
}
