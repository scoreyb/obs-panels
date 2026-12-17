import type { Panel } from '../../shared/model/Panel';
import { formatValue } from '../../shared/template/formatValue';
import { createToolset } from '../../tools/createToolset';
import type { ToolReadoutInfo } from './ToolReadoutInfo';
import { READOUT_KINDS } from './READOUT_KINDS';

const MAX_ITEM = 32;

/** The first countdown, count up, rotate or random tool's value, for a panel that is on air (null when it has none or is off air). */
export function toolReadout(panel: Panel, now = Date.now()): ToolReadoutInfo | null {
    const tool = panel.display ? panel.design.tools.find((t) => READOUT_KINDS.includes(t.kind)) : undefined;
    if (!tool) return null;
    const v = createToolset(panel.design, panel, { now: () => now, shownAt: typeof panel.shownAt === 'number' ? panel.shownAt : now }).values();
    if (tool.kind === 'countdown') return { kind: 'countdown', done: !!v[tool.id + '.done'], text: formatValue(v[tool.id + '.remaining'], 'time') };
    if (tool.kind === 'countup') return { kind: 'countup', done: false, text: formatValue(v[tool.id + '.elapsed'], 'time') };
    const item = String(v[tool.id + '.item'] ?? '').replace(/\s+/g, ' ').trim();
    if (!item) return null;
    return { kind: 'item', done: false, text: item.length > MAX_ITEM ? item.slice(0, MAX_ITEM - 1) + '…' : item };
}
