// Data model for panels and the shared state document. Pure functions, no DOM.
//
// A panel is { id, display, autoHide, content, design }. `content` is what it says, `design` is how it
// looks (see design.js). Panels saved by v2 of the app (position / margins / style / kind ...) are
// migrated in place by normalizePanel().

import { ANCHORS, FRAME, imageOr, normalizeDesign, num } from './design.js';
import { GENERIC_SAMPLE, PRESETS, getPreset } from './presets.js';
import { pruneParamValues, sanitizeParamValues } from './params.js';
import { normalizeToolState } from '../tools/index.js';

// the storage key is unchanged: old state is migrated when it is loaded
export const STORAGE_KEY = 'obsPanels.state.v1';

export function newId() {
    return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** Revisions are timestamps, bumped monotonically, so the most recent edit wins on either side. */
export function nextRev(prev) {
    return Math.max((prev || 0) + 1, Date.now());
}

export function emptyState() {
    return { rev: 0, cue: 0, panels: [], designs: [] };
}

/** A readable default name: "<preset> · <title>". */
export function deriveName(design, content) {
    const preset = PRESETS.find((p) => p.id === design.presetId);
    const what = content.title || content.label || content.subtitle || (content.tickerItems && content.tickerItems[0]) || '';
    return `${preset ? preset.name : 'Custom'}${what ? ' · ' + what : ''}`.slice(0, 100);
}

export function defaultContent() {
    return { title: '', subtitle: '', body: '', items: [], tickerItems: [], label: '', logo: '', image: '', imageWidth: 400, params: {} };
}

/** A new panel using a preset's design and sample content (Classic unless told otherwise). */
export function defaultPanel(presetId = 'classic') {
    const preset = getPreset(presetId);
    const design = structuredClone(preset.design);
    const content = normalizeContentFor(design, preset.sampleContent);
    return { id: newId(), name: deriveName(design, content), display: false, autoHide: 0, shownAt: null, toolState: {}, content, design };
}

/**
 * Show or hide a panel. Going from hidden to shown records `shownAt` (ms epoch): tools such as a countdown
 * measure from it, and it syncs with the rest of the state so the dock and the view agree.
 */
export function setDisplay(panel, on, now = Date.now()) {
    if (on && !panel.display) panel.shownAt = now;
    panel.display = on;
    return panel;
}

/** A new panel from a saved design (the library), with generic sample content. */
export function panelFromDesign(entry) {
    const design = normalizeDesign({ ...entry.design, presetId: null });
    const content = normalizeContentFor(design, entry.sampleContent || GENERIC_SAMPLE);
    return { id: newId(), name: entry.name || deriveName(design, content), display: false, autoHide: 0, shownAt: null, toolState: {}, content, design };
}

/** Saved designs ("library"): { id, name, design, sampleContent, createdAt }. sampleContent is what the design was saved with (null: none). */
export function normalizeLibraryEntry(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const design = normalizeDesign({ ...(r.design || {}), presetId: null });
    return {
        id: typeof r.id === 'string' && r.id ? r.id : newId(),
        name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 100) : 'Untitled design',
        design,
        sampleContent: hasText(r.sampleContent) ? normalizeContentFor(design, r.sampleContent) : null,
        createdAt: num(r.createdAt, Date.now(), 0, 8.64e15),
    };
}

function hasText(c) {
    if (!c || typeof c !== 'object') return false;
    const n = normalizeContent(c);
    return !!(n.title || n.subtitle || n.body || n.items.length || n.tickerItems.length || n.label || n.logo || n.image || Object.keys(n.params).length);
}

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const list = (v, max, len) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, max).map((x) => x.slice(0, len)) : []);

export function normalizeContent(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    return {
        title: text(r.title, 500),
        subtitle: text(r.subtitle, 500),
        body: text(r.body, 5000),
        items: list(r.items, 100, 500),
        tickerItems: list(r.tickerItems, 100, 500),
        label: text(r.label, 100),
        logo: imageOr(r.logo),
        image: imageOr(r.image),
        imageWidth: num(r.imageWidth, 400, 10, 1920),
        params: sanitizeParamValues(r.params),
    };
}

/** normalizeContent() plus the design's view of content.params: typed, clamped, only declared ids. */
export function normalizeContentFor(design, raw) {
    const c = normalizeContent(raw);
    c.params = pruneParamValues(design && design.params, c.params);
    return c;
}

// ---- v2 -> v3 migration ----

function isLegacy(raw) {
    return !!raw && typeof raw === 'object' && !raw.design && (raw.position !== undefined || raw.style !== undefined || raw.margins !== undefined || raw.kind !== undefined || (raw.content && typeof raw.content.title === 'object' && raw.content.title !== null));
}

const obj = (v) => (v && typeof v === 'object' ? v : {});
const n = (v, def) => (typeof v === 'number' && Number.isFinite(v) ? v : def);
const OLD_ANIM = ['slide', 'fade', 'zoom', 'none'];

/** Map a v2 panel onto { content, design }. Everything is expressed in the same px as before (1920 wide). */
export function migrateV2(raw) {
    const kind = ['lower-third', 'text', 'bullets', 'image'].includes(raw.kind) ? raw.kind : 'lower-third';
    const c = obj(raw.content);
    const title = obj(c.title), subtitle = obj(c.subtitle), body = obj(c.body), lst = obj(c.list), image = obj(c.image), logo = obj(c.logo), divider = obj(c.divider);
    const style = obj(raw.style), border = obj(style.border), margins = obj(raw.margins), layout = obj(raw.layout), anim = obj(raw.animation);

    const content = {
        title: kind === 'image' || title.display === false ? '' : title.text,
        subtitle: kind === 'lower-third' && subtitle.display !== false ? subtitle.text : '',
        body: kind === 'text' ? body.text : '',
        items: kind === 'bullets' ? lst.items : [],
        logo: kind === 'lower-third' && logo.display ? logo.source : '',
        image: kind === 'image' ? image.source : '',
        imageWidth: image.width,
    };

    const anchor = ANCHORS.includes(raw.position) ? raw.position : 'bottom-left';
    const left = n(margins.left, 50), right = n(margins.right, 50), top = n(margins.top, 0), bottom = n(margins.bottom, 50);
    const centred = anchor === 'center';
    const offsetX = centred || anchor.endsWith('center') ? 0 : anchor.endsWith('left') ? left : -right;
    const offsetY = centred || anchor.startsWith('middle') ? 0 : anchor.startsWith('top') ? top : -bottom;

    let width = 'auto';
    if (layout.width === 'wide') width = Math.min(100, Math.max(5, ((FRAME.width - (centred ? 0 : left + right)) / FRAME.width) * 100));
    else if (layout.width === 'fixed') width = (n(layout.widthPx, 600) / FRAME.width) * 100;

    const weight = n(border.weight, 0);
    const hasDivider = kind === 'lower-third' && divider.display === true;
    let shapeBorder = { width: 0, colour: '#00ff00', sides: 'none' };
    if (weight > 0) shapeBorder = { width: weight, colour: border.colour, sides: 'all' };
    else if (hasDivider) shapeBorder = { width: 5, colour: divider.background, sides: 'left' };

    const bodyLike = kind === 'text' ? body : lst;
    const design = {
        layout: { kind: 'box', anchor, offsetX, offsetY, width, height: 0, safeMargin: 0, align: 'left', paddingX: n(style.padding, 12), paddingY: n(style.padding, 12), overflow: 'auto', minScale: 0.6, scrollSpeed: 60, maxHeight: 0 },
        shape: { radius: n(style.radius, 0), corners: null, border: shapeBorder, shadow: kind !== 'image', clip: 'none' },
        background: { type: 'solid', colour: kind === 'image' ? '#000000' : style.background, opacity: kind === 'image' ? 0 : style.opacity },
        type: {
            titleFont: 'sans', bodyFont: 'sans',
            titleSize: n(title.size, 48), titleColour: title.colour,
            subtitleSize: kind === 'lower-third' ? n(subtitle.size, 24) : n(bodyLike.size, 28),
            subtitleColour: kind === 'lower-third' ? subtitle.colour : bodyLike.colour,
            titleWeight: 700,
        },
        accent: hasDivider ? divider.background : border.colour,
        animation: {
            in: OLD_ANIM.includes(anim.in) ? anim.in : 'slide',
            out: OLD_ANIM.includes(anim.out) ? (anim.out === anim.in ? 'mirror' : anim.out) : 'mirror',
            duration: n(anim.duration, 500),
            easing: 'ease',
            stagger: 0,
        },
    };
    return { id: raw.id, display: raw.display, autoHide: raw.autoHide, content, design };
}

export function normalizePanel(raw) {
    const src = isLegacy(raw) ? migrateV2(raw) : raw && typeof raw === 'object' ? raw : {};
    const design = normalizeDesign(src.design);
    const content = normalizeContentFor(design, src.content);
    const name = typeof src.name === 'string' && src.name.trim() ? src.name.trim().slice(0, 100) : deriveName(design, content);
    return {
        id: typeof src.id === 'string' && src.id ? src.id : newId(),
        name,
        display: src.display === true,
        autoHide: num(src.autoHide, 0, 0, 86400),
        shownAt: typeof src.shownAt === 'number' && Number.isFinite(src.shownAt) && src.shownAt >= 0 ? src.shownAt : null,
        toolState: normalizeToolState(src.toolState),
        content,
        design,
    };
}

export function normalizeState(raw) {
    if (!raw || typeof raw !== 'object') return emptyState();
    const seen = new Set();
    const panels = (Array.isArray(raw.panels) ? raw.panels : []).map(normalizePanel).filter((p) => {
        if (seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
    });
    const seenDesigns = new Set();
    const designs = (Array.isArray(raw.designs) ? raw.designs : []).slice(0, 200).map(normalizeLibraryEntry).filter((d) => {
        if (seenDesigns.has(d.id)) return false;
        seenDesigns.add(d.id);
        return true;
    });
    return {
        rev: typeof raw.rev === 'number' && Number.isFinite(raw.rev) ? raw.rev : 0,
        cue: Number.isInteger(raw.cue) && raw.cue >= 0 ? raw.cue : 0,
        panels,
        designs,
    };
}

export function exportJson(state) {
    return JSON.stringify({ app: 'obs-panels', version: 3, panels: state.panels, designs: state.designs || [] }, null, 2);
}

/** Parse a backup document: { panels, designs } with fresh ids (and panels hidden). Throws on invalid JSON. */
export function parseImportAll(text) {
    const data = JSON.parse(text);
    const panels = Array.isArray(data) ? data : data && data.panels;
    const designs = data && !Array.isArray(data) && Array.isArray(data.designs) ? data.designs : [];
    if (!Array.isArray(panels) && !designs.length) throw new Error('No panels found in the pasted JSON');
    return {
        panels: (Array.isArray(panels) ? panels : []).map((p) => ({ ...normalizePanel(p), id: newId(), display: false, shownAt: null })),
        designs: designs.map((d) => ({ ...normalizeLibraryEntry(d), id: newId() })),
    };
}

/** Panels only (kept for callers that don't care about the design library). */
export function parseImport(text) {
    const { panels } = parseImportAll(text);
    if (!panels.length) throw new Error('No panels found in the pasted JSON');
    return panels;
}
