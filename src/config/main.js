import './config.css';
import { KINDS, defaultPanel, exportJson, newId, parseImport } from '../shared/model.js';
import { createStore } from '../shared/store.js';
import { buildPanelCard } from './panelCard.js';
import { button, confirmButton, h, select } from './ui.js';

const app = document.getElementById('app');
const openIds = new Set();
let newKind = 'lower-third';

const listEl = h('div', { class: 'panels' });
const errorEl = h('div', { class: 'error-banner alert alert-danger py-1 px-2', hidden: true });
const linkEl = h('span', { class: 'link unknown' }, 'checking view…');
const backupText = h('textarea', { rows: 8, class: 'form-control form-control-sm', placeholder: 'Exported JSON appears here. Paste JSON here and press Import to add panels.' });
const backupMsg = h('span', { class: 'small text-secondary' });

function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = !message;
}

const store = createStore('dock', {
    onState(state, origin) {
        if (origin === 'remote' && sameStructure(state)) syncLive(state);
        else renderList();
    },
    onError: showError,
});

let renderedIds = [];
function sameStructure(state) {
    return state.panels.length === renderedIds.length && state.panels.every((p, i) => p.id === renderedIds[i]);
}

/** Cheap refresh for remote changes that don't alter the list (e.g. an auto-hide timer fired). */
function syncLive(state) {
    for (const p of state.panels) {
        const card = listEl.querySelector(`[data-id="${p.id}"]`);
        if (!card) continue;
        card.classList.toggle('live', p.display);
        card.querySelector('.show-switch').checked = p.display;
    }
}

const get = (id) => store.state.panels.find((p) => p.id === id);

const ctx = {
    get,
    isOpen: (id) => openIds.has(id),
    setOpen: (id, open) => (open ? openIds.add(id) : openIds.delete(id)),
    error: showError,
    edit(id, mutator, { rerender = true } = {}) {
        showError('');
        store.update(
            (s) => {
                const p = s.panels.find((x) => x.id === id);
                if (p) mutator(p);
            },
            { silent: true },
        );
        const p = get(id);
        const card = listEl.querySelector(`[data-id="${id}"]`);
        if (card && p) card.classList.toggle('live', p.display);
        if (rerender) renderList();
    },
    act(action, id) {
        store.update((s) => {
            const i = s.panels.findIndex((p) => p.id === id);
            if (i < 0) return;
            if (action === 'delete') s.panels.splice(i, 1);
            else if (action === 'duplicate') {
                const copy = structuredClone(s.panels[i]);
                copy.id = newId();
                copy.display = false;
                s.panels.splice(i + 1, 0, copy);
                openIds.add(copy.id);
            } else if (action === 'up' && i > 0) [s.panels[i - 1], s.panels[i]] = [s.panels[i], s.panels[i - 1]];
            else if (action === 'down' && i < s.panels.length - 1) [s.panels[i + 1], s.panels[i]] = [s.panels[i], s.panels[i + 1]];
        });
    },
};

function renderList() {
    const panels = store.state.panels;
    renderedIds = panels.map((p) => p.id);
    listEl.replaceChildren(
        ...(panels.length ? panels.map((p, i) => buildPanelCard(p, i, panels.length, ctx)) : [h('p', { class: 'text-secondary text-center my-4' }, 'No panels yet. Add one below.')]),
    );
}

// ---- toolbar actions ----
function addPanel() {
    const panel = defaultPanel(newKind);
    openIds.add(panel.id);
    store.update((s) => s.panels.push(panel));
}

function hideAll() {
    store.update((s) => s.panels.forEach((p) => (p.display = false)));
}

/** Show the next panel in list order and hide all others (a simple cue list). */
function cueNext() {
    store.update((s) => {
        if (!s.panels.length) return;
        const i = s.cue % s.panels.length;
        s.panels.forEach((p, idx) => (p.display = idx === i));
        s.cue = (i + 1) % s.panels.length;
    });
}

function doExport() {
    backupText.value = exportJson(store.state);
    backupText.select();
    backupMsg.textContent = 'Copy this text to back it up.';
}

function doImport() {
    try {
        const panels = parseImport(backupText.value);
        store.update((s) => s.panels.push(...panels));
        backupMsg.textContent = `Imported ${panels.length} panel(s).`;
    } catch (e) {
        backupMsg.textContent = 'Import failed: ' + e.message;
    }
}

function loadFile(e) {
    const f = e.target.files[0];
    if (f) f.text().then((t) => (backupText.value = t));
}

app.append(
    h(
        'div',
        { class: 'toolbar' },
        button('Next ▶', cueNext, 'btn-primary', { title: 'Show the next panel in the list and hide the others' }),
        button('Hide all', hideAll, 'btn-outline-warning'),
        button('Reload view', () => store.command('reload'), 'btn-outline-secondary', { title: 'Reload the browser source' }),
        button('Debug', () => store.command('debug'), 'btn-outline-secondary', { title: 'Toggle a message log in the view' }),
        linkEl,
    ),
    errorEl,
    listEl,
    h(
        'div',
        { class: 'toolbar mt-2' },
        select('lower-third', KINDS, (v) => (newKind = v)),
        button('Add panel', addPanel, 'btn-primary'),
    ),
    h(
        'details',
        { class: 'mt-3' },
        h('summary', {}, 'Backup, import & reset'),
        h('div', { class: 'mt-2' }, backupText, h('div', { class: 'toolbar mt-1' }, button('Export', doExport), button('Import', doImport), h('input', { type: 'file', accept: '.json,application/json', class: 'form-control form-control-sm w-auto', onChange: loadFile }), backupMsg)),
        h('div', { class: 'mt-2' }, confirmButton('Delete all panels', 'Really delete everything?', () => store.update((s) => { s.panels = []; s.cue = 0; }))),
    ),
);

// ---- link indicator ----
function updateLink() {
    const age = Date.now() - store.link.lastPong;
    if (store.link.lastPong && age < 6000) {
        linkEl.className = 'link ok';
        linkEl.textContent = 'view connected (' + [...store.link.via].join(' + ') + ')';
        linkEl.title = '';
    } else {
        linkEl.className = 'link bad';
        linkEl.textContent = 'no view detected';
        linkEl.title = 'Add view.html as a Browser Source and load it from the same origin (same host, or same folder) as this dock.';
    }
}
setInterval(() => {
    store.ping();
    setTimeout(updateLink, 700);
}, 3000);

store.start();
store.ping();
setTimeout(updateLink, 700);
