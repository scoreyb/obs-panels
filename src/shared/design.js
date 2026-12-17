// The "design" half of a panel: everything about how it looks, as opposed to what it says.
// Pure functions, no DOM. normalizeDesign() fills defaults, validates enums and clamps numbers.

import { guardSvg } from './svg.js';
import { colourOr, isObj, num } from './validate.js';
import { normalizeParams } from './params.js';
import { normalizeTools } from '../tools/index.js';

export { colourOr, num };

export const ANCHORS = ['top-left', 'top-center', 'top-right', 'middle-left', 'center', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right'];
export const LAYOUT_KINDS = ['box', 'ticker', 'badge', 'fullframe'];
export const ALIGNS = ['left', 'center', 'right'];
export const VALIGNS = ['top', 'middle', 'bottom'];
export const BORDER_SIDES = ['left', 'all', 'bottom', 'none'];
export const OVERFLOWS = ['auto', 'grow', 'shrink', 'clip', 'scroll'];
export const FITS = ['stretch', 'cover', 'contain', 'slice'];
export const CLIPS = ['none', 'ribbon', 'blob'];
export const BG_TYPES = ['solid', 'gradient', 'glass', 'image', 'svg', 'animated-svg', 'gif'];
export const ANIM_IN = ['slide', 'wipe', 'fade', 'pop', 'zoom', 'rise', 'none'];
export const ANIM_OUT = ['mirror', ...ANIM_IN];
export const EASINGS = ['expo-out', 'spring', 'linear', 'ease'];

/** Font stacks. Web fonts are used when installed on the machine, otherwise the system fallbacks apply. */
export const FONTS = {
    grotesk: { label: 'Grotesk', stack: "'Space Grotesk', 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif" },
    sans: { label: 'Sans', stack: "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" },
    serif: { label: 'Serif', stack: "'Instrument Serif', Georgia, 'Times New Roman', serif" },
    condensed: { label: 'Condensed', stack: "'Bebas Neue', Impact, 'Arial Narrow', Haettenschweiler, sans-serif" },
    mono: { label: 'Mono', stack: "'JetBrains Mono', ui-monospace, 'SF Mono', Consolas, 'Liberation Mono', monospace" },
};
export const FONT_IDS = Object.keys(FONTS);

export const FRAME = { width: 1920, height: 1080 };
/** Corner radius cap. Anything at or above half the panel's height draws fully rounded (pill) ends,
 * because the browser scales overlapping radii down to fit the box. */
export const MAX_RADIUS = 540;

/** How an image or custom SVG fills the box when nothing says otherwise. */
export const defaultFit = (type) => (type === 'image' || type === 'gif' ? 'cover' : 'stretch');
export const DEFAULT_SLICE = { top: 0, right: 20, bottom: 0, left: 10 };

/** Defaults: the Classic look. Presets override what differs. */
export const BASE_DESIGN = {
    presetId: null, // the preset this design started from; null once it is custom
    layout: { kind: 'box', anchor: 'bottom-left', offsetX: 19, offsetY: -54, width: 'auto', height: 0, safeMargin: 5, align: 'left', valign: 'middle', paddingX: 72, paddingY: 40, overflow: 'auto', minScale: 0.6, scrollSpeed: 60, maxHeight: 0 },
    shape: { radius: 12, corners: null, border: { width: 20, colour: '#f5b947', sides: 'left' }, shadow: true, clip: 'none' },
    background: { type: 'solid', colour: '#ffffff', colour2: '#1e293b', opacity: 100, angle: 135, image: '', svg: '', scrim: false },
    type: {
        titleFont: 'grotesk', bodyFont: 'sans', titleSize: 80, subtitleSize: 46, titleColour: '#111318', subtitleColour: '#4b5160',
        titleWeight: 700, subtitleWeight: 400, letterSpacing: 0, subtitleSpacing: 0, uppercase: false, subtitleUppercase: false, titleItalic: false, subtitleItalic: false,
    },
    accent: '#f5b947',
    animation: { in: 'slide', out: 'mirror', duration: 600, easing: 'expo-out', stagger: 80, loop: false, tickerSpeed: 120 },
    params: [], // settings the design declares beyond title/body; see params.js
    tools: [], // built-in tool instances (countdown, clock...); see tools/index.js
};

export const MAX_IMAGE_LENGTH = 12_000_000;

// ---- small validators ----
const oneOf = (v, list, def) => (list.includes(v) ? v : def);
const bool = (v, def) => (typeof v === 'boolean' ? v : def);

/** Image sources: data URLs of images, http(s) URLs or relative paths. Never javascript: and friends. */
export function imageOr(v, def = '') {
    if (typeof v !== 'string') return def;
    const s = v.trim();
    if (s.length > MAX_IMAGE_LENGTH) return def;
    if (/^data:image\/[a-z0-9.+-]+[;,]/i.test(s) || /^https?:\/\//i.test(s) || /^(?![a-z][a-z0-9+.-]*:)[^\s]*$/i.test(s)) return s;
    return def;
}

function normalizeSlice(raw) {
    const s = isObj(raw) ? raw : {};
    const D = DEFAULT_SLICE;
    return { top: num(s.top, D.top, 0, 49), right: num(s.right, D.right, 0, 49), bottom: num(s.bottom, D.bottom, 0, 49), left: num(s.left, D.left, 0, 49) };
}

export function normalizeDesign(raw) {
    const r = isObj(raw) ? raw : {};
    const B = BASE_DESIGN;
    const l = isObj(r.layout) ? r.layout : {};
    const s = isObj(r.shape) ? r.shape : {};
    const sb = isObj(s.border) ? s.border : {};
    const b = isObj(r.background) ? r.background : {};
    const t = isObj(r.type) ? r.type : {};
    const a = isObj(r.animation) ? r.animation : {};
    const params = normalizeParams(r.params);

    const corners = Array.isArray(s.corners) && s.corners.length === 4 && s.corners.every((x) => typeof x === 'number' && Number.isFinite(x)) ? s.corners.map((x) => num(x, 0, 0, MAX_RADIUS)) : null;

    return {
        presetId: typeof r.presetId === 'string' && /^[a-z0-9-]{1,40}$/.test(r.presetId) ? r.presetId : null,
        layout: {
            kind: oneOf(l.kind, LAYOUT_KINDS, B.layout.kind),
            anchor: oneOf(l.anchor, ANCHORS, B.layout.anchor),
            offsetX: num(l.offsetX, B.layout.offsetX, -1920, 1920),
            offsetY: num(l.offsetY, B.layout.offsetY, -1080, 1080),
            width: l.width === 'auto' ? 'auto' : typeof l.width === 'number' && Number.isFinite(l.width) ? num(l.width, 30, 5, 100) : B.layout.width,
            height: num(l.height, B.layout.height, 0, 1080),
            safeMargin: num(l.safeMargin, B.layout.safeMargin, 0, 25),
            align: oneOf(l.align, ALIGNS, B.layout.align),
            valign: oneOf(l.valign, VALIGNS, B.layout.valign),
            paddingX: num(l.paddingX, B.layout.paddingX, 0, 400),
            paddingY: num(l.paddingY, B.layout.paddingY, 0, 400),
            overflow: oneOf(l.overflow, OVERFLOWS, B.layout.overflow),
            minScale: Math.round(num(l.minScale, B.layout.minScale, 0.4, 1) * 100) / 100,
            scrollSpeed: num(l.scrollSpeed, B.layout.scrollSpeed, 10, 300),
            maxHeight: num(l.maxHeight, B.layout.maxHeight, 0, 1080),
        },
        shape: {
            radius: num(s.radius, B.shape.radius, 0, MAX_RADIUS),
            corners,
            border: {
                width: num(sb.width, B.shape.border.width, 0, 40),
                colour: colourOr(sb.colour, B.shape.border.colour),
                sides: oneOf(sb.sides, BORDER_SIDES, B.shape.border.sides),
            },
            shadow: bool(s.shadow, B.shape.shadow),
            clip: oneOf(s.clip, CLIPS, B.shape.clip),
        },
        background: {
            type: oneOf(b.type, BG_TYPES, B.background.type),
            colour: colourOr(b.colour, B.background.colour),
            colour2: colourOr(b.colour2, B.background.colour2),
            opacity: num(b.opacity, B.background.opacity, 0, 100),
            angle: num(b.angle, B.background.angle, 0, 360),
            image: imageOr(b.image),
            svg: guardSvg(b.svg),
            scrim: bool(b.scrim, B.background.scrim),
            fit: oneOf(b.fit, FITS, defaultFit(oneOf(b.type, BG_TYPES, B.background.type))),
            slice: normalizeSlice(b.slice),
        },
        type: {
            titleFont: oneOf(t.titleFont, FONT_IDS, B.type.titleFont),
            bodyFont: oneOf(t.bodyFont, FONT_IDS, B.type.bodyFont),
            titleSize: num(t.titleSize, B.type.titleSize, 8, 300),
            subtitleSize: num(t.subtitleSize, B.type.subtitleSize, 8, 200),
            titleColour: colourOr(t.titleColour, B.type.titleColour),
            subtitleColour: colourOr(t.subtitleColour, B.type.subtitleColour),
            titleWeight: num(t.titleWeight, B.type.titleWeight, 100, 900),
            subtitleWeight: num(t.subtitleWeight, B.type.subtitleWeight, 100, 900),
            letterSpacing: num(t.letterSpacing, B.type.letterSpacing, 0, 0.5),
            subtitleSpacing: num(t.subtitleSpacing, B.type.subtitleSpacing, 0, 0.5),
            uppercase: bool(t.uppercase, B.type.uppercase),
            subtitleUppercase: bool(t.subtitleUppercase, B.type.subtitleUppercase),
            titleItalic: bool(t.titleItalic, B.type.titleItalic),
            subtitleItalic: bool(t.subtitleItalic, B.type.subtitleItalic),
        },
        accent: colourOr(r.accent, B.accent),
        animation: {
            in: oneOf(a.in, ANIM_IN, B.animation.in),
            out: oneOf(a.out, ANIM_OUT, B.animation.out),
            duration: num(a.duration, B.animation.duration, 0, 5000),
            easing: oneOf(a.easing, EASINGS, B.animation.easing),
            stagger: num(a.stagger, B.animation.stagger, 0, 1000),
            loop: bool(a.loop, B.animation.loop),
            tickerSpeed: num(a.tickerSpeed, B.animation.tickerSpeed, 20, 600),
        },
        params,
        tools: normalizeTools(r.tools, params.map((p) => p.id)),
    };
}

/**
 * What "If text doesn't fit" does for a design. `auto` grows the box when its background can grow without
 * distortion (plain fills, the ribbon, sliced or covering artwork) and shrinks the text otherwise.
 */
export function resolveOverflow(design) {
    const mode = design.layout.overflow;
    if (mode !== 'auto') return mode;
    const { type, fit } = design.background;
    if (['svg', 'animated-svg'].includes(type) && design.shape.clip === 'ribbon') return 'grow'; // the ribbon's end is a fixed cap
    if (design.shape.clip === 'blob') return 'shrink';
    if (['solid', 'gradient', 'glass'].includes(type)) return 'grow';
    return fit === 'slice' || fit === 'cover' ? 'grow' : 'shrink';
}

/**
 * How tall a growing box may get, in px (Infinity: no limit). `layout.maxHeight` when set, otherwise twice the
 * designed `height`, otherwise unlimited. Past it the text shrinks, then is cut off.
 */
export function effectiveMaxHeight(layout) {
    if (layout.maxHeight > 0) return layout.maxHeight;
    return layout.height > 0 ? layout.height * 2 : Infinity;
}

/** Deep merge of plain objects/arrays-as-values; used to build presets from overrides. */
export function mergeDesign(base, over) {
    const out = structuredClone(base);
    for (const [k, v] of Object.entries(over || {})) {
        out[k] = isObj(v) && isObj(out[k]) ? mergeDesign(out[k], v) : v;
    }
    return out;
}

/** '#rrggbb' + opacity (0-100) -> CSS colour. Non-hex colours use color-mix. */
export function withAlpha(c, opacity) {
    if (opacity >= 100) return c;
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
    if (m) {
        let h = m[1];
        if (h.length === 3) h = [...h].map((x) => x + x).join('');
        const n = parseInt(h, 16);
        return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${opacity / 100})`;
    }
    return `color-mix(in srgb, ${c} ${opacity}%, transparent)`;
}

/**
 * Change a layout's anchor while keeping the panel at the same distance inside the frame edge.
 * Offsets are screen-direction (positive = right / down), so moving between opposite edges flips
 * the sign, and moving to or from the middle row/column resets that axis to 0.
 */
export function reanchor(layout, anchor) {
    const from = ANCHORS.indexOf(layout.anchor);
    const to = ANCHORS.indexOf(anchor);
    if (to < 0) return layout;
    const axis = (a, b, v) => (a === b ? v : a === 1 || b === 1 ? 0 : -v);
    const out = { ...layout, anchor };
    if (from >= 0) {
        out.offsetX = axis(from % 3, to % 3, layout.offsetX) || 0;
        out.offsetY = axis(Math.floor(from / 3), Math.floor(to / 3), layout.offsetY) || 0;
    }
    return out;
}
