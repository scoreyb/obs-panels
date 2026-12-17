import './demo.css';
import { BACKDROPS, PRESETS } from '../shared/presets.js';
import { normalizePanel } from '../shared/model.js';
import { applyPanel, createPanelElement, fitStage, playPanel } from '../view/render.js';

// Design review page: every preset in its own 1920x1080 stage, rendered by the same code as the view.
// ?preset=<id> shows a single preset at full width.


function h(tag, props = {}, ...children) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
        if (k === 'class') e.className = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v);
    }
    e.append(...children);
    return e;
}

const wanted = new URLSearchParams(location.search).get('preset');
const presets = wanted ? PRESETS.filter((p) => p.id === wanted) : PRESETS;

const grid = h('div', { class: 'grid' + (wanted && presets.length ? ' single' : '') });
const players = [];

for (const preset of presets.length ? presets : PRESETS) {
    const panel = normalizePanel({ id: 'demo-' + preset.id, display: true, design: preset.design, content: preset.sampleContent });
    const stage = h('div', { class: 'stage' });
    stage.style.background = BACKDROPS[preset.id] || '#222';
    const slot = createPanelElement();
    stage.append(slot);
    applyPanel(slot, panel, 1);
    const wrap = h('div', { class: 'stage-wrap' }, stage);
    new ResizeObserver(() => fitStage(stage, wrap.clientWidth, wrap.clientHeight)).observe(wrap);

    const replay = () => {
        playPanel(slot, panel, false, false);
        requestAnimationFrame(() => playPanel(slot, panel, true, true));
    };
    const out = () => playPanel(slot, panel, false, true);
    players.push(replay);
    grid.append(
        h(
            'div',
            { class: 'cell' },
            wrap,
            h('div', { class: 'meta' }, h('span', { class: 'name' }, preset.name), h('span', { class: 'desc' }, preset.description)),
            h('div', { class: 'buttons' }, h('button', { type: 'button', onclick: replay }, 'Replay in'), h('button', { type: 'button', onclick: out }, 'Out')),
        ),
    );
}

const lead = h('p', { class: 'lead' }, 'All presets rendered by the view renderer. ');
lead.append(wanted ? h('a', { href: 'demo.html' }, 'Show all') : 'Add ?preset=<id> to show one full size (' + PRESETS.map((p) => p.id).join(', ') + ').');
document.getElementById('app').append(h('div', { class: 'page' }, h('h1', {}, 'OBS Panels presets'), lead, h('button', { type: 'button', onclick: () => players.forEach((p) => p()), style: 'margin-bottom:20px' }, 'Replay all'), grid));
requestAnimationFrame(() => players.forEach((p) => p()));
