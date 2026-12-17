import type { TemplateToken } from './TemplateToken';

/** A piece of a parsed template: plain text, or a placeholder token (with its source text in `raw`). */
export interface TemplatePart {
    text?: string;
    token?: TemplateToken;
    raw?: string;
}
