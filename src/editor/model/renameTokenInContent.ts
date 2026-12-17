import type { PanelContent } from '../../shared/model/PanelContent';
import { renameTemplateToken } from '../../shared/template/renameTemplateToken';

/** A field or tool was renamed: rewrite its {tokens} in the title, subtitle and lines. Mutates the content. */
export function renameTokenInContent(content: PanelContent, old: string, next: string): void {
    for (const key of ['title', 'subtitle', 'body'] as const) content[key] = renameTemplateToken(content[key], old, next);
}
