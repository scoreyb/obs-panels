// One rundown card: header row (number, live thumbnail, name, meta, tally) plus an expandable body.

import { applyDesign, applyPreset, PRESETS, samplePanel } from '../shared/presets.js';
import { fileToDataUrl } from './image.js';
import { button, confirmButton, field, h, svg, textArea, textInput } from './ui.js';
import { createThumb, updateThumb } from './thumb.js';
import { paramControl } from './paramfields.js';
import { paramValues, templateLookup } from '../shared/params.js';
import { formatValue } from '../shared/template.js';
import { getTool, resolveToolConfig } from '../tools/index.js';
import { createToolset } from '../tools/runtime.js';

const designChip = (label, thumb, pressed, onClick) =>
    h('button', { type: 'button', class: 'chip', title: label, 'aria-label': 'Look: ' + label, 'aria-pressed': String(pressed), onClick }, thumb, h('span', {}, label));

const WARN = "Text doesn't fit this design";
const warnIcon = () => svg('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': 'true' },
    svg('path', { d: 'M8 2L15 14H1Z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    svg('path', { d: 'M8 6.5v3.2M8 11.6v.4', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
const FIT_NOTE = { clipped: () => 'Part of the text is cut off.' };

export const anchorLabel = (a) => (a === 'center' ? 'Centre' : a.replace('-', ' ').replace(/^./, (c) => c.toUpperCase()));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const presetName = (panel) => (PRESETS.find((p) => p.id === panel.design.presetId) || { name: 'Custom' }).name;
export const metaParts = (panel) => [presetName(panel), anchorLabel(panel.design.layout.anchor), cap(panel.design.animation.in)];

const lines = (v) => v.split('\n').filter((l) => l.trim() !== '');
const AUTO_HIDE = [[0, 'Off'], [8, '8 s'], [15, '15 s'], [30, '30 s']];

/** URL input plus file picker, storing images as data URLs. */
function imageField(id, label, value, onValue, ctx) {
    const url = textInput(id, value.startsWith('data:') ? '' : value, (v) => onValue(v), { placeholder: value.startsWith('data:') ? '(uploaded image)' : 'Image URL or upload' });
    const file = h('input', {
        type: 'file',
        accept: 'image/*',
        class: 'visually-hidden',
        id: id + '-file',
        onChange: async (e) => {
            const f = e.target.files[0];
            if (!f) return;
            try {
                onValue(await fileToDataUrl(f));
                url.value = '';
                url.placeholder = '(uploaded image)';
            } catch (err) {
                ctx.error(err.message);
            }
        },
    });
    const pick = h('label', { class: 'btn btn-small', for: id + '-file', tabindex: 0, onKeydown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), file.click()) }, 'Upload');
    const clear = button('Clear', () => { onValue(''); url.value = ''; url.placeholder = 'Image URL or upload'; }, 'btn-small btn-quiet');
    return field(label, h('div', { class: 'inline' }, url, pick, clear, file), id);
}

/**
 * @param ctx { get(id), edit(id, mutator), act(action, id), toggle(id), indexOf(id), count(), error(msg) }
 */
export function createCard(id, ctx) {
    const first = ctx.get(id);
    const num = h('span', { class: 'num' });
    const thumb = createThumb(first);
    const nameEl = h('span', { class: 'name' });
    const metaEl = h('span', { class: 'meta' });
    const readout = h('span', { class: 'readout', role: 'timer', hidden: true });
    const main = h('button', { type: 'button', class: 'card-main', 'aria-expanded': 'false', onClick: () => ctx.toggle(id) }, nameEl, metaEl, readout);
    const warn = h('span', { class: 'fit-warn', role: 'img', 'aria-label': WARN, title: WARN, hidden: true }, warnIcon());
    const tally = h('button', { type: 'button', class: 'tally', 'aria-pressed': 'false', onClick: () => ctx.toggleLive(id) });
    const host = h('div', { class: 'card-body-host' });
    const el = h('div', { class: 'card', 'data-id': id }, h('div', { class: 'card-row' }, num, h('div', { class: 'thumb-wrap' }, thumb, warn), main, tally), host);
    let selected = false;
    let fit = null;
    let note = null;
    let bodySig = null; // the design's params as last built into the body
    function showFit() {
        const bad = !!fit && fit.overflow && fit.cut; // shrunk or scrolling text still reads fine: only cut-off text is a problem
        warn.hidden = !bad;
        if (note) {
            note.hidden = !bad;
            if (bad) note.lastChild.textContent = `${WARN}. ${(FIT_NOTE[fit.state] || (() => ''))(fit)} Shorten the text or change the design's \u201cIf text doesn't fit\u201d setting.`;
        }
    }
    thumb._slot.addEventListener('panelfit', (e) => {
        fit = e.detail;
        showFit();
    });

    // a countdown's time left, for a live panel (the dock ticks this twice a second)
    let toolsSig = '';
    let toolset = null;
    function tick(panel) {
        const cd = panel && panel.display && panel.design.tools.find((t) => t.kind === 'countdown');
        if (!cd) {
            readout.hidden = true;
            return;
        }
        const sig = JSON.stringify([panel.design.tools, panel.design.params, panel.content.params, panel.shownAt]);
        if (sig !== toolsSig) {
            toolsSig = sig;
            toolset = createToolset(panel.design, panel, { shownAt: typeof panel.shownAt === 'number' ? panel.shownAt : Date.now() });
        }
        const v = toolset.values();
        readout.textContent = v[cd.id + '.done'] ? 'Done' : formatValue(v[cd.id + '.remaining'], 'time') + ' left';
        readout.hidden = false;
    }

    function update(panel, index) {
        num.textContent = String(index + 1).padStart(2, '0');
        nameEl.textContent = panel.name;
        metaEl.replaceChildren(...metaParts(panel).flatMap((t, i) => (i ? [h('span', { 'aria-hidden': 'true' }, '·'), h('span', {}, t)] : [h('span', {}, t)])));
        tally.textContent = panel.display ? 'LIVE' : 'OFF';
        tally.setAttribute('aria-pressed', String(panel.display));
        tally.setAttribute('aria-label', `On air: ${panel.name}`);
        el.classList.toggle('live', panel.display);
        fit = updateThumb(thumb, panel);
        showFit();
        tick(panel);
        // the design's settings changed (edited in the design editor): rebuild the Settings fields
        if (selected && bodySig !== null && bodySig !== JSON.stringify([panel.design.params, panel.design.tools])) rebuild();
    }

    function buildBody() {
        const panel = ctx.get(id);
        const c = panel.content;
        const d = panel.design;
        const set = (fn) => ctx.edit(id, fn);
        const uid = (n) => `${id}-${n}`;
        bodySig = JSON.stringify([d.params, d.tools]);
        const custom = d.presetId === null;
        note = h('p', { class: 'fit-note', role: 'status', hidden: true }, warnIcon(), h('span', {}));
        const fields = [field('Name', textInput(uid('name'), panel.name, (v) => set((p) => (p.name = v.trim() || p.name))), uid('name'))];

        // look picker: compact thumbnail chips
        const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Look' });
        for (const pr of PRESETS) {
            const sample = { ...panel, design: pr.design, content: { ...pr.sampleContent, imageWidth: 400 } };
            chips.append(
                h('button', {
                    type: 'button', class: 'chip', title: pr.name, 'aria-label': 'Look: ' + pr.name, 'aria-pressed': String(d.presetId === pr.id),
                    onClick: () => { ctx.edit(id, (p) => applyPreset(p, pr.id)); rebuild(); },
                }, createThumb(sample, 'thumb chip-thumb'), h('span', {}, pr.name)),
            );
        }
        const mine = ctx.library();
        const chipBox = h('div', { class: 'chip-groups' }, chips);
        if (mine.length) {
            const own = h('div', { class: 'chips', role: 'group', 'aria-label': 'Your designs' });
            for (const entry of mine) own.append(designChip(entry.name, createThumb(samplePanel(entry.design, entry.sampleContent), 'thumb chip-thumb'), false, () => { ctx.edit(id, (p) => applyDesign(p, entry.design, entry.sampleContent || undefined)); rebuild(); }));
            chipBox.append(h('span', { class: 'sub-label' }, 'Your designs'), own);
        }
        fields.push(h('div', { class: 'field' }, h('span', { class: 'label' }, 'Look'), chipBox));

        const kind = d.layout.kind;
        fields.push(note);
        if (kind === 'ticker') {
            fields.push(field('Tag', textInput(uid('label'), c.label, (v) => set((p) => (p.content.label = v)), { placeholder: 'LIVE' }), uid('label')));
            fields.push(field('Items', textArea(uid('ticker'), c.tickerItems.join('\n'), 4, (v) => set((p) => (p.content.tickerItems = lines(v))), { placeholder: 'One headline per line' }), uid('ticker')));
        } else if (kind === 'badge') {
            fields.push(field('Ring text', textInput(uid('label'), c.label, (v) => set((p) => (p.content.label = v)), { placeholder: 'SPONSORED BY' }), uid('label')));
            fields.push(field('Centre text', textInput(uid('title'), c.title, (v) => set((p) => (p.content.title = v)), { placeholder: 'Shown when there is no logo' }), uid('title')));
            fields.push(imageField(uid('logo'), 'Logo', c.logo, (v) => set((p) => (p.content.logo = v)), ctx));
        } else {
            fields.push(field('Title', textInput(uid('title'), c.title, (v) => set((p) => (p.content.title = v))), uid('title')));
            fields.push(field('Subtitle', textInput(uid('subtitle'), c.subtitle, (v) => set((p) => (p.content.subtitle = v))), uid('subtitle')));
            if (c.body || custom || d.presetId === 'glass') fields.push(field('Lines', textArea(uid('body'), c.body, 4, (v) => set((p) => (p.content.body = v)), { placeholder: 'Paragraph or several lines' }), uid('body')));
            if (c.items.length || custom) fields.push(field('Bullets', textArea(uid('items'), c.items.join('\n'), 3, (v) => set((p) => (p.content.items = lines(v))), { placeholder: 'One bullet per line' }), uid('items')));
            if (c.logo || custom) fields.push(imageField(uid('logo'), 'Logo', c.logo, (v) => set((p) => (p.content.logo = v)), ctx));
            if (c.image || custom) fields.push(imageField(uid('image'), 'Image', c.image, (v) => set((p) => (p.content.image = v)), ctx));
        }

        // settings declared by the design (design.params); values live on the panel
        if (d.params.length) {
            const values = paramValues(d, panel);
            fields.push(h('h3', { class: 'sub-head' }, 'Settings'));
            for (const prm of d.params) {
                const cid = uid('param-' + prm.id);
                fields.push(field(prm.label, paramControl(prm, values[prm.id], (v) => set((p) => { p.content.params = { ...(p.content.params || {}), [prm.id]: v }; }), cid), cid));
            }
        }

        // counters: buttons for each counter tool in the design; the count is kept on the panel
        const counters = d.tools.filter((t) => t.kind === 'counter');
        if (counters.length) {
            fields.push(h('h3', { class: 'sub-head' }, 'Counters'));
            for (const t of counters) {
                const mod = getTool('counter');
                const shown = h('output', { class: 'count', 'aria-live': 'polite' });
                const cur = () => {
                    const p = ctx.get(id);
                    return createToolset(p.design, p, {}).values()[t.id + '.count'];
                };
                shown.textContent = formatValue(cur());
                const btns = mod.actions.map(([action, label]) => h('button', { type: 'button', class: 'btn btn-small', 'aria-label': `${label} ${t.id}`, onClick: () => {
                    set((p) => {
                        const cfg = resolveToolConfig(mod, t, templateLookup(p.design, p));
                        const state = (p.toolState || {})[t.id] || {};
                        p.toolState = { ...(p.toolState || {}), [t.id]: mod.act(action, cfg, state) };
                    });
                    shown.textContent = formatValue(cur());
                } }, label));
                fields.push(h('div', { class: 'field' }, h('span', { class: 'label' }, t.id), h('div', { class: 'inline' }, ...btns, shown)));
            }
        }

        // auto-hide
        const sync = (secs) => hideBtns.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.secs) === secs)));
        const hideBtns = AUTO_HIDE.map(([secs, label]) =>
            h('button', { type: 'button', class: 'chip-btn', 'data-secs': secs, onClick: () => { set((p) => (p.autoHide = secs)); customHide.value = ''; sync(secs); } }, label),
        );
        const customHide = h('input', {
            type: 'number', min: 1, max: 3600, class: 'input input-small', 'aria-label': 'Custom auto-hide in seconds', placeholder: 'custom s',
            value: AUTO_HIDE.some((a) => a[0] === panel.autoHide) ? '' : String(panel.autoHide),
            onInput: (e) => { const n = Math.max(0, Math.round(Number(e.target.value) || 0)); set((p) => (p.autoHide = n)); sync(n); },
        });
        sync(panel.autoHide);
        fields.push(h('div', { class: 'field' }, h('span', { class: 'label' }, 'Auto-hide'), h('div', { class: 'inline' }, ...hideBtns, customHide)));

        const index = ctx.indexOf(id);
        const actions = h('div', { class: 'actions' },
            h('a', { class: 'btn btn-amber btn-small', href: 'editor.html?panel=' + encodeURIComponent(id) }, 'Edit design'),
            button('Duplicate', () => ctx.act('duplicate', id), 'btn-small'),
            button('↑', () => ctx.act('up', id), 'btn-small', { 'aria-label': 'Move up', title: 'Move up', disabled: index <= 0 }),
            button('↓', () => ctx.act('down', id), 'btn-small', { 'aria-label': 'Move down', title: 'Move down', disabled: index >= ctx.count() - 1 }),
            confirmButton('Delete', 'Sure?', () => ctx.act('delete', id), 'btn-small btn-danger push-right', { 'aria-label': 'Delete panel' }),
        );
        queueMicrotask(showFit);
        return h('div', { class: 'card-body' }, ...fields, actions);
    }

    function rebuild() {
        if (selected) host.replaceChildren(buildBody());
    }

    function setSelected(v) {
        selected = v;
        el.classList.toggle('selected', v);
        main.setAttribute('aria-expanded', String(v));
        host.replaceChildren(...(v ? [buildBody()] : []));
    }

    update(first, ctx.indexOf(id));
    return { el, update, setSelected, rebuild, tick };
}
