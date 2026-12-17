import type { Design } from '../../shared/design/Design';
import type { PanelContent } from '../../shared/model/PanelContent';
import type { InspectorTab } from '../InspectorTab';
import type { LayerKey } from './LayerKey';
import type { LayerRow } from './LayerRow';

/** The layers the rail lists for a draft (only those it has) and the inspector tab each one opens. */
export function layerRows(design: Design, c: PanelContent): LayerRow[] {
    const rows: [LayerKey, InspectorTab, unknown][] = [
        ['title', 'text', c.title || (design.layout.kind === 'badge' && 'Centre')],
        ['lines', 'text', c.subtitle || c.body || c.items.length],
        ['accent', 'shape', true],
        ['background', 'style', true],
        ['logo', 'layout', c.logo],
        ['ticker', 'motion', design.layout.kind === 'ticker'],
    ];
    return rows.filter((r) => r[2]).map(([key, tab]) => ({ key, tab }));
}
