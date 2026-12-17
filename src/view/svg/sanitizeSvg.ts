// DOM based allow-list sanitiser for custom SVG backgrounds. The string was already passed through
// guardSvg() when the design was normalised; this is the second, stricter pass right before rendering.
// Returns the cleaned artwork as plain data (and as markup), or null when the markup is unusable.

import { guardSvg } from '../../shared/svg/guardSvg';
import type { SanitizedSvg } from './SanitizedSvg';
import type { SvgNode } from './SvgNode';

const SVG_NS = 'http://www.w3.org/2000/svg';
const ALLOWED = new Set([
    'svg', 'g', 'defs', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'textpath', 'lineargradient', 'radialgradient', 'stop',
    'clippath', 'mask', 'pattern', 'symbol', 'use', 'image', 'title', 'desc', 'filter', 'fegaussianblur', 'feoffset', 'feblend', 'fecolormatrix', 'femerge', 'femergenode',
    'fecomposite', 'feflood', 'animate', 'animatetransform', 'set',
]);
const UNSAFE_STYLE = /url\s*\(\s*(?!['"]?#)|expression|@import|javascript:|behavior|-moz-binding|[\\&]/i;

function cleanElement(node: Element): void {
    for (const child of [...node.children]) {
        if (!ALLOWED.has(child.localName.toLowerCase()) || child.namespaceURI !== SVG_NS) {
            child.remove();
            continue;
        }
        for (const attr of [...child.attributes]) {
            const name = attr.name.toLowerCase();
            const value = attr.value.trim();
            let ok = !name.startsWith('on');
            if (name === 'href' || name === 'xlink:href' || name === 'src') {
                ok = value.startsWith('#') || (child.localName === 'image' && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(value));
            } else if (name === 'style') ok = !UNSAFE_STYLE.test(value);
            else if (name === 'attributename') ok = !/^(on|href|xlink:href|src)/i.test(value);
            if (/javascript:|vbscript:|data:text/i.test(value)) ok = false;
            if (!ok) child.removeAttribute(attr.name);
        }
        cleanElement(child);
    }
}

/** An element (already cleaned) as data. Namespace declarations are dropped: the elements are created in the SVG namespace. */
function toNode(el: Element): SvgNode {
    const attrs: Record<string, string> = {};
    for (const a of el.attributes) if (a.name !== 'xmlns' && !a.name.startsWith('xmlns:')) attrs[a.name] = a.value;
    const children: (SvgNode | string)[] = [];
    for (const c of el.childNodes) {
        if (c.nodeType === 1) children.push(toNode(c as Element));
        else if (c.nodeType === 3 || c.nodeType === 4) children.push(c.nodeValue || '');
    }
    return { tag: el.localName, attrs, children };
}

export function sanitizeSvg(markup: string): SanitizedSvg | null {
    const safe = guardSvg(markup);
    if (!safe) return null;
    let doc: Document;
    try {
        doc = new DOMParser().parseFromString(safe, 'image/svg+xml');
    } catch (e) {
        return null;
    }
    const root = doc.documentElement;
    if (!root || root.localName !== 'svg' || root.namespaceURI !== SVG_NS || doc.querySelector('parsererror')) return null;
    cleanElement(root);
    for (const attr of [...root.attributes]) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on') || name === 'href' || name === 'xlink:href' || (name === 'style' && UNSAFE_STYLE.test(attr.value))) root.removeAttribute(attr.name);
    }
    root.setAttribute('preserveAspectRatio', 'none');
    root.removeAttribute('width');
    root.removeAttribute('height');
    return { root: toNode(root), markup: new XMLSerializer().serializeToString(root) };
}
