// The preset library: nine complete looks (design + sample content). Sizes are in px at 1920x1080.

import { BASE_DESIGN, mergeDesign, normalizeDesign } from './design.js';

const NEON_SVG =
    '<svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="4" y="4" width="312" height="112" rx="18" fill="#120a24" stroke="#a78bfa" stroke-width="3" stroke-dasharray="70 10" class="a-dash"/>' +
    '<rect x="4" y="4" width="312" height="112" rx="18" fill="none" stroke="#e879f9" stroke-width="8" opacity=".25" class="a-glow"/>' +
    '</svg>';

const TEXTURE_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="160" viewBox="0 0 400 160">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#475569"/><stop offset="1" stop-color="#1e293b"/></linearGradient>' +
    '<pattern id="p" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="16" fill="#ffffff" opacity=".07"/></pattern></defs>' +
    '<rect width="400" height="160" fill="url(#g)"/><rect width="400" height="160" fill="url(#p)"/></svg>';
const TEXTURE = 'data:image/svg+xml,' + encodeURIComponent(TEXTURE_SVG);

const NO_BORDER = { border: { width: 0, sides: 'none' } };
const content = (c) => ({ title: '', subtitle: '', body: '', items: [], tickerItems: [], label: '', logo: '', image: '', ...c });

const raw = [
    {
        id: 'classic',
        name: 'Classic',
        description: 'Solid · left border · slide',
        design: {},
        sampleContent: content({ title: 'Alex Rivera', subtitle: 'Host · The Weekly Build' }),
    },
    {
        id: 'classic-outline',
        name: 'Classic outline',
        description: 'Rounded 56 · bottom centre · fade',
        design: {
            layout: { anchor: 'bottom-center', offsetX: 0, offsetY: -54, align: 'center', paddingX: 96, paddingY: 40 },
            shape: { radius: 56, border: { width: 8, colour: '#5eead4', sides: 'all' }, shadow: false },
            background: { colour: '#0c0e12', opacity: 82 },
            type: { titleSize: 76, titleWeight: 600, titleColour: '#ffffff', subtitleSize: 46, subtitleColour: '#a7f3e6' },
            accent: '#5eead4',
            animation: { in: 'fade', duration: 500 },
        },
        sampleContent: content({ title: 'Sam Okafor', subtitle: 'Guest · Rust tooling' }),
    },
    {
        id: 'ribbon',
        name: 'Ribbon',
        description: 'SVG shape · wipe from left',
        design: {
            layout: { anchor: 'bottom-left', safeMargin: 0, offsetX: 0, offsetY: -130, width: 66, height: 296, paddingX: 115, paddingY: 0 },
            shape: { radius: 0, ...NO_BORDER, shadow: false, clip: 'ribbon' },
            background: { type: 'svg', colour: '#4f46e5' },
            type: { titleSize: 76, titleWeight: 700, titleColour: '#ffffff', letterSpacing: 0.03, uppercase: true, subtitleSize: 42, subtitleWeight: 600, subtitleColour: '#1a1406', subtitleSpacing: 0.06, subtitleUppercase: true },
            accent: '#f5b947',
            animation: { in: 'wipe', duration: 700 },
        },
        sampleContent: content({ title: 'Sam Okafor', subtitle: 'Guest · Rust tooling' }),
    },
    {
        id: 'glass',
        name: 'Glass',
        description: 'Blur · rounded 60 · top right',
        design: {
            layout: { anchor: 'top-right', offsetX: -19, offsetY: 76, width: 38, paddingX: 64, paddingY: 56 },
            shape: { radius: 60, border: { width: 4, colour: 'rgba(255,255,255,.3)', sides: 'all' }, shadow: false },
            background: { type: 'glass', colour: '#ffffff', opacity: 14 },
            type: { titleFont: 'serif', titleSize: 88, titleWeight: 400, titleItalic: true, titleColour: '#ffffff', subtitleSize: 46, subtitleColour: '#f1f5f9' },
            accent: '#ffffff',
            animation: { in: 'rise', duration: 700 },
        },
        sampleContent: content({ title: 'Up next', body: '14:00 · Setting up the build\n14:30 · Q&A\n15:00 · Wrap-up' }),
    },
    {
        id: 'neon',
        name: 'Neon loop',
        description: 'Animated SVG · centre · zoom',
        design: {
            layout: { anchor: 'center', offsetX: 0, offsetY: 0, width: 70, height: 504, align: 'center', paddingX: 60, paddingY: 40 },
            shape: { radius: 0, ...NO_BORDER, shadow: false },
            background: { type: 'animated-svg', colour: '#120a24', svg: NEON_SVG },
            type: { titleSize: 104, titleWeight: 700, titleColour: '#f5f3ff', letterSpacing: 0.04, subtitleSize: 48, subtitleColour: '#d8b4fe' },
            accent: '#a78bfa',
            animation: { in: 'zoom', duration: 700, loop: true },
        },
        sampleContent: content({ title: 'STARTING SOON', subtitle: 'Grab a drink, we go live shortly' }),
    },
    {
        id: 'ticker',
        name: 'Ticker',
        description: 'Full width · bottom edge · scroll',
        design: {
            layout: { kind: 'ticker', anchor: 'bottom-left', safeMargin: 0, offsetX: 0, offsetY: 0, width: 100, height: 136, paddingX: 0, paddingY: 0 },
            shape: { radius: 0, ...NO_BORDER, shadow: false },
            background: { colour: '#111318' },
            type: { titleFont: 'condensed', titleSize: 80, titleWeight: 400, titleColour: '#ffffff', letterSpacing: 0.06, subtitleSize: 52, subtitleColour: '#e8eaef' },
            accent: '#d93636',
            animation: { in: 'slide', duration: 600, loop: true },
        },
        sampleContent: content({ label: 'LIVE', tickerItems: ['New release notes are up in the channel', 'Questions? Drop them in chat with #ask'] }),
    },
    {
        id: 'badge',
        name: 'Badge',
        description: 'Circle · rotating text · pop',
        design: {
            layout: { kind: 'badge', anchor: 'top-right', offsetX: 0, offsetY: 22, width: 24, align: 'center', paddingX: 0, paddingY: 0 },
            shape: { radius: 0, ...NO_BORDER, shadow: false },
            background: { type: 'svg', colour: '#3ddc84', colour2: '#0b2a18' },
            type: { titleSize: 44, titleWeight: 700, titleColour: '#3ddc84', bodyFont: 'mono' },
            accent: '#0b2a18',
            animation: { in: 'pop', duration: 700, easing: 'spring', loop: true },
        },
        sampleContent: content({ title: '[LOGO]', label: 'SPONSORED BY' }),
    },
    {
        id: 'blob',
        name: 'Blob card',
        description: 'Morphing SVG · bottom left',
        design: {
            layout: { anchor: 'bottom-left', offsetX: 0, offsetY: -32, width: 58, height: 446, valign: 'bottom', paddingX: 115, paddingY: 87 },
            shape: { radius: 0, ...NO_BORDER, shadow: false, clip: 'blob' },
            background: { type: 'svg', colour: '#fb923c' },
            type: { titleFont: 'serif', titleSize: 104, titleWeight: 400, titleColour: '#2a1206', subtitleSize: 48, subtitleWeight: 600, subtitleColour: '#3b1a08' },
            accent: '#fb923c',
            animation: { in: 'zoom', duration: 800, loop: true },
        },
        sampleContent: content({ title: 'Chapter two', subtitle: 'Setting up the build' }),
    },
    {
        id: 'texture',
        name: 'Texture',
        description: 'GIF / image · scrim · top left',
        design: {
            layout: { anchor: 'top-left', offsetX: 19, offsetY: 54, width: 52, height: 389, paddingX: 56, paddingY: 48 },
            shape: { radius: 48, ...NO_BORDER, shadow: true },
            background: { type: 'image', colour: '#334155', image: TEXTURE, scrim: true },
            type: { titleSize: 72, titleColour: '#ffffff', subtitleSize: 46, subtitleColour: '#e2e8f0' },
            accent: '#f5b947',
            animation: { in: 'wipe', duration: 700 },
        },
        sampleContent: content({ title: 'Now playing', subtitle: '[Track — Artist]' }),
    },
];

export const PRESETS = raw.map((p) => ({ ...p, design: normalizeDesign({ ...mergeDesign(BASE_DESIGN, p.design), presetId: p.id }) }));

/** Backdrops used behind a panel in thumbnails and the demo page (they stand in for a video scene). */
export const BACKDROPS = {
    neutral: 'linear-gradient(160deg, #3a4250, #1a1e26)',
    classic: 'linear-gradient(160deg, #3a4250, #1a1e26)',
    'classic-outline': 'linear-gradient(200deg, #2c3a3a, #121819)',
    ribbon: 'linear-gradient(170deg, #40384f, #1b1724)',
    glass: 'radial-gradient(circle at 20% 30%, #f97316 0, transparent 35%), radial-gradient(circle at 75% 65%, #0ea5e9 0, transparent 40%), #1b2230',
    neon: 'radial-gradient(circle at 50% 55%, #2e1065 0, #0b0614 70%)',
    ticker: 'linear-gradient(160deg, #353c47, #15181d)',
    badge: 'linear-gradient(200deg, #2f3b33, #141a16)',
    blob: 'linear-gradient(160deg, #4a3a33, #1e1714)',
    texture: 'linear-gradient(160deg, #2a3140, #12151b)',
};

export function getPreset(id) {
    return PRESETS.find((p) => p.id === id) || PRESETS[0];
}

/** Sample text used to preview a design that has no content of its own (saved designs, thumbnails). */
export const GENERIC_SAMPLE = {
    title: 'Alex Rivera', subtitle: 'Host · The Weekly Build', body: '14:00 · Setting up the build\n14:30 · Q&A', items: [],
    tickerItems: ['New release notes are up in the channel', 'Questions? Drop them in chat with #ask'], label: 'LIVE', logo: '', image: '', imageWidth: 400,
};

/** A throwaway panel object for rendering thumbnails of a design. */
export function samplePanel(design, content) {
    return { id: 'sample', name: '', display: false, autoHide: 0, design, content: { imageWidth: 400, ...(content || GENERIC_SAMPLE) } };
}

/**
 * Keep presetId only while a design still equals that preset (used after every edit).
 * Expects a normalised design; mutates and returns it.
 */
export function reconcilePresetId(design) {
    const p = PRESETS.find((x) => x.id === design.presetId);
    if (!p || JSON.stringify({ ...design, presetId: null }) !== JSON.stringify({ ...p.design, presetId: null })) design.presetId = null;
    return design;
}

const isEmpty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/**
 * Replace a panel's design with a preset's. The panel's own content is kept; content fields the preset
 * needs (a ticker's items, a badge label) are filled from the preset's sample only when they are empty.
 * Mutates and returns the panel.
 */
export function applyPreset(panel, id) {
    const preset = getPreset(id);
    return applyDesign(panel, preset.design, preset.sampleContent);
}

/** Like applyPreset, for any design (e.g. one from the user's library). */
export function applyDesign(panel, design, sample = GENERIC_SAMPLE) {
    panel.design = structuredClone(design);
    panel.content = panel.content || {};
    for (const [k, v] of Object.entries(sample)) {
        if (k === 'params') {
            // sample values fill in only the parameters the panel has no value for
            panel.content.params = { ...v, ...(panel.content.params || {}) };
            continue;
        }
        if (isEmpty(v)) continue;
        if (isEmpty(panel.content[k])) panel.content[k] = structuredClone(v);
    }
    return panel;
}
