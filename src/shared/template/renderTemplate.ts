import type { FormattedValue } from './FormattedValue';
import type { TemplateLookup } from './TemplateLookup';
import { formatValue } from './formatValue';
import { parseTemplate } from './parseTemplate';

function lookupValue(lookup: TemplateLookup, name: string): unknown {
    if (typeof lookup === 'function') return lookup(name);
    if (lookup instanceof Map) return lookup.get(name);
    return lookup && Object.prototype.hasOwnProperty.call(lookup, name) ? lookup[name] : undefined;
}

/** Fill a template. `lookup` is a function, Map or plain object from name to value; unknown names give ''. */
export function renderTemplate(str: unknown, lookup?: TemplateLookup): string {
    let out = '';
    for (const p of parseTemplate(str)) {
        if (p.text !== undefined) {
            out += p.text;
            continue;
        }
        const token = p.token!;
        let v = lookupValue(lookup, token.name);
        let format = token.format;
        if (v && typeof v === 'object' && (v as FormattedValue).__fmt === true) {
            const f = v as FormattedValue;
            if (format === 'value' && f.raw !== undefined) {
                v = f.raw;
                format = '';
            } else {
                if (!format) format = f.format;
                v = f.value;
            }
        }
        out += formatValue(v, format);
    }
    return out;
}
