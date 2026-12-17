// The preview stage: the real renderer drawing the draft at 1920x1080, scaled into a 16:9 box.
// The panel can be dragged to change its offset relative to its anchor.

import { BACKDROPS } from '../shared/presets.js';
import { applyPanel, createPanelElement, fitStage, playPanel } from '../view/render.js';
import { h } from '../config/ui.js';

const SNAP = 8;

/** ctx: { onOffset(x, y, final) } */
export function createStage(ctx) {
    const slot = createPanelElement();
    const guide = h('div', { class: 'safe-guide' });
    const stage = h('div', { class: 'estage' }, slot, guide);
    const readout = h('div', { class: 'readout', role: 'status' });
    const view = h('div', { class: 'view', 'data-mode': 'scene' }, stage, readout);
    let scale = 1;
    let mode = 'scene';
    let panel = null;
    new ResizeObserver(() => (scale = fitStage(stage, view.clientWidth, view.clientHeight))).observe(view);

    function backdrop() {
        stage.style.background = mode === 'scene' ? BACKDROPS[panel && panel.design.presetId] || BACKDROPS.neutral : '';
    }

    function showReadout() {
        const l = panel.design.layout;
        readout.textContent = `X ${Math.round(l.offsetX)} · Y ${Math.round(l.offsetY)} px`;
    }

    function render(p) {
        panel = p;
        applyPanel(slot, p, 1);
        slot.style.display = '';
        const m = p.design.layout.kind === 'fullframe' ? 0 : p.design.layout.safeMargin;
        Object.assign(guide.style, { left: (1920 * m) / 100 + 'px', right: (1920 * m) / 100 + 'px', top: (1080 * m) / 100 + 'px', bottom: (1080 * m) / 100 + 'px' });
        backdrop();
        showReadout();
    }

    // ---- dragging ----
    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
        const el = e.target.closest('.panel');
        if (!el || !panel) return;
        const l = panel.design.layout;
        drag = { x: e.clientX, y: e.clientY, ox: l.offsetX, oy: l.offsetY, el };
        try {
            stage.setPointerCapture(e.pointerId);
        } catch (err) {
            /* synthetic or already released pointer */
        }
        view.classList.add('dragging');
        e.preventDefault();
    });
    function position(e) {
        const snap = (v) => (e.shiftKey ? Math.round(v) : Math.round(v / SNAP) * SNAP);
        const x = Math.max(-1920, Math.min(1920, snap(drag.ox + (e.clientX - drag.x) / scale)));
        const y = Math.max(-1080, Math.min(1080, snap(drag.oy + (e.clientY - drag.y) / scale)));
        return [x, y];
    }
    stage.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const [x, y] = position(e);
        drag.el.style.translate = `${x}px ${y}px`;
        panel.design.layout.offsetX = x;
        panel.design.layout.offsetY = y;
        showReadout();
        ctx.onOffset(x, y, false);
    });
    const end = (e) => {
        if (!drag) return;
        const [x, y] = position(e);
        drag = null;
        view.classList.remove('dragging');
        ctx.onOffset(x, y, true);
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);

    return {
        view,
        render,
        setMode(m) {
            mode = m;
            view.dataset.mode = m;
            backdrop();
        },
        replay() {
            if (!panel) return;
            playPanel(slot, panel, false, false);
            requestAnimationFrame(() => playPanel(slot, panel, true, true));
        },
        out() {
            if (panel) playPanel(slot, panel, false, true);
        },
    };
}
