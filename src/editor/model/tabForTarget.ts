import type { InspectorTab } from '../InspectorTab';
import type { ToolbarTarget } from '../ToolbarTarget';

/** The inspector tab that goes with what the toolbar styles: Style for the panel, Text for a text layer. */
export function tabForTarget(target: ToolbarTarget): InspectorTab {
    return target === 'panel' ? 'style' : 'text';
}
