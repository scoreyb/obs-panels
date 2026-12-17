// Data model for panels and the shared state document. Pure functions, no DOM.

export const STORAGE_KEY = 'obsPanels.state.v1';

export const KINDS = {
    'lower-third': 'Lower third',
    text: 'Text block',
    bullets: 'Bullet list',
    image: 'Image',
};
export const POSITIONS = ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center'];
export const ANIMATIONS = ['slide', 'fade', 'zoom', 'none'];
export const WIDTHS = ['auto', 'wide', 'fixed'];

export function newId() {
    return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** Revisions are timestamps, bumped monotonically, so the most recent edit wins on either side. */
export function nextRev(prev) {
    return Math.max((prev || 0) + 1, Date.now());
}

export function emptyState() {
    return { rev: 0, cue: 0, panels: [] };
}

export function defaultPanel(kind = 'lower-third') {
    return {
        id: newId(),
        kind: kind in KINDS ? kind : 'lower-third',
        display: false,
        position: kind === 'text' || kind === 'bullets' ? 'top-right' : kind === 'image' ? 'top-left' : 'bottom-left',
        layout: { width: 'auto', widthPx: 600 },
        margins: { top: null, right: 50, bottom: 50, left: 50 },
        style: {
            background: '#000000',
            opacity: 85,
            border: { colour: '#00ff00', weight: 0 },
            padding: 12,
            radius: 0,
        },
        content: {
            logo: { display: false, source: '' },
            divider: { display: true, background: '#ff0000' },
            title: { display: true, text: 'Title', colour: '#ffffff', size: 48 },
            subtitle: { display: true, text: 'Subtitle', colour: '#ffffff', size: 24 },
            body: { text: 'Paragraph text', colour: '#ffffff', size: 28 },
            list: { items: ['First point', 'Second point'], colour: '#ffffff', size: 28 },
            image: { source: '', width: 400 },
        },
        animation: { in: 'slide', out: 'slide', duration: 500 },
        autoHide: 0,
    };
}

/** Fill in missing fields and coerce types, based on the defaults. Unknown fields are dropped. */
function mergeDefaults(defaults, raw) {
    if (Array.isArray(defaults)) {
        return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : defaults.slice();
    }
    if (defaults !== null && typeof defaults === 'object') {
        const src = raw !== null && typeof raw === 'object' ? raw : {};
        const out = {};
        for (const key of Object.keys(defaults)) {
            out[key] = mergeDefaults(defaults[key], src[key]);
        }
        return out;
    }
    if (defaults === null) {
        // nullable number (margins): null means "unset"
        return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
    }
    if (typeof defaults === 'number') {
        return typeof raw === 'number' && Number.isFinite(raw) ? raw : defaults;
    }
    return typeof raw === typeof defaults ? raw : defaults;
}

export function normalizePanel(raw) {
    const kind = raw && raw.kind in KINDS ? raw.kind : 'lower-third';
    const base = defaultPanel(kind);
    const panel = mergeDefaults(base, raw);
    // margins default to non-null numbers, but null is a legal saved value
    if (raw && raw.margins) {
        for (const side of ['top', 'right', 'bottom', 'left']) {
            const v = raw.margins[side];
            panel.margins[side] = typeof v === 'number' && Number.isFinite(v) ? v : v === null ? null : base.margins[side];
        }
    }
    if (!raw || typeof raw.id !== 'string' || !raw.id) panel.id = newId();
    if (!POSITIONS.includes(panel.position)) panel.position = base.position;
    if (!WIDTHS.includes(panel.layout.width)) panel.layout.width = 'auto';
    if (!ANIMATIONS.includes(panel.animation.in)) panel.animation.in = 'slide';
    if (!ANIMATIONS.includes(panel.animation.out)) panel.animation.out = 'slide';
    panel.autoHide = Math.max(0, panel.autoHide);
    panel.animation.duration = Math.min(5000, Math.max(0, panel.animation.duration));
    panel.style.opacity = Math.min(100, Math.max(0, panel.style.opacity));
    return panel;
}

export function normalizeState(raw) {
    if (!raw || typeof raw !== 'object') return emptyState();
    const seen = new Set();
    const panels = (Array.isArray(raw.panels) ? raw.panels : []).map(normalizePanel).filter((p) => {
        if (seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
    });
    return {
        rev: typeof raw.rev === 'number' && Number.isFinite(raw.rev) ? raw.rev : 0,
        cue: Number.isInteger(raw.cue) && raw.cue >= 0 ? raw.cue : 0,
        panels,
    };
}

export function exportJson(state) {
    return JSON.stringify({ app: 'obs-panels', version: 2, panels: state.panels }, null, 2);
}

/** Parse an exported document (or a bare array of panels). Throws on invalid JSON. */
export function parseImport(text) {
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : data && data.panels;
    if (!Array.isArray(list)) throw new Error('No panels found in the pasted JSON');
    // give imported panels fresh ids so that they can never collide with existing ones
    return list.map((p) => ({ ...normalizePanel(p), id: newId(), display: false }));
}

export function backgroundCss(style) {
    const hex = /^#([0-9a-f]{6})$/i.exec(style.background);
    if (!hex) return style.background;
    const n = parseInt(hex[1], 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${style.opacity / 100})`;
}
