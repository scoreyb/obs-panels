import type { Design } from '../design/Design';
import { pruneToolSettings } from '../../tools/pruneToolSettings';
import { pruneParamValues } from '../params/pruneParamValues';
import type { PanelContent } from './PanelContent';
import { normalizeContent } from './normalizeContent';

/** normalizeContent() plus the design's view of content.params: typed, clamped, only declared ids. */
export function normalizeContentFor(design: Pick<Design, 'params' | 'tools'> | null | undefined, raw?: unknown): PanelContent {
    const c = normalizeContent(raw);
    c.params = pruneParamValues(design && design.params, c.params);
    c.toolSettings = pruneToolSettings(design && design.tools, c.toolSettings);
    return c;
}
