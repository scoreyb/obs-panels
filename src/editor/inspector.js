// The inspector: collapsible sections of controls bound to paths in the draft design.
// Every control reads with get(path) and writes with set(path, value); sync() refreshes them all.

import { guardSvg } from '../shared/svg.js';
import { ANCHORS, FONTS, reanchor } from '../shared/design.js';
import { fileToDataUrl } from '../config/image.js';
import { button, h } from '../config/ui.js';

const MAX_FILE = 8 * 1024 * 1024;
const WARN_FILE = 2.5 * 1024 * 1024;
const ANCHOR_LABELS = ['Top left', 'Top centre', 'Top right', 'Middle left', 'Centre', 'Middle right', 'Bottom left', 'Bottom centre', 'Bottom right'];
const hex = (v) => {
    const m = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(v || '');
    if (!m) return null;
    return '#' + (m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]).toLowerCase();
};

/**
 * api: { design(), set(path, value, opts), mutate(fn, opts), error(msg) }
 * Returns { el, sync(), open(sectionId) }.
 */
export function createInspector(api) {
    const syncers = [];
    let uid = 0;
    const get = (path) => path.split('.').reduce((o, k) => o[k], api.design());
    const reg = (fn) => syncers.push(fn);
    const idFor = () => 'ctl' + ++uid;

    function when(el, test) {
        reg(() => (el.hidden = !test()));
        return el;
    }
    const row = (label, control, id) => h('div', { class: 'ctl' }, h('label', { for: id }, label), control);
    const group = (label, control) => h('div', { class: 'ctl' }, h('span', { class: 'label' }, label), control);

    function chips(label, path, options, opts = {}) {
        const btns = options.map(([value, text]) =>
            h('button', { type: 'button', class: 'seg-btn', 'data-v': String(value), onClick: () => (opts.onPick ? opts.onPick(value) : api.set(path, value, opts)) }, text));
        reg(() => btns.forEach((b, i) => b.setAttribute('aria-pressed', String(String(get(path)) === String(options[i][0])))));
        return group(label, h('div', { class: 'seg-row', role: 'group', 'aria-label': label }, ...btns));
    }

    function range(label, path, min, max, step, unit = '', opts = {}) {
        const id = idFor();
        const input = h('input', { id, type: 'range', min, max, step, onInput: (e) => api.set(path, Number(e.target.value), opts) });
        const out = h('output', { for: id, class: 'val' });
        reg(() => {
            input.value = get(path);
            out.textContent = get(path) + unit;
        });
        return row(label, h('div', { class: 'range-row' }, input, out), id);
    }

    function number(label, path, min, max, step = 1, opts = {}) {
        const id = idFor();
        const input = h('input', {
            id, type: 'number', class: 'input', min, max, step,
            onInput: (e) => { const n = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(n)) api.set(path, n, opts); },
        });
        reg(() => { if (document.activeElement !== input) input.value = get(path); });
        return row(label, input, id);
    }

    function colour(label, path) {
        const id = idFor();
        const input = h('input', { id, type: 'color', class: 'colour', onInput: (e) => api.set(path, e.target.value) });
        const text = h('span', { class: 'mono-val' });
        reg(() => {
            const v = get(path);
            input.value = hex(v) || '#ffffff';
            text.textContent = hex(v) || v;
        });
        return row(label, h('div', { class: 'inline' }, input, text), id);
    }

    function toggle(label, path, opts = {}) {
        const id = idFor();
        const input = h('input', { id, type: 'checkbox', onChange: (e) => api.set(path, e.target.checked, opts) });
        reg(() => (input.checked = !!get(path)));
        return h('div', { class: 'ctl' }, h('span', { class: 'label' }, label), h('label', { class: 'switch', for: id }, input, h('span', {}, 'On')));
    }

    function select(label, path, options) {
        const id = idFor();
        const input = h('select', { id, class: 'input', onChange: (e) => api.set(path, isNaN(Number(e.target.value)) ? e.target.value : Number(e.target.value)) }, options.map(([v, t]) => h('option', { value: v }, t)));
        reg(() => (input.value = String(get(path))));
        return row(label, input, id);
    }

    function section(id, title, ...rows) {
        const d = h('details', { class: 'sec', id: 'sec-' + id, open: true }, h('summary', { class: 'mono-label' }, title), h('div', { class: 'sec-body' }, ...rows));
        return d;
    }

    // ---- BACKGROUND ----
    const note = h('p', { class: 'note', role: 'status' });
    const isSvgType = () => ['svg', 'animated-svg'].includes(get('background.type'));
    const isImageType = () => ['image', 'gif'].includes(get('background.type'));
    const setType = (t) => {
        api.mutate((d) => {
            d.background.type = t;
            if (['svg', 'animated-svg'].includes(t)) {
                if (d.shape.clip === 'none' && !d.background.svg) d.shape.clip = 'ribbon';
            } else d.shape.clip = 'none';
        });
    };
    const bgTypes = chips('Type', 'background.type', [['solid', 'Solid'], ['gradient', 'Gradient'], ['glass', 'Glass'], ['image', 'Image'], ['svg', 'SVG shape'], ['animated-svg', 'Animated SVG'], ['gif', 'GIF / loop']], { onPick: setType });
    bgTypes.classList.add('wide');

    const shapeChoice = when(chips('Shape', 'shape.clip', [['ribbon', 'Ribbon'], ['blob', 'Blob'], ['none', 'Custom SVG']]), isSvgType);

    function fileButton(label, accept, onFile) {
        const id = idFor();
        const input = h('input', { id, type: 'file', accept, class: 'visually-hidden', onChange: async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) await onFile(f); } });
        const lab = h('label', { class: 'btn btn-small', for: id, tabindex: 0, onKeydown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), input.click()) }, label);
        return h('span', {}, input, lab);
    }
    const checkSize = (f) => {
        if (f.size > MAX_FILE) { note.textContent = `That file is ${(f.size / 1048576).toFixed(1)} MB; the limit is 8 MB.`; return false; }
        note.textContent = f.size > WARN_FILE ? `Large file (${(f.size / 1048576).toFixed(1)} MB). Big images fill browser storage and can slow OBS; consider a smaller one.` : '';
        return true;
    };
    const imageStatus = h('span', { class: 'mono-val' });
    reg(() => (imageStatus.textContent = get('background.image') ? 'Image set' : 'No image'));
    const imageRow = when(
        group('Source', h('div', { class: 'inline' },
            fileButton('Upload image or GIF…', 'image/*', async (f) => {
                if (!checkSize(f)) return;
                try { api.set('background.image', await fileToDataUrl(f)); }
                catch (err) { api.error(err.message); }
            }),
            button('Remove', () => api.set('background.image', ''), 'btn-small btn-quiet'), imageStatus)),
        isImageType,
    );

    const svgArea = h('textarea', { class: 'input mono', rows: 6, 'aria-label': 'Custom SVG markup', placeholder: '<svg viewBox="0 0 320 120">…</svg>', spellcheck: false });
    svgArea.addEventListener('input', () => {
        const raw = svgArea.value;
        const guarded = guardSvg(raw);
        note.textContent = raw.trim() && !guarded ? 'That is not usable SVG (it must start with <svg>) so it was ignored.' : guarded && guarded !== raw.trim() ? 'Some unsafe parts (scripts, event handlers, external links) were removed.' : '';
        api.set('background.svg', raw);
    });
    reg(() => { if (document.activeElement !== svgArea) svgArea.value = get('background.svg'); });
    const svgRow = when(
        h('div', { class: 'ctl stack' }, h('span', { class: 'label' }, 'Custom SVG'), svgArea,
            h('div', { class: 'inline' }, fileButton('Load .svg…', '.svg,image/svg+xml', async (f) => {
                if (!checkSize(f)) return;
                svgArea.value = await f.text();
                svgArea.dispatchEvent(new Event('input'));
            }), h('span', { class: 'hint' }, 'Animate with the classes a-dash, a-glow, a-spin, a-drift (needs Loop on).'))),
        () => isSvgType() && get('shape.clip') === 'none',
    );

    const bg = section('background', 'BACKGROUND',
        bgTypes, shapeChoice,
        colour('Fill', 'background.colour'),
        when(colour('Second colour', 'background.colour2'), () => get('background.type') === 'gradient' || get('layout.kind') === 'badge'),
        when(range('Angle', 'background.angle', 0, 360, 5, '°'), () => get('background.type') === 'gradient'),
        range('Opacity', 'background.opacity', 0, 100, 1, '%'),
        imageRow, svgRow,
        when(toggle('Scrim (darken for text)', 'background.scrim'), isImageType),
        note);

    // ---- SIZE & SHAPE ----
    const corners = h('div', { class: 'corners' }, ['Top left', 'Top right', 'Bottom right', 'Bottom left'].map((n, i) => {
        const id = idFor();
        const input = h('input', { id, type: 'number', class: 'input', min: 0, max: 60, 'aria-label': n + ' radius', onInput: (e) => api.mutate((d) => { if (d.shape.corners) d.shape.corners[i] = Number(e.target.value) || 0; }) });
        reg(() => { const c = get('shape.corners'); if (c && document.activeElement !== input) input.value = c[i]; });
        return h('label', { for: id }, n.split(' ').map((w) => w[0]).join(''), input);
    }));
    const perCorner = h('input', { id: 'per-corner', type: 'checkbox', onChange: (e) => api.mutate((d) => {
        if (e.target.checked) d.shape.corners = [d.shape.radius, d.shape.radius, d.shape.radius, d.shape.radius];
        else { d.shape.radius = d.shape.corners ? d.shape.corners[0] : d.shape.radius; d.shape.corners = null; }
    }) });
    reg(() => (perCorner.checked = get('shape.corners') !== null));
    const autoWidth = h('input', { id: 'auto-width', type: 'checkbox', onChange: (e) => api.set('layout.width', e.target.checked ? 'auto' : 34) });
    reg(() => (autoWidth.checked = get('layout.width') === 'auto'));
    const widthRange = range('Width', 'layout.width', 5, 100, 1, '%');
    const widthInput = widthRange.querySelector('input');
    reg(() => { widthInput.disabled = get('layout.width') === 'auto'; if (widthInput.disabled) widthRange.querySelector('output').textContent = 'auto'; });

    const shape = section('size', 'SIZE & SHAPE',
        range('Corners', 'shape.radius', 0, 60, 1, 'px'),
        h('div', { class: 'ctl' }, h('label', { for: 'per-corner' }, 'Per corner'), h('label', { class: 'switch', for: 'per-corner' }, perCorner, h('span', {}, 'On'))),
        when(corners, () => get('shape.corners') !== null),
        h('div', { class: 'ctl' }, h('label', { for: 'auto-width' }, 'Auto width'), h('label', { class: 'switch', for: 'auto-width' }, autoWidth, h('span', {}, 'On'))),
        widthRange,
        number('Height (0: auto)', 'layout.height', 0, 1080, 4),
        number('Padding X', 'layout.paddingX', 0, 400, 2),
        number('Padding Y', 'layout.paddingY', 0, 400, 2),
        range('Border', 'shape.border.width', 0, 40, 1, 'px'),
        colour('Border colour', 'shape.border.colour'),
        chips('Border sides', 'shape.border.sides', [['left', 'Left'], ['all', 'All'], ['bottom', 'Bottom'], ['none', 'None']]),
        toggle('Shadow', 'shape.shadow'),
        colour('Accent', 'accent'));

    // ---- PLACEMENT ----
    const anchors = ANCHORS.map((a, i) => h('button', { type: 'button', class: 'anchor-btn', 'aria-label': ANCHOR_LABELS[i], title: ANCHOR_LABELS[i], onClick: () => api.mutate((d) => { d.layout = reanchor(d.layout, a); }) }));
    reg(() => anchors.forEach((b, i) => b.setAttribute('aria-pressed', String(get('layout.anchor') === ANCHORS[i]))));
    const place = section('placement', 'PLACEMENT',
        chips('Layout', 'layout.kind', [['box', 'Box'], ['ticker', 'Ticker'], ['badge', 'Badge'], ['fullframe', 'Full frame']]),
        h('div', { class: 'ctl' }, h('span', { class: 'label' }, 'Anchor'), h('div', { class: 'anchor-grid', role: 'group', 'aria-label': 'Anchor' }, ...anchors)),
        number('Offset X', 'layout.offsetX', -1920, 1920, 8),
        number('Offset Y', 'layout.offsetY', -1080, 1080, 8),
        range('Safe margin', 'layout.safeMargin', 0, 25, 0.5, '%'),
        chips('Text align', 'layout.align', [['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]),
        chips('Vertical', 'layout.valign', [['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']]));

    // ---- TYPE ----
    const fontOpts = Object.entries(FONTS).map(([k, v]) => [k, v.label]);
    const weights = [[400, 'Regular'], [500, 'Medium'], [600, 'Semibold'], [700, 'Bold']];
    const type = section('type', 'TYPE',
        select('Title font', 'type.titleFont', fontOpts),
        select('Body font', 'type.bodyFont', fontOpts),
        number('Title size', 'type.titleSize', 8, 300, 2),
        number('Body size', 'type.subtitleSize', 8, 200, 2),
        select('Title weight', 'type.titleWeight', weights),
        select('Body weight', 'type.subtitleWeight', weights),
        colour('Title colour', 'type.titleColour'),
        colour('Body colour', 'type.subtitleColour'),
        toggle('Uppercase title', 'type.uppercase'),
        toggle('Uppercase body', 'type.subtitleUppercase'),
        toggle('Italic title', 'type.titleItalic'),
        range('Letter spacing', 'type.letterSpacing', 0, 0.3, 0.01, 'em'));

    // ---- ANIMATION ----
    const ins = [['slide', 'Slide'], ['wipe', 'Wipe'], ['fade', 'Fade'], ['pop', 'Pop'], ['zoom', 'Zoom'], ['rise', 'Rise'], ['none', 'None']];
    const replay = { replay: true };
    const anim = section('animation', 'ANIMATION',
        chips('In', 'animation.in', ins, replay),
        select('Out', 'animation.out', [['mirror', 'Mirror of in'], ...ins]),
        range('Duration', 'animation.duration', 0, 3000, 50, ' ms', replay),
        chips('Easing', 'animation.easing', [['expo-out', 'Expo out'], ['spring', 'Spring'], ['linear', 'Linear'], ['ease', 'Ease']], replay),
        range('Stagger', 'animation.stagger', 0, 400, 10, ' ms', replay),
        toggle('Loop (decorative motion)', 'animation.loop'),
        when(range('Ticker speed', 'animation.tickerSpeed', 20, 600, 10, ' px/s'), () => get('layout.kind') === 'ticker'));

    const el = h('div', { class: 'inspector' }, bg, shape, place, type, anim);
    const sync = () => syncers.forEach((fn) => fn());
    return {
        el,
        sync,
        open(id) {
            const d = el.querySelector('#sec-' + id);
            if (!d) return;
            d.open = true;
            d.scrollIntoView({ block: 'start', behavior: 'smooth' });
            const first = d.querySelector('input:not([hidden]), select, button');
            if (first) first.focus({ preventScroll: true });
        },
    };
}
