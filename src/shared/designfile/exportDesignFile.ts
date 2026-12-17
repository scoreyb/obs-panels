// The .obspanel design file: one design plus sample content, as JSON.
//   { format: 'obs-panels/design', version: 4, name, design, sampleContent }
// Version 4 adds design.params and sampleContent.params; version 3 files are still read. Group files (version 5, see
// exportGroupFile) add design.layout.attach; design files stay at version 4.
// Everything coming in is passed through the same normalisers as saved state (SVG guard included).

import type { Design } from '../design/Design';
import type { PanelContent } from '../model/PanelContent';
import { DESIGN_FORMAT } from './DESIGN_FORMAT';

export function exportDesignFile({ name, design, sampleContent }: { name?: string; design: Design; sampleContent?: Partial<PanelContent> | null }): string {
    return JSON.stringify({ format: DESIGN_FORMAT, version: 4, name: name || 'Untitled design', design, sampleContent: sampleContent || {} }, null, 2);
}
