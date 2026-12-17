import type { Panel } from '../../shared/model/Panel';
import { anchorLabel } from '../../shared/design/anchorLabel';
import { presetName } from './presetName';

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The small print under a card's name: look, placement, entrance. */
export function metaParts(panel: Panel): string[] {
    return [presetName(panel), anchorLabel(panel.design.layout.anchor), capitalise(panel.design.animation.in)];
}
