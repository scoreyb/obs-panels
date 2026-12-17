// Pure-string guard for user supplied SVG markup. No DOM, so it can run in node (tests) and when
// normalising state. It rebuilds the markup from tokens and drops anything dangerous: scripts,
// foreignObject, event handler attributes, external references, unsafe style values.
// The view applies a second, DOMParser based allow-list pass (src/view/svg/sanitizeSvg.ts) before rendering.

const MAX_SVG_LENGTH = 60000;

const BLOCKED_ELEMENTS = new Set([
    'script', 'foreignobject', 'iframe', 'object', 'embed', 'style', 'audio', 'video', 'canvas', 'link', 'meta', 'base', 'html', 'body', 'head',
]);
const VOID_LIKE = new Set(['link', 'meta', 'base']);

const TAG_RE = /<(\/?)([a-zA-Z][\w:.-]*)((?:\s+[^\s=>\/"']+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?|\s*\/(?!>))*)\s*(\/?)>/g;
const ATTR_RE = /([^\s=>\/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g;

const UNSAFE_VALUE = /javascript:|vbscript:|data:text|data:application|<\s*script/i;
const UNSAFE_STYLE = /url\s*\(\s*(?!['"]?#)|expression|@import|javascript:|behavior|-moz-binding|[\\&]/i;

/** Is this attribute value a safe link target? Only in-document references (and tiny image data URLs on <image>). */
function safeHref(value: string, tag: string) {
    const v = value.trim();
    if (v.startsWith('#')) return true;
    return tag === 'image' && /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(v);
}

function cleanAttrs(tag: string, raw: string): string {
    const out: string[] = [];
    for (const m of raw.matchAll(ATTR_RE)) {
        const name = m[1].toLowerCase();
        const value = m[2] ?? m[3] ?? m[4] ?? '';
        if (name.startsWith('on')) continue;
        if (name === 'href' || name === 'xlink:href' || name === 'src') {
            if (!safeHref(value, tag)) continue;
        } else if (name === 'style') {
            if (UNSAFE_STYLE.test(value)) continue;
        } else if (name === 'attributename') {
            if (/^(on|href|xlink:href|src)/i.test(value.trim())) continue;
        }
        if (UNSAFE_VALUE.test(value)) continue;
        out.push(`${m[1]}="${value.replace(/"/g, '&quot;')}"`);
    }
    return out.length ? ' ' + out.join(' ') : '';
}

/**
 * Returns sanitised SVG markup, or '' when the input is not (or is too large to be) an SVG fragment.
 */
export function guardSvg(input: unknown): string {
    if (typeof input !== 'string') return '';
    let s = input.trim();
    if (!s || s.length > MAX_SVG_LENGTH) return '';
    s = s
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<\?[\s\S]*?\?>/g, '')
        .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
        .replace(/<![^>]*>/g, '');

    let out = '';
    let last = 0;
    let skip: string | null = null; // name of a blocked element whose content is being skipped
    let skipDepth = 0;
    for (const m of s.matchAll(TAG_RE)) {
        const [whole, closing, rawName, rawAttrs, selfClose] = m;
        const name = rawName.toLowerCase();
        const text = s.slice(last, m.index);
        last = (m.index as number) + whole.length;
        if (skip) {
            if (name === skip) {
                if (closing) skipDepth--;
                else if (!selfClose) skipDepth++;
                if (skipDepth <= 0) skip = null;
            }
            continue;
        }
        out += text.replace(/</g, '&lt;');
        if (BLOCKED_ELEMENTS.has(name)) {
            if (!closing && !selfClose && !VOID_LIKE.has(name)) {
                skip = name;
                skipDepth = 1;
            }
            continue;
        }
        if (closing) out += `</${rawName}>`;
        else out += `<${rawName}${cleanAttrs(name, rawAttrs)}${selfClose ? '/' : ''}>`;
    }
    if (!skip) out += s.slice(last).replace(/</g, '&lt;');
    out = out.trim();
    return /^<svg[\s>]/i.test(out) && /<\/svg>\s*$|\/>\s*$/i.test(out) ? out : '';
}
