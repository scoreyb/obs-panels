import type { ToolbarTarget } from '../ToolbarTarget';

/** A click on a layer of the stage: it selects that layer, and clicking the one already selected deselects it. */
export function nextSelection(current: ToolbarTarget | null, clicked: ToolbarTarget): ToolbarTarget | null {
    return current === clicked ? null : clicked;
}
