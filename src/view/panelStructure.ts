import type { Panel } from '../shared/model/Panel';

/**
 * What decides how a panel's boxes are built: its design and which text layers exist. Anything else about the content, like what
 * the title says or which entries a ticker has, is patched into the boxes in place, so a running entrance or ticker is not restarted
 * by an edit.
 */
export function panelStructure(panel: Panel): string {
    const c = panel.content;
    const ticker = panel.design.layout.kind === 'ticker';
    return JSON.stringify([
        // a ticker's speed applies from the moment it changes (see PanelTicker), so it does not rebuild the boxes
        ticker ? { ...panel.design, animation: { ...panel.design.animation, tickerSpeed: 0 } } : panel.design,
        !!c.title, !!c.subtitle, !!c.body, c.items.length, !!c.label, !!c.logo, !!c.image,
    ]);
}
