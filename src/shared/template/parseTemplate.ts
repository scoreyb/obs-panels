// Placeholders in panel text: {name} or {name|format}. Pure functions, no DOM.
//
//   {{ and }}   a literal { and }
//   {name}      the value called `name` (a design field, later also a tool value such as clock.remaining)
//   {name|fmt}  the same, formatted:  0 0.0 0.00   numbers with that many decimals
//                                     mm:ss hh:mm:ss m s time   durations (a number of seconds)
//                                     upper lower              text case
//
// The result is always a plain string: callers put it in with textContent, never innerHTML.
// Unknown names render as nothing (and templateTokens() lets an editor flag them).

import type { TemplatePart } from './TemplatePart';

const NAME = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)*$/;
// formats: letters, digits and the punctuation date patterns use (e.g. dd/mm/yyyy, h:mm AM/PM, "at" hh:mm)
const FORMAT = /^[A-Za-z0-9:.,\/\- "'\\]{1,40}$/;
const MAX_NAME = 64;

/**
 * Split a template into parts: { text } and { token: { name, format }, raw }.
 * A `{` that does not start a well-formed token is plain text, so stray braces never throw.
 */
export function parseTemplate(str: unknown): TemplatePart[] {
    const s = typeof str === 'string' ? str : '';
    const parts: TemplatePart[] = [];
    let text = '';
    const flush = () => {
        if (text) parts.push({ text });
        text = '';
    };
    for (let i = 0; i < s.length; ) {
        const ch = s[i];
        if (ch === '{' && s[i + 1] === '{') {
            text += '{';
            i += 2;
        } else if (ch === '}' && s[i + 1] === '}') {
            text += '}';
            i += 2;
        } else if (ch === '{') {
            const end = s.indexOf('}', i + 1);
            const body = end < 0 ? '' : s.slice(i + 1, end);
            const bar = body.indexOf('|');
            const name = (bar < 0 ? body : body.slice(0, bar)).trim();
            const format = bar < 0 ? '' : body.slice(bar + 1).trim();
            if (end >= 0 && name.length <= MAX_NAME && NAME.test(name) && (bar < 0 || FORMAT.test(format))) {
                flush();
                parts.push({ token: { name, format }, raw: s.slice(i, end + 1) });
                i = end + 1;
            } else {
                text += ch;
                i += 1;
            }
        } else {
            text += ch;
            i += 1;
        }
    }
    flush();
    return parts;
}
