import type { Panel } from '../../shared/model/Panel';

/** Whether a look in the dock's picker is the one the panel uses (by its design reference; a panel without one matches a preset it equals). */
export function lookPressed(panel: Pick<Panel, 'designRef' | 'design'>, kind: 'preset' | 'custom', id: string): boolean {
    if (panel.designRef) return panel.designRef.kind === kind && panel.designRef.id === id;
    return kind === 'preset' && panel.design.presetId === id;
}
