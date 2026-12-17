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

const NAME = /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)*$/;
const FORMAT = /^[A-Za-z0-9:.]{1,16}$/;
const MAX_NAME = 64;

/**
 * Split a template into parts: { text } and { token: { name, format }, raw }.
 * A `{` that does not start a well-formed token is plain text, so stray braces never throw.
 */
export function parseTemplate(str) {
    const s = typeof str === 'string' ? str : '';
    const parts = [];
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

/** The distinct { name, format } tokens used by a template, in order of first use. */
export function templateTokens(str) {
    const seen = new Set();
    const out = [];
    for (const p of parseTemplate(str)) {
        if (!p.token) continue;
        const key = p.token.name + '|' + p.token.format;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(p.token);
    }
    return out;
}

/** Names a template uses that are not in `known` (a Set, array or lookup function), without repeats. */
export function unknownTokens(str, known) {
    const has = known instanceof Set ? (n) => known.has(n) : Array.isArray(known) ? (n) => known.includes(n) : (n) => known(n) !== undefined;
    return [...new Set(templateTokens(str).map((t) => t.name))].filter((n) => !has(n));
}

export const hasTokens = (str) => parseTemplate(str).some((p) => p.token);

/**
 * Wrap a value with the format used when the template names none (e.g. a duration shows as mm:ss).
 * `raw` is what {name|value} gives instead (a choice shows its label but has a value).
 */
export const withFormat = (value, format, raw) => ({ __fmt: true, value, format, raw });

const pad = (n) => String(n).padStart(2, '0');

/** A whole number of seconds, rounded up so a countdown only shows 0 once it is over. */
const wholeSeconds = (v) => Math.max(0, Math.ceil(v - 1e-9));

export function formatDurationValue(seconds, format) {
    const t = wholeSeconds(seconds);
    const m = Math.floor(t / 60);
    switch (format) {
        case 'mm:ss':
            return `${pad(m)}:${pad(t % 60)}`;
        case 'hh:mm:ss':
            return `${pad(Math.floor(t / 3600))}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`;
        case 'm':
            return String(Math.ceil(t / 60));
        case 's':
            return String(t);
        default: // 'time': mm:ss, with hours once there are any
            return t >= 3600 ? `${Math.floor(t / 3600)}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}` : `${pad(m)}:${pad(t % 60)}`;
    }
}

const DURATION_FORMATS = ['mm:ss', 'hh:mm:ss', 'm', 's', 'time'];

/** Format one value. Unknown formats, or a format that does not suit the value, fall back to plain text. */
export function formatValue(value, format = '') {
    if (value === undefined || value === null) return '';
    if (typeof value === 'number') {
        if (!Number.isFinite(value)) return '';
        if (/^0(\.0{1,6})?$/.test(format)) return value.toFixed(format.length > 1 ? format.length - 2 : 0);
        if (DURATION_FORMATS.includes(format)) return formatDurationValue(value, format);
        if (format === 'upper' || format === 'lower') return formatValue(String(value), format);
        return String(Math.round(value * 1e6) / 1e6);
    }
    if (typeof value === 'boolean') return formatValue(value ? 'yes' : 'no', format);
    const s = Array.isArray(value) ? value.join(', ') : String(value);
    if (format === 'upper') return s.toUpperCase();
    if (format === 'lower') return s.toLowerCase();
    return s;
}

function lookupValue(lookup, name) {
    if (typeof lookup === 'function') return lookup(name);
    if (lookup instanceof Map) return lookup.get(name);
    return lookup && Object.prototype.hasOwnProperty.call(lookup, name) ? lookup[name] : undefined;
}

/** Fill a template. `lookup` is a function, Map or plain object from name to value; unknown names give ''. */
export function renderTemplate(str, lookup) {
    let out = '';
    for (const p of parseTemplate(str)) {
        if (p.text !== undefined) {
            out += p.text;
            continue;
        }
        let v = lookupValue(lookup, p.token.name);
        let format = p.token.format;
        if (v && typeof v === 'object' && v.__fmt === true) {
            if (format === 'value' && v.raw !== undefined) {
                v = v.raw;
                format = '';
            } else {
                if (!format) format = v.format;
                v = v.value;
            }
        }
        out += formatValue(v, format);
    }
    return out;
}

/**
 * Rewrite {old} and {old.x} tokens to {next} and {next.x} (a field or tool was renamed). Text without such a token
 * comes back unchanged.
 */
export function renameTemplateToken(str, old, next) {
    const parts = parseTemplate(str);
    const hit = (p) => p.token && (p.token.name === old || p.token.name.startsWith(old + '.'));
    if (!parts.some(hit)) return str;
    return parts.map((p) => {
        if (p.text !== undefined) return p.text.replace(/[{}]/g, (c) => c + c);
        if (!hit(p)) return p.raw;
        return `{${next}${p.token.name.slice(old.length)}${p.token.format ? '|' + p.token.format : ''}}`;
    }).join('');
}
