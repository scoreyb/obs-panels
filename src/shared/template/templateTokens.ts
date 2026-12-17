import type { TemplateToken } from './TemplateToken';
import { parseTemplate } from './parseTemplate';

/** The distinct { name, format } tokens used by a template, in order of first use. */
export function templateTokens(str: unknown): TemplateToken[] {
    const seen = new Set<string>();
    const out: TemplateToken[] = [];
    for (const p of parseTemplate(str)) {
        if (!p.token) continue;
        const key = p.token.name + '|' + p.token.format;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(p.token);
    }
    return out;
}
