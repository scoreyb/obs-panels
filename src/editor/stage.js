// The preview stage: the real renderer drawing the draft at 1920x1080, scaled into a 16:9 box.
// The panel can be dragged (with snapping guides), nudged with the arrow keys and selected to
// style it through a floating toolbar.

import { BACKDROPS } from '../shared/presets.js';
import { applyPanel, createPanelElement, fitStage, playPanel } from '../view/render.js';
import { h } from '../config/ui.js';
import { pctFromCap } from '../shared/slice.js';
import { LABELS, computeSnap } from './snap.js';
import { createToolbar } from './toolbar.js';

const SNAP_PX = 8; // screen px
const CLICK_PX = 3;
const TITLE_SEL = '.title, .ticker-label, .badge-centre';
const SUB_SEL = '.subtitle, .body, .list, .ticker-item';

/** ctx: { onOffset(x, y, final), mutate(fn, opts), snapEnabled() } */
export function createStage(ctx) {
    const slot = createPanelElement();
    const guide = h('div', { class: 'safe-guide' });
    const snapLayer = h('div', { class: 'snap-layer' });
    const stage = h('div', { class: 'estage' }, slot, guide, snapLayer);
    const readout = h('div', { class: 'readout', role: 'status' });
    const marker = h('div', { class: 'fit-marker', role: 'status', hidden: true });
    const stressTag = h('div', { class: 'stress-tag', hidden: true }, 'Stress test: preview only');
    const toolbar = createToolbar({ mutate: (fn, opts) => ctx.mutate(fn, opts), onChip: (layer) => ctx.openTab(layer === 'panel' ? 'style' : 'text'), onClose: () => select(null), onTarget: (layer) => select(layer) });
    const view = h('div', { class: 'view', 'data-mode': 'scene', tabindex: 0, 'aria-label': 'Stage preview. Click the panel to select it, arrow keys nudge.' }, stage, readout, marker, stressTag, toolbar.el);
    let scale = 1;
    let mode = 'scene';
    let panel = null;
    let selected = null; // null | 'panel' | 'title' | 'subtitle'
    let dragging = false;

    const ro = new ResizeObserver(() => {
        scale = fitStage(stage, view.clientWidth, view.clientHeight);
        stage.style.setProperty('--inv', String(1 / scale));
        placeToolbar();
    });
    ro.observe(view);

    function backdrop() {
        stage.style.background = mode === 'scene' ? BACKDROPS[panel && panel.design.presetId] || BACKDROPS.neutral : '';
    }
    function showReadout() {
        const l = panel.design.layout;
        readout.textContent = `X ${Math.round(l.offsetX * 10) / 10} · Y ${Math.round(l.offsetY * 10) / 10} px`;
    }
    const panelEl = () => slot.firstElementChild;

    function placeToolbar() {
        const el = panelEl();
        if (!selected || !el || dragging || !panel) return toolbar.hide();
        toolbar.sync(panel.design, selected);
        toolbar.place(el.getBoundingClientRect(), view.getBoundingClientRect());
    }
    function markSelection() {
        const el = panelEl();
        if (!el) return;
        el.classList.toggle('selected', selected !== null);
        el.querySelectorAll('.sel-layer').forEach((n) => n.classList.remove('sel-layer'));
        if (selected === 'title' || selected === 'subtitle') {
            const n = el.querySelector(selected === 'title' ? TITLE_SEL : SUB_SEL);
            if (n) n.classList.add('sel-layer');
        }
    }
    function select(what) {
        selected = what;
        markSelection();
        placeToolbar();
        if (what) view.focus({ preventScroll: true });
    }

    function showFit() {
        const f = slot._fit;
        const el = panelEl();
        const bad = !!f && f.overflow;
        const cut = bad && f.cut;
        marker.hidden = !bad;
        marker.classList.toggle('info', bad && !cut);
        if (el) el.classList.toggle('overflowing', cut);
        if (!bad) return;
        const grew = f.grewToMax ? 'grew to max, ' : '';
        marker.textContent = cut ? `Text doesn't fit \u2014 ${grew}cut off` : f.state === 'scrolling' ? 'Scrolling to fit' : f.grewToMax ? `Text grew to max, shrunk to ${Math.round(f.scale * 100)}% to fit` : `Text shrunk to ${Math.round(f.scale * 100)}% to fit`;
    }

    // ---- slice guides: the cap lines of a sliced background, draggable, shown while the Style tab is open ----
    let guidesOn = false;
    function refreshGuides() {
        const el = panelEl();
        if (!el) return;
        el.querySelectorAll(':scope > .slice-guides').forEach((n) => n.remove());
        const s = el._slice;
        const c = el._sliceCaps;
        if (!guidesOn || !panel || panel.design.background.fit !== 'slice' || !s || !s.nat || !c) return;
        const box = h('div', { class: 'slice-guides' });
        const line = (edge, pos) => {
            const vertical = edge === 'left' || edge === 'right';
            const n = h('div', { class: `slice-line ${vertical ? 'sl-v' : 'sl-h'}`, title: `Drag to change the ${edge} slice`, style: vertical ? `left:${pos}px` : `top:${pos}px` }, h('span', {}, `${Math.round(panel.design.background.slice[edge] * 10) / 10}%`));
            n.addEventListener('pointerdown', (e) => {
                e.stopPropagation();
                e.preventDefault();
                const start = { x: e.clientX, y: e.clientY, pos };
                const move = (ev) => {
                    const W = c.W;
                    const H = c.H;
                    const raw = start.pos + (vertical ? ev.clientX - start.x : ev.clientY - start.y) / scale;
                    const px = edge === 'left' ? raw : edge === 'right' ? W - raw : edge === 'top' ? raw : H - raw;
                    const pct = Math.round(pctFromCap(edge, Math.max(0, px), W, c.Hs || H, s.nat) * 10) / 10;
                    ctx.mutate((d) => { d.background.slice[edge] = pct; });
                };
                const up = () => {
                    window.removeEventListener('pointermove', move);
                    window.removeEventListener('pointerup', up);
                };
                window.addEventListener('pointermove', move);
                window.addEventListener('pointerup', up);
            });
            return n;
        };
        box.append(line('left', c.l), line('right', c.W - c.r), line('top', c.t), line('bottom', c.H - c.b));
        el.append(box);
    }
    slot.addEventListener('panelfit', () => {
        markSelection();
        showFit();
        refreshGuides();
        placeToolbar();
    });

    function render(p) {
        panel = p;
        slot.style.display = '';
        applyPanel(slot, p, 1);
        const m = p.design.layout.kind === 'fullframe' ? 0 : p.design.layout.safeMargin;
        Object.assign(guide.style, { left: (1920 * m) / 100 + 'px', right: (1920 * m) / 100 + 'px', top: (1080 * m) / 100 + 'px', bottom: (1080 * m) / 100 + 'px' });
        backdrop();
        showReadout();
        markSelection();
        showFit();
        refreshGuides();
        placeToolbar();
    }

    // ---- guides ----
    function drawGuides(guides) {
        snapLayer.replaceChildren(
            ...guides.map((g) =>
                h('div', { class: `snap-line snap-${g.kind} snap-${g.axis}`, style: g.axis === 'x' ? `left:${g.value}px` : `top:${g.value}px` }, h('span', {}, LABELS[g.kind])),
            ),
        );
    }

    // ---- pointer: click selects, drag moves ----
    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
        const el = e.target.closest('.panel');
        if (!el || !panel) {
            if (!e.target.closest('.stoolbar')) select(null);
            return;
        }
        const l = panel.design.layout;
        const t = e.target;
        const layer = t.closest(TITLE_SEL) ? 'title' : t.closest(SUB_SEL) ? 'subtitle' : 'panel';
        // the panel's position with a zero offset: offsetLeft/Top ignore transforms and the `translate` offset
        const base = { x: slot.offsetLeft + el.offsetLeft, y: slot.offsetTop + el.offsetTop };
        drag = { x: e.clientX, y: e.clientY, ox: l.offsetX, oy: l.offsetY, el, layer, moved: false, base, size: { w: el.offsetWidth, h: el.offsetHeight } };
        try {
            stage.setPointerCapture(e.pointerId);
        } catch (err) {
            /* synthetic or already released pointer */
        }
        e.preventDefault();
    });

    function position(e) {
        const l = panel.design.layout;
        const m = l.kind === 'fullframe' ? 0 : l.safeMargin;
        const r = computeSnap({
            offset: { x: drag.ox + (e.clientX - drag.x) / scale, y: drag.oy + (e.clientY - drag.y) / scale },
            base: drag.base,
            size: drag.size,
            safe: { x: (1920 * m) / 100, y: (1080 * m) / 100 },
            threshold: SNAP_PX / scale,
            shift: e.shiftKey,
            snap: ctx.snapEnabled(),
        });
        // an axis that has not moved keeps its exact offset (no grid drift)
        if (e.clientX === drag.x) r.x = drag.ox;
        if (e.clientY === drag.y) r.y = drag.oy;
        return r;
    }
    stage.addEventListener('pointermove', (e) => {
        if (!drag) return;
        if (!drag.moved) {
            if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < CLICK_PX) return;
            drag.moved = true;
            dragging = true;
            view.classList.add('dragging');
            toolbar.hide();
        }
        const r = position(e);
        const x = Math.max(-1920, Math.min(1920, r.x));
        const y = Math.max(-1080, Math.min(1080, r.y));
        drag.el.style.translate = `${x}px ${y}px`;
        panel.design.layout.offsetX = x;
        panel.design.layout.offsetY = y;
        showReadout();
        drawGuides(r.guides);
        ctx.onOffset(x, y, false);
    });
    const end = (e) => {
        if (!drag) return;
        const d = drag;
        dragging = false;
        view.classList.remove('dragging');
        snapLayer.replaceChildren();
        if (!d.moved) {
            drag = null;
            // clicking the layer that is already selected deselects it (needed for full-frame panels,
            // which leave no empty stage to click)
            select(selected === d.layer ? null : d.layer);
            return;
        }
        const r = position(e);
        drag = null;
        if (!selected) selected = 'panel';
        ctx.onOffset(Math.max(-1920, Math.min(1920, r.x)), Math.max(-1080, Math.min(1080, r.y)), true);
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);

    // a click anywhere outside the stage, the toolbar and the inspector deselects
    document.addEventListener('pointerdown', (e) => {
        if (!selected || !e.target.closest) return;
        if (e.target.closest('.estage, .stoolbar, .insp, dialog')) return;
        select(null);
    });

    // ---- keyboard: Escape deselects, arrows nudge ----
    document.addEventListener('keydown', (e) => {
        if (!selected || !panel) return;
        const t = e.target;
        if (t.closest && t.closest('input, select, textarea, dialog')) return;
        if (e.key === 'Escape') {
            select(null);
            return;
        }
        const step = e.shiftKey ? 10 : 1;
        const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
        if (!d || e.ctrlKey || e.metaKey || e.altKey) return;
        e.preventDefault();
        ctx.mutate((des) => {
            des.layout.offsetX += d[0];
            des.layout.offsetY += d[1];
        });
    });

    return {
        view,
        render,
        select,
        selection: () => selected,
        setGuides(on) {
            guidesOn = on;
            refreshGuides();
        },
        setStress(on) {
            stressTag.hidden = !on;
        },
        setMode(m) {
            mode = m;
            view.dataset.mode = m;
            backdrop();
        },
        replay() {
            if (!panel) return;
            playPanel(slot, panel, false, false);
            requestAnimationFrame(() => {
                playPanel(slot, panel, true, true);
                markSelection();
            });
        },
        out() {
            if (panel) playPanel(slot, panel, false, true);
        },
    };
}
