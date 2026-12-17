// Live thumbnails: the real renderer drawing a panel into a scaled-down 1920x1080 stage.
// No entrance animation and loops are switched off, so thumbnails are cheap and static.

import { BACKDROPS } from '../shared/presets.js';
import { applyPanel, createPanelElement, fitStage } from '../view/render.js';
import { ensureFit } from '../view/fit.js';
import { h } from './ui.js';

export function createThumb(panel, className = 'thumb') {
    const stage = h('div', { class: 'thumb-stage' });
    const slot = createPanelElement();
    stage.append(slot);
    const wrap = h('div', { class: className, 'aria-hidden': 'true' }, stage);
    wrap._slot = slot;
    wrap._stage = stage;
    new ResizeObserver(() => {
        fitStage(stage, wrap.clientWidth, wrap.clientHeight);
        ensureFit(slot);
    }).observe(wrap);
    updateThumb(wrap, panel);
    return wrap;
}

export function updateThumb(wrap, panel) {
    const copy = structuredClone(panel);
    copy.design.animation.loop = false;
    wrap._slot.style.display = '';
    applyPanel(wrap._slot, copy, 1, { scroll: false, tick: false });
    wrap._stage.style.background = BACKDROPS[panel.design.presetId] || BACKDROPS.neutral;
    return wrap._slot._fit || null;
}
