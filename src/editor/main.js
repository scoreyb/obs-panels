import './editor.css';
import { normalizeDesign } from '../shared/design.js';
import { exportDesignFile, libraryEntryFromFile, parseDesignFile } from '../shared/designfile.js';
import { newId, normalizeContent, normalizeContentFor, normalizeLibraryEntry } from '../shared/model.js';
import { GENERIC_SAMPLE, applyDesign, applyPreset, getPreset, reconcilePresetId } from '../shared/presets.js';
import { createStore } from '../shared/store.js';
import { button, h, sheet } from '../config/ui.js';
import { createInspector } from './inspector.js';
import { createRail } from './rail.js';
import { createStage } from './stage.js';
import { createTimeline } from './timeline.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);

// ---- store (shared with dock and view) ----
const store = createStore('editor', {
    onState() {
        rail && rail.refresh();
    },
    onError: (m) => showError(m),
});

// ---- draft ----
let panelId = params.get('panel');
let panelMissing = false;
const source = panelId ? store.state.panels.find((p) => p.id === panelId) : null;
if (panelId && !source) {
    panelMissing = true;
    panelId = null;
}
const draft = source
    ? { name: source.name, design: structuredClone(source.design), content: structuredClone(source.content) }
    : { name: 'Untitled design', design: structuredClone(getPreset('classic').design), content: normalizeContent(getPreset('classic').sampleContent) };
let dirty = false;
let live = false;
let libraryId = null;
let liveTimer = null;
// content the editor changed (title, subtitle, body, param:<id>): only these are copied to the panel, so edits made in the dock meanwhile survive
const editedContent = new Set();

const autoHide = () => (panelId && (store.state.panels.find((p) => p.id === panelId) || {}).autoHide) || 0;
// Stress test: long text in the preview only. It is never part of the draft, so it is never saved or pushed.
let stress = false;
function stressContent() {
    const c = draft.content;
    return {
        ...c,
        title: 'Dr. Alexandria Montgomery-Featherstonehaugh III, Chief Executive Officer',
        subtitle: 'Founder and long-serving host of the Weekly Build podcast, live from the studio floor',
        body: Array.from({ length: 6 }, (_, i) => `Line ${i + 1}: a rather long sentence that keeps going so that it has to wrap onto another line`).join('\n'),
        items: [],
        tickerItems: ['Breaking: an extremely long headline that goes on and on to test the ticker speed and spacing', 'Another long headline: please send your questions to the chat with the tag #ask before the break'],
        label: c.label || 'LIVE',
    };
}
// tools (a countdown...) count from the last time the preview was played
let previewAt = Date.now();
const panelObject = () => ({ id: 'draft', name: draft.name, display: true, autoHide: autoHide(), shownAt: previewAt, toolState: {}, design: draft.design, content: stress ? stressContent() : draft.content });

// ---- chrome ----
const errorEl = h('div', { class: 'error-banner', role: 'alert', hidden: true });
function showError(m) {
    errorEl.textContent = m;
    errorEl.hidden = !m;
}
if (panelMissing) showError('That panel no longer exists, so this is a new design. Saving puts it in your design library.');

const statusEl = h('span', { class: 'status', role: 'status' });
function setStatus(text) {
    statusEl.textContent = text;
}
function refreshStatus() {
    if (dirty) setStatus(live && panelId ? 'Live updating · unsaved' : 'Unsaved changes');
}

const nameInput = h('input', { id: 'design-name', class: 'name-input', type: 'text', value: draft.name, 'aria-label': 'Design name', onInput: (e) => { draft.name = e.target.value; dirty = true; refreshStatus(); } });

const SNAP_KEY = 'obsPanels.editor.snap';
let snapOn = true;
try {
    snapOn = localStorage.getItem(SNAP_KEY) !== '0';
} catch (e) {
    /* storage unavailable */
}

const stage = createStage({
    snapEnabled: () => snapOn,
    openTab: (id) => inspector.open(id),
    mutate: (fn, opts) => mutate(fn, opts),
    onOffset(x, y, final) {
        draft.design.layout.offsetX = x;
        draft.design.layout.offsetY = y;
        if (final) commit();
    },
});
const timeline = createTimeline();
const inspector = createInspector({
    onTab: (id) => stage.setGuides(id === 'style'),
    design: () => draft.design,
    set: (path, value, opts) => mutate((d) => {
        const keys = path.split('.');
        const last = keys.pop();
        keys.reduce((o, k) => o[k], d)[last] = value;
    }, opts),
    mutate: (fn, opts) => mutate(fn, opts),
    content: () => draft.content,
    mutateContent: (fn) => mutateContent(fn),
    error: showError,
});

/** Apply a change to the draft design, then normalise, re-render and (optionally) replay or push live. */
function mutate(fn, { replay = false } = {}) {
    showError('');
    fn(draft.design);
    commit({ replay });
}

/** Change the draft's sample content (title, subtitle, lines, field values), remembering what was edited here. */
function mutateContent(fn) {
    showError('');
    const before = structuredClone(draft.content);
    fn(draft.content);
    const after = normalizeContentFor(draft.design, draft.content);
    for (const k of ['title', 'subtitle', 'body']) if (before[k] !== after[k]) editedContent.add(k);
    for (const id of new Set([...Object.keys(before.params), ...Object.keys(after.params)])) if (JSON.stringify(before.params[id]) !== JSON.stringify(after.params[id])) editedContent.add('param:' + id);
    commit();
}

/** Play the entrance again and restart the tools' clocks. */
function replayPreview() {
    previewAt = Date.now();
    stage.render(panelObject());
    stage.replay();
}

function commit({ replay = false } = {}) {
    draft.design = reconcilePresetId(normalizeDesign(draft.design));
    draft.content = normalizeContentFor(draft.design, draft.content);
    dirty = true;
    refreshStatus();
    stage.render(panelObject());
    timeline.update(draft.design, draft.content, autoHide());
    inspector.sync();
    rail && rail.refresh();
    if (replay) replayPreview();
    if (live && panelId) {
        clearTimeout(liveTimer);
        liveTimer = setTimeout(pushToPanel, 80, false);
    }
}

function pushToPanel(withName) {
    if (!store.state.panels.some((p) => p.id === panelId)) {
        showError('The panel was deleted in the dock, so it cannot be updated.');
        return false;
    }
    store.update((s) => {
        const p = s.panels.find((x) => x.id === panelId);
        p.design = structuredClone(draft.design);
        p.content.params = p.content.params || {};
        for (const k of editedContent) {
            if (k.startsWith('param:')) {
                const id = k.slice(6);
                if (id in draft.content.params) p.content.params[id] = structuredClone(draft.content.params[id]);
                else delete p.content.params[id];
            } else p.content[k] = draft.content[k];
        }
        if (withName) p.name = draft.name.trim() || p.name;
    });
    return true;
}

// ---- actions ----
function save() {
    clearTimeout(liveTimer);
    if (panelId) {
        if (!pushToPanel(true)) return;
        dirty = false;
        setStatus('Saved · synced to view');
    } else {
        const name = draft.name.trim() || 'Untitled design';
        store.update((s) => {
            const entry = s.designs.find((d) => d.id === libraryId);
            if (entry) Object.assign(entry, { name, design: { ...structuredClone(draft.design), presetId: null }, sampleContent: normalizeContent(draft.content) });
            else {
                libraryId = newId();
                s.designs.push(normalizeLibraryEntry({ id: libraryId, name, design: draft.design, sampleContent: draft.content, createdAt: Date.now() }));
            }
        });
        dirty = false;
        setStatus('Saved to your designs');
    }
}

function saveAsPreset(name) {
    const clean = name.trim() || draft.name.trim() || 'Untitled design';
    store.update((s) => s.designs.push(normalizeLibraryEntry({ id: newId(), name: clean, design: draft.design, sampleContent: draft.content, createdAt: Date.now() })));
    setStatus(`Saved “${clean}” to your designs`);
}

function download(name, text) {
    try {
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        const a = h('a', { href: url, download: name.replace(/[^\w.-]+/g, '_') + '.obspanel' });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
        /* downloads can be blocked inside OBS docks: the sheet still shows the text */
    }
}

function exportSheet() {
    const json = exportDesignFile({ name: draft.name, design: draft.design, sampleContent: draft.content });
    download(draft.name || 'design', json);
    const area = h('textarea', { class: 'input mono', rows: 12, readOnly: true, 'aria-label': 'Design file contents' }, json);
    const msg = h('p', { class: 'muted', role: 'status' }, 'A download was started. If nothing was saved (OBS docks often block downloads), copy this text into a file named something.obspanel.');
    sheet('Export .obspanel', area, h('div', { class: 'actions' }, button('Copy', async () => {
        area.select();
        try { await navigator.clipboard.writeText(json); msg.textContent = 'Copied.'; } catch (e) { document.execCommand && document.execCommand('copy'); msg.textContent = 'Selected: press Ctrl/Cmd+C to copy.'; }
    }, 'btn-small btn-amber'), button('Download again', () => download(draft.name || 'design', json), 'btn-small')), msg);
}

function importSheet() {
    const area = h('textarea', { class: 'input mono', rows: 8, 'aria-label': 'Design file contents', placeholder: 'Paste the contents of a .obspanel file here' });
    const msg = h('p', { class: 'muted', role: 'status' });
    const file = h('input', { type: 'file', accept: '.obspanel,.json,application/json', class: 'input', 'aria-label': 'Choose a .obspanel file', onChange: (e) => { const f = e.target.files[0]; if (f) f.text().then((t) => (area.value = t)); } });
    sheet('Import .obspanel', file, area, h('div', { class: 'actions' }, button('Add to my designs', () => {
        try {
            const entry = libraryEntryFromFile(parseDesignFile(area.value));
            store.update((s) => s.designs.push(entry));
            msg.textContent = `Added “${entry.name}” to your designs.`;
        } catch (e) {
            msg.textContent = 'Import failed: ' + e.message;
        }
    }, 'btn-small btn-amber')), msg);
}

function replaceDesign(design, sample, preset, name = preset && preset.name) {
    // content is kept when editing a panel; a new design adopts the sample content
    const tmp = { design: draft.design, content: draft.content };
    if (!panelId) tmp.content = {};
    if (preset) applyPreset(tmp, preset.id);
    else applyDesign(tmp, design, sample);
    draft.design = tmp.design;
    draft.content = normalizeContent(tmp.content);
    if (!panelId && !dirtyName && name) nameInput.value = draft.name = name;
    commit({ replay: true });
}
let dirtyName = false;
nameInput.addEventListener('input', () => (dirtyName = true));

const rail = createRail({
    draft: () => draft,
    library: () => store.state.designs,
    pickPreset: (p) => replaceDesign(p.design, p.sampleContent, p),
    pickEntry: (e) => replaceDesign(e.design, e.sampleContent || GENERIC_SAMPLE, null, e.name),
    deleteEntry: (id) => store.update((s) => { s.designs = s.designs.filter((d) => d.id !== id); }),
    importFile: importSheet,
    openLayer: (sec) => inspector.open(sec),
});

// ---- header ----
const saveAsRow = h('form', { class: 'saveas', hidden: true, onSubmit: (e) => { e.preventDefault(); saveAsPreset(saveAsInput.value); saveAsRow.hidden = true; } });
const saveAsInput = h('input', { class: 'input', type: 'text', 'aria-label': 'Preset name', placeholder: 'Name for this preset' });
saveAsRow.append(h('label', { for: 'saveas-name' }, 'Save as preset'), saveAsInput, h('button', { type: 'submit', class: 'btn btn-small btn-amber' }, 'Save'), button('Cancel', () => (saveAsRow.hidden = true), 'btn-small'));
saveAsInput.id = 'saveas-name';
saveAsInput.addEventListener('keydown', (e) => e.key === 'Escape' && (saveAsRow.hidden = true));

const header = h('header', { class: 'ehead' },
    h('a', { class: 'back', href: 'config.html' }, h('span', { 'aria-hidden': 'true' }, '‹ '), 'Dock'),
    h('div', { class: 'title-block' }, h('label', { class: 'mono-label', for: 'design-name' }, 'DESIGN'), nameInput),
    statusEl,
    h('div', { class: 'head-actions' },
        button('▶ Preview in', () => replayPreview(), 'btn-small'),
        button('Preview out', () => stage.out(), 'btn-small'),
        button('Export .obspanel', exportSheet, 'btn-small'),
        button('Save as preset', () => { saveAsRow.hidden = false; saveAsInput.value = draft.name; saveAsInput.focus(); saveAsInput.select(); }, 'btn-small'),
        button('Save design', save, 'btn-small btn-amber')));

// ---- centre ----
const modeBtns = [['scene', 'Scene preview'], ['checker', 'Checkerboard']].map(([m, label]) => h('button', { type: 'button', class: 'seg', 'aria-pressed': String(m === 'scene'), onClick: () => { stage.setMode(m); modeBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(['scene', 'checker'][i] === m))); } }, label));
const liveInput = h('input', { id: 'live-update', type: 'checkbox', disabled: !panelId, onChange: (e) => { live = e.target.checked; if (live && dirty) pushToPanel(false); refreshStatus(); } });
const toolbar = h('div', { class: 'stage-tools' },
    h('span', {}, '1920 × 1080 output'), h('span', {}, '·'), h('span', {}, 'Safe area guide'),
    h('label', { class: 'switch', for: 'snap-toggle', title: 'Snap to screen edges, centre and safe area while dragging (Shift = free)' }, h('input', { id: 'snap-toggle', type: 'checkbox', checked: snapOn, onChange: (e) => { snapOn = e.target.checked; try { localStorage.setItem(SNAP_KEY, snapOn ? '1' : '0'); } catch (err) { /* ignore */ } } }), h('span', {}, 'Snap')),
    h('label', { class: 'switch', for: 'stress-toggle', title: 'Preview with long text to see how the design copes. Never saved.' }, h('input', { id: 'stress-toggle', type: 'checkbox', onChange: (e) => { stress = e.target.checked; stage.setStress(stress); stage.render(panelObject()); } }), h('span', {}, 'Stress test')),
    h('label', { class: 'switch live-switch', for: 'live-update', title: panelId ? 'Push every change to the panel straight away' : 'Only available when editing a panel' }, liveInput, h('span', {}, 'Live update')),
    h('div', { class: 'segmented' }, ...modeBtns));
const centre = h('main', { class: 'centre' }, toolbar, stage.view, timeline.el, h('p', { class: 'hint' }, 'Click the panel to style it. Drag to move: snaps to guides and an 8 px grid, hold Shift for free 1 px moves. Arrow keys nudge 1 px (Shift: 10).'));

app.append(header, saveAsRow, errorEl, h('div', { class: 'elayout' }, rail.el, centre, h('aside', { class: 'insp', 'aria-label': 'Design inspector' }, inspector.el)));

// Ctrl/Cmd+S saves, scoped to this document
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
    }
});

store.start();
dirty = false;
setStatus(panelId ? 'Editing a panel · changes reach the view when you save' : 'New design');
stage.render(panelObject());
timeline.update(draft.design, draft.content, autoHide());
inspector.sync();
rail.refresh();
requestAnimationFrame(() => replayPreview());
