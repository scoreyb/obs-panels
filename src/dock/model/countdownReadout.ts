import type { CountdownStatus } from './CountdownStatus';
import type { Panel } from '../../shared/model/Panel';
import { formatValue } from '../../shared/template/formatValue';
import { createToolset } from '../../tools/createToolset';

/** The first countdown tool's time left, for a panel that is on air (null when it has none or is off air). */
export function countdownReadout(panel: Panel, now = Date.now()): CountdownStatus | null {
    const cd = panel.display && panel.design.tools.find((t) => t.kind === 'countdown');
    if (!cd) return null;
    const set = createToolset(panel.design, panel, { now: () => now, shownAt: typeof panel.shownAt === 'number' ? panel.shownAt : now });
    const v = set.values();
    return { done: !!v[cd.id + '.done'], left: formatValue(v[cd.id + '.remaining'], 'time') };
}
