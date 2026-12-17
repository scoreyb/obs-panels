import { parseTemplate } from './parseTemplate';
import type { TemplatePart } from './TemplatePart';

/**
 * Rewrite {old} and {old.x} tokens to {next} and {next.x} (a field or tool was renamed). Text without such a token
 * comes back unchanged.
 */
export function renameTemplateToken(str: string, old: string, next: string): string {
    const parts = parseTemplate(str);
    const hit = (p: TemplatePart) => p.token && (p.token.name === old || p.token.name.startsWith(old + '.'));
    if (!parts.some(hit)) return str;
    return parts.map((p) => {
        if (p.text !== undefined) return p.text.replace(/[{}]/g, (c) => c + c);
        if (!hit(p)) return p.raw;
        return `{${next}${p.token!.name.slice(old.length)}${p.token!.format ? '|' + p.token!.format : ''}}`;
    }).join('');
}
