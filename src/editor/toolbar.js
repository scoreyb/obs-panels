// The floating style toolbar shown over the stage for the selected panel / text layer.
// Editor-only DOM: it lives outside the rendered panel and never reaches the view, thumbnails or exports.

import { FONTS, MAX_RADIUS } from '../shared/design.js';
import { h, svg } from '../config/ui.js';

const P = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
const ICONS = {
    bucket: () => [svg('path', { ...P, d: 'M3 9l5-5.5 5.5 5.5-4.5 4.5a1.5 1.5 0 0 1-2 0z' }), svg('path', { ...P, d: 'M13.8 11.6c.8 1 1.2 1.7 1.2 2.2a1.2 1.2 0 0 1-2.4 0c0-.5.4-1.2 1.2-2.2z' })],
    border: () => [svg('rect', { ...P, 'stroke-width': 2.5, x: 2.5, y: 2.5, width: 11, height: 11, rx: 1.5 })],
    thickness: () => [svg('path', { ...P, 'stroke-width': 1, d: 'M2 3.5h12' }), svg('path', { ...P, 'stroke-width': 2, d: 'M2 8h12' }), svg('path', { ...P, 'stroke-width': 3.5, d: 'M2 13h12' })],
    radius: () => [svg('path', { ...P, 'stroke-width': 2, d: 'M3 14V8a5 5 0 0 1 5-5h6' })],
};
const icon = (name, label) => h('span', { class: 'tb-icon', role: 'img', 'aria-label': label, title: label }, svg('svg', { width: 18, height: 18, viewBox: '0 0 16 16', 'aria-hidden': 'true' }, ...ICONS[name]()));

const KEYS = {
    title: { font: 'titleFont', size: 'titleSize', colour: 'titleColour', weight: 'titleWeight', italic: 'titleItalic', upper: 'uppercase', max: 300 },
    subtitle: { font: 'bodyFont', size: 'subtitleSize', colour: 'subtitleColour', weight: 'subtitleWeight', italic: 'subtitleItalic', upper: 'subtitleUppercase', max: 200 },
};
const hex = (v) => {
    const m = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(v || '');
    return m ? '#' + (m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]).toLowerCase() : '#ffffff';
};

/** ctx: { mutate(fn, opts) } */
export function createToolbar(ctx) {
    let layer = 'panel';
    let design = null;
    const syncers = [];
    const textKeys = () => KEYS[layer === 'subtitle' ? 'subtitle' : 'title'];

    const swatch = (label, get, set) => {
        const input = h('input', { type: 'color', class: 'tb-colour', 'aria-label': label, title: label, onInput: (e) => set(e.target.value) });
        syncers.push(() => (input.value = hex(get())));
        return input;
    };
    const toggle = (label, text, get, set, cls = '') => {
        const b = h('button', { type: 'button', class: 'tb-btn ' + cls, 'aria-label': label, title: label, onClick: () => set(b.getAttribute('aria-pressed') !== 'true') }, text);
        syncers.push(() => b.setAttribute('aria-pressed', String(!!get())));
        return b;
    };
    /**
     * A number control: a typeable field between -/+ buttons. Holding a button repeats, speeding up
     * the longer it is held. `step` is the size of one click.
     */
    const stepper = (label, get, set, min, max, { unit = '', iconName, step = 1 } = {}) => {
        const clamp = (v) => Math.max(min, Math.min(max, Math.round(v)));
        const input = h('input', {
            type: 'number', class: 'tb-num', min, max, step, 'aria-label': label + (unit ? ` (${unit})` : ''), inputmode: 'numeric',
            onInput: (e) => { const n = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(n) && n >= min && n <= max) set(clamp(n)); },
            onChange: (e) => { const n = Number(e.target.value); set(clamp(Number.isFinite(n) ? n : get())); e.target.value = get(); },
            onKeyDown: (e) => { if (e.key === 'Enter') e.target.blur(); },
            onFocus: (e) => e.target.select(),
        });
        syncers.push(() => { if (document.activeElement !== input) input.value = get(); });
        const button = (dir, text) => {
            let timer = null;
            let held = 0;
            const tick = () => {
                held++;
                const mult = held > 20 ? 5 : held > 8 ? 2 : 1;
                set(clamp(get() + dir * step * mult));
            };
            const stop = () => { clearTimeout(timer); timer = null; };
            const start = (e) => {
                if (e.button !== undefined && e.button !== 0) return;
                e.preventDefault();
                held = 0;
                tick();
                const loop = () => { tick(); timer = setTimeout(loop, 60); };
                timer = setTimeout(loop, 400);
            };
            return h('button', {
                type: 'button', class: 'tb-btn', 'aria-label': (dir < 0 ? 'Decrease ' : 'Increase ') + label,
                onPointerDown: start, onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop, onBlur: stop,
                // keyboard activation (Enter / Space) arrives as a click with detail 0
                onClick: (e) => { if (e.detail === 0) set(clamp(get() + dir * step)); },
            }, text);
        };
        return h('span', { class: 'tb-group' },
            button(-1, '−'), input, unit ? h('span', { class: 'tb-unit', 'aria-hidden': 'true' }, unit) : null, button(1, '+'));
    };

    // A capsule groups one property: its icon (or glyph) and every control that edits it.
    const capsule = (label, lead, ...controls) => h('div', { class: 'tb-cap', role: 'group', 'aria-label': label, title: label }, lead, ...controls);
    const glyph = (text, cls = '') => h('span', { class: 'tb-glyph ' + cls, 'aria-hidden': 'true' }, text);

    // panel controls
    const panelGroup = h('div', { class: 'tb-section', role: 'group', 'aria-label': 'Panel style' },
        capsule('Background', icon('bucket', 'Background'),
            swatch('Background colour', () => design.background.colour, (v) => ctx.mutate((d) => (d.background.colour = v)))),
        capsule('Border', icon('border', 'Border'),
            swatch('Border colour', () => design.shape.border.colour, (v) => ctx.mutate((d) => { d.shape.border.colour = v; if (d.shape.border.width === 0) { d.shape.border.width = 6; if (d.shape.border.sides === 'none') d.shape.border.sides = 'all'; } })),
            stepper('Border thickness', () => design.shape.border.width, (v) => ctx.mutate((d) => { d.shape.border.width = v; if (v > 0 && d.shape.border.sides === 'none') d.shape.border.sides = 'all'; }), 0, 40, { unit: 'px' })),
        capsule('Corner radius', icon('radius', 'Corner radius'),
            stepper('Corner radius', () => (design.shape.corners ? design.shape.corners[0] : design.shape.radius), (v) => ctx.mutate((d) => { d.shape.radius = v; d.shape.corners = null; }), 0, MAX_RADIUS, { unit: 'px', step: 2 })));

    // text controls
    const font = h('select', { class: 'tb-select', 'aria-label': 'Font', onChange: (e) => ctx.mutate((d) => (d.type[textKeys().font] = e.target.value)) }, Object.entries(FONTS).map(([k, v]) => h('option', { value: k }, v.label)));
    syncers.push(() => (font.value = design.type[textKeys().font]));
    const size = stepper('Text size', () => design.type[textKeys().size], (v) => ctx.mutate((d) => (d.type[textKeys().size] = Math.min(textKeys().max, v))), 8, 300, { unit: 'px', step: 2 });
    const textColour = swatch('Text colour', () => design.type[textKeys().colour], (v) => ctx.mutate((d) => (d.type[textKeys().colour] = v)));
    const colourGlyph = glyph('A', 'tb-glyph-a');
    syncers.push(() => colourGlyph.style.setProperty('--u', hex(design.type[textKeys().colour])));
    const textGroup = h('div', { class: 'tb-section', role: 'group', 'aria-label': 'Text style' },
        capsule('Font', font),
        capsule('Text size', glyph('Aa'), size),
        capsule('Text colour', colourGlyph, textColour),
        capsule('Text style',
            toggle('Bold', 'B', () => design.type[textKeys().weight] >= 700, (on) => ctx.mutate((d) => (d.type[textKeys().weight] = on ? 700 : 400)), 'tb-b'),
            toggle('Italic', 'I', () => design.type[textKeys().italic], (on) => ctx.mutate((d) => (d.type[textKeys().italic] = on)), 'tb-i'),
            toggle('Uppercase', 'AA', () => design.type[textKeys().upper], (on) => ctx.mutate((d) => (d.type[textKeys().upper] = on)))));

    // target switch: what the toolbar is styling (follows clicks on the stage)
    const TARGETS = [['panel', 'Panel'], ['title', 'Title'], ['subtitle', 'Subtitle']];
    const targetBtns = TARGETS.map(([id, text]) => h('button', { type: 'button', class: 'tb-target', 'aria-pressed': 'false', onClick: () => { ctx.onTarget && ctx.onTarget(id); ctx.onChip && ctx.onChip(id); } }, text));
    const targets = h('div', { class: 'tb-targets', role: 'group', 'aria-label': 'Style which part' }, ...targetBtns);

    const close = h('button', { type: 'button', class: 'tb-btn tb-close', 'aria-label': 'Deselect (Esc)', title: 'Deselect (Esc)', onClick: () => ctx.onClose && ctx.onClose() },
        svg('svg', { width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': 'true' }, svg('path', { ...P, 'stroke-width': 1.8, d: 'M4 4l8 8M12 4l-8 8' })));
    const head = h('div', { class: 'tb-head' }, targets, close);
    const el = h('div', { class: 'stoolbar', role: 'toolbar', 'aria-label': 'Style the selected layer', hidden: true }, head, panelGroup, textGroup);

    return {
        el,
        /** Refresh values; `which` is 'panel' | 'title' | 'subtitle'. */
        sync(d, which) {
            design = d;
            layer = which;
            TARGETS.forEach(([id], i) => targetBtns[i].setAttribute('aria-pressed', String(id === which)));
            panelGroup.hidden = which !== 'panel';
            textGroup.hidden = which === 'panel';
            syncers.forEach((fn) => fn());
        },
        /** Place above (or below) a screen rect, clamped inside the view's box. */
        place(rect, view) {
            el.hidden = false;
            const tw = el.offsetWidth;
            const th = el.offsetHeight;
            let top = rect.top - view.top - th - 8;
            if (top < 4) top = rect.bottom - view.top + 8;
            top = Math.max(4, Math.min(view.height - th - 4, top));
            const left = Math.max(4, Math.min(view.width - tw - 4, rect.left - view.left));
            Object.assign(el.style, { top: top + 'px', left: left + 'px' });
        },
        hide() {
            el.hidden = true;
        },
    };
}
