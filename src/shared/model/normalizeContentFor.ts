import type { Design } from '../design/Design';
import { pruneParamValues } from '../params/pruneParamValues';
import type { PanelContent } from './PanelContent';
import { normalizeContent } from './normalizeContent';

/** normalizeContent() plus the design's view of content.params: typed, clamped, only declared ids. */
export function normalizeContentFor(design: Pick<Design, 'params'> | null | undefined, raw?: unknown): PanelContent {
    const c = normalizeContent(raw);
    c.params = pruneParamValues(design && design.params, c.params);
    return c;
}
