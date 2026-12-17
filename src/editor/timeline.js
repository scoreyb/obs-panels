// Timeline strip derived from the design: in, per-layer stagger, hold and out.

import { h } from '../config/ui.js';

const HOLD_DEFAULT = 8000;

export function createTimeline() {
    const summary = h('span', {});
    const grid = h('div', { class: 'tl-grid' });
    const el = h('div', { class: 'timeline' }, h('div', { class: 'tl-head' }, h('span', {}, 'Timeline'), summary), grid);

    function update(design, content, autoHide) {
        const A = design.animation;
        const layers = [];
        if (design.layout.kind === 'ticker') layers.push('Tag', 'Items');
        else if (design.layout.kind === 'badge') layers.push('Ring text');
        else {
            if (content.title) layers.push('Title');
            if (content.subtitle) layers.push('Subtitle');
            if (content.body || content.items.length) layers.push('Lines');
            if (!layers.length) layers.push('Title');
        }
        const inMs = A.in === 'none' ? 0 : A.duration;
        const outType = A.out === 'mirror' ? A.in : A.out;
        const outMs = outType === 'none' ? 0 : A.duration;
        const hold = autoHide > 0 ? autoHide * 1000 : HOLD_DEFAULT;
        const inEnd = inMs + (inMs ? A.stagger * layers.length : 0);
        const total = Math.max(1, inEnd + hold + outMs);
        const pct = (ms) => (ms / total) * 100 + '%';
        const bar = (start, end, cls) => h('span', { class: 'tl-bar ' + cls, style: `left:${pct(start)};width:${pct(Math.max(0, end - start))}` });
        const rows = [['Background', 0, inMs]].concat(layers.map((l, i) => [l, inMs ? A.stagger * (i + 1) : 0, (inMs ? A.stagger * (i + 1) : 0) + inMs]));
        grid.replaceChildren(
            ...rows.flatMap(([label, s, e]) => [
                h('span', { class: 'tl-label' }, label),
                h('div', { class: 'tl-track' }, bar(s, e, 'in'), bar(e, inEnd + hold, 'hold'), bar(inEnd + hold, total, 'out')),
            ]),
        );
        summary.textContent = `In ${inMs} ms · hold ${autoHide > 0 ? autoHide + ' s' : '8 s (no auto-hide)'} · out ${outMs} ms`;
    }
    return { el, update };
}
