// Left rail: START FROM (built-in presets + saved designs) and LAYERS.

import { PRESETS, samplePanel } from '../shared/presets.js';
import { confirmButton, h } from '../config/ui.js';
import { createThumb, updateThumb } from '../config/thumb.js';
import { button } from '../config/ui.js';

const sameDesign = (a, b) => JSON.stringify({ ...a, presetId: null }) === JSON.stringify({ ...b, presetId: null });

/**
 * ctx: { draft(), library(), pickPreset(preset), pickEntry(entry), deleteEntry(id), importFile(), openLayer(section) }
 */
export function createRail(ctx) {
    const presetList = h('div', { class: 'rail-list' });
    const libList = h('div', { class: 'rail-list' });
    const libHead = h('div', { class: 'mono-label rail-sub' }, 'YOUR DESIGNS');
    const layerList = h('div', { class: 'layers' });
    const itemThumbs = new Map();

    function item(key, thumbPanel, name, note, selected, onClick, extra) {
        let thumb = itemThumbs.get(key);
        if (!thumb) {
            thumb = createThumb(thumbPanel, 'thumb rail-thumb');
            itemThumbs.set(key, thumb);
        } else if (key.startsWith('l:')) updateThumb(thumb, thumbPanel);
        const btn = h('button', { type: 'button', class: 'rail-item', 'aria-pressed': String(selected), onClick }, thumb, h('span', { class: 'rail-text' }, h('span', { class: 'rail-name' }, name), h('span', { class: 'rail-note' }, note)));
        return extra ? h('div', { class: 'rail-row' }, btn, extra) : btn;
    }

    function refresh() {
        const draft = ctx.draft();
        presetList.replaceChildren(...PRESETS.map((p) => item('p:' + p.id, samplePanel(p.design, p.sampleContent), p.name, p.description, draft.design.presetId === p.id, () => ctx.pickPreset(p))));
        const lib = ctx.library();
        const ids = new Set(lib.map((e) => 'l:' + e.id));
        for (const k of itemThumbs.keys()) if (k.startsWith('l:') && !ids.has(k)) itemThumbs.delete(k);
        libHead.hidden = libList.hidden = !lib.length;
        libList.replaceChildren(...lib.map((e) => item('l:' + e.id, samplePanel(e.design, e.sampleContent), e.name, 'Saved design', draft.design.presetId === null && sameDesign(draft.design, e.design), () => ctx.pickEntry(e),
            confirmButton('✕', 'Sure?', () => ctx.deleteEntry(e.id), 'btn-small btn-danger rail-del', { 'aria-label': 'Delete saved design ' + e.name, title: 'Delete saved design' }))));

        const c = draft.content;
        const layers = [['Title', 'text', c.title || (draft.design.layout.kind === 'badge' && 'Centre')], ['Subtitle / lines', 'text', c.subtitle || c.body || c.items.length], ['Accent & border', 'shape', true], ['Background', 'style', true], ['Logo', 'layout', c.logo], ['Ticker items', 'motion', draft.design.layout.kind === 'ticker']];
        layerList.replaceChildren(...layers.filter((l) => l[2]).map(([name, sec]) => h('button', { type: 'button', class: 'layer-btn', onClick: () => ctx.openLayer(sec) }, h('span', {}, name), h('span', { class: 'layer-kind' }, sec === 'style' ? 'Fill' : sec === 'shape' ? 'Shape' : 'Text'))));
    }

    const el = h('aside', { class: 'rail', 'aria-label': 'Start from' },
        h('div', { class: 'mono-label' }, 'START FROM'), presetList, libHead, libList,
        button('Import .obspanel…', () => ctx.importFile(), 'btn-small rail-import'),
        h('div', { class: 'mono-label rail-sub' }, 'LAYERS'), layerList);
    refresh();
    return { el, refresh };
}
