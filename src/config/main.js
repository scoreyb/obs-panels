import './config.css';
import { cueAfter, nextCueIndex } from '../shared/cue.js';
import { defaultPanel, newId, panelFromDesign, setDisplay } from '../shared/model.js';
import { createStore } from '../shared/store.js';
import { createCard } from './card.js';
import { openBackup, openPresetPicker } from './sheets.js';
import { button, h, icon } from './ui.js';

const app = document.getElementById('app');
const LINK_TIMEOUT = 7000;
const LINK_GRACE = 5000;
const startedAt = Date.now();

const ui = { selected: null, filter: 'all' };
/** @type {Map<string, ReturnType<typeof createCard>>} */
const cards = new Map();

// ---- static chrome ----
const linkPill = h('div', { class: 'link-pill', role: 'status' }, icon('warn'), 'View not responding');
linkPill.hidden = true;
const errorEl = h('div', { class: 'error-banner', role: 'alert', hidden: true });
const liveInfo = h('div', { class: 'live-info' });
const nextName = h('span', {});
const cueBtn = h('button', { type: 'button', class: 'cue', onClick: cueNext }, h('span', { class: 'cue-text' }, h('span', { class: 'cue-label' }, 'NEXT CUE'), nextName), icon('play'));
const clearBtn = button('Clear all', hideAll, 'clear');
const listEl = h('div', { class: 'rundown' });
const filterBtns = ['all', 'live'].map((f) => h('button', { type: 'button', class: 'seg', 'aria-pressed': String(f === ui.filter), onClick: () => { ui.filter = f; syncFilter(); renderAll(); } }, f === 'all' ? 'All' : 'Live'));

function syncFilter() {
    filterBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(['all', 'live'][i] === ui.filter)));
}

app.append(
    h('div', { class: 'sticky-top' },
        h('header', { class: 'top' }, h('div', { class: 'brand' }, icon('logo'), h('span', { class: 'brand-name' }, 'OBS Panels')), linkPill),
        errorEl,
        h('section', { class: 'onair' }, h('div', { class: 'section-head' }, h('span', { class: 'mono-label' }, 'ON AIR'), liveInfo), h('div', { class: 'cue-row' }, cueBtn, clearBtn))),
    h('section', { class: 'rundown-head' }, h('span', { class: 'mono-label' }, 'RUNDOWN'), h('div', { class: 'segmented', role: 'group', 'aria-label': 'Filter' }, ...filterBtns)),
    listEl,
    h('footer', { class: 'foot' },
        button('+ From preset', () => openPresetPicker(addPanel, store.state.designs, addDesignPanel), ''),
        h('a', { class: 'btn', href: 'editor.html' }, 'Design editor'),
        button('Import / export', () => openBackup({ getState: () => store.state, addPanels: (ps, ds = []) => store.update((s) => { s.panels.push(...ps); s.designs.push(...ds); }), clearAll: () => store.update((s) => { s.panels = []; s.cue = 0; }) }), '')),
);

function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = !message;
}

// ---- store ----
const store = createStore('dock', {
    onState() {
        renderAll();
    },
    onError: showError,
});

const get = (id) => store.state.panels.find((p) => p.id === id);
const indexOf = (id) => store.state.panels.findIndex((p) => p.id === id);

const ctx = {
    get,
    indexOf,
    count: () => store.state.panels.length,
    error: showError,
    library: () => store.state.designs,
    /** Tally: flip a panel; taking one live moves the cue to the panel after it. */
    toggleLive(id) {
        store.update((s) => {
            const i = s.panels.findIndex((p) => p.id === id);
            if (i < 0) return;
            setDisplay(s.panels[i], !s.panels[i].display);
            if (s.panels[i].display) s.cue = cueAfter(i, s.panels.length);
        });
    },
    toggle(id) {
        ui.selected = ui.selected === id ? null : id;
        for (const [cid, card] of cards) card.setSelected(cid === ui.selected);
    },
    edit(id, mutator) {
        showError('');
        store.update((s) => {
            const p = s.panels.find((x) => x.id === id);
            if (p) mutator(p);
        });
    },
    act(action, id) {
        store.update((s) => {
            const i = s.panels.findIndex((p) => p.id === id);
            if (i < 0) return;
            if (action === 'delete') s.panels.splice(i, 1);
            else if (action === 'duplicate') {
                const copy = structuredClone(s.panels[i]);
                copy.id = newId();
                copy.name = copy.name + ' copy';
                copy.display = false;
                copy.shownAt = null;
                copy.toolState = {};
                s.panels.splice(i + 1, 0, copy);
                ui.selected = copy.id;
            } else if (action === 'up' && i > 0) [s.panels[i - 1], s.panels[i]] = [s.panels[i], s.panels[i - 1]];
            else if (action === 'down' && i < s.panels.length - 1) [s.panels[i + 1], s.panels[i]] = [s.panels[i], s.panels[i + 1]];
        });
        for (const [cid, card] of cards) card.setSelected(cid === ui.selected);
    },
};

// ---- rendering ----
function renderAll() {
    const panels = store.state.panels;
    const ids = new Set(panels.map((p) => p.id));
    for (const [id, card] of cards) {
        if (!ids.has(id)) {
            card.el.remove();
            cards.delete(id);
        }
    }
    if (ui.selected && !ids.has(ui.selected)) ui.selected = null;

    const shown = [];
    panels.forEach((p, i) => {
        let card = cards.get(p.id);
        if (!card) {
            card = createCard(p.id, ctx);
            cards.set(p.id, card);
            if (p.id === ui.selected) card.setSelected(true);
        }
        card.update(p, i);
        if (ui.filter === 'all' || p.display) shown.push(card.el);
    });
    listEl.replaceChildren(...(shown.length ? shown : [h('p', { class: 'empty' }, panels.length ? 'Nothing is live.' : 'No panels yet. Add one with “+ From preset”.')]));

    const live = panels.filter((p) => p.display).length;
    liveInfo.textContent = `${live} of ${panels.length} live`;
    const nextIdx = nextCueIndex(panels, store.state.cue);
    nextName.textContent = nextIdx >= 0 ? panels[nextIdx].name : panels.length ? 'All live' : 'No panels';
    cueBtn.disabled = nextIdx < 0;
    clearBtn.disabled = live === 0;
}

// ---- toolbar actions ----
function addDesignPanel(entry) {
    addPanel(null, panelFromDesign(entry));
}

function addPanel(presetId = 'classic', made = null) {
    const panel = made || defaultPanel(presetId);
    ui.selected = panel.id;
    store.update((s) => s.panels.push(panel));
    for (const [cid, card] of cards) card.setSelected(cid === ui.selected);
    cards.get(panel.id)?.el.scrollIntoView({ block: 'nearest' });
}

function hideAll() {
    store.update((s) => s.panels.forEach((p) => setDisplay(p, false)));
}

/** Show the next panel in list order and hide all others (a simple cue list). */
function cueNext() {
    store.update((s) => {
        const i = nextCueIndex(s.panels, s.cue);
        if (i < 0) return;
        s.panels.forEach((p, idx) => setDisplay(p, idx === i));
        s.cue = cueAfter(i, s.panels.length);
    });
}

// ---- link indicator: silent while the view answers, a red pill when it stops ----
function updateLink() {
    const now = Date.now();
    const answering = store.link.lastPong && now - store.link.lastPong < LINK_TIMEOUT;
    linkPill.hidden = answering || now - startedAt < LINK_GRACE;
}
setInterval(() => {
    store.ping();
    updateLink();
}, 2000);
// live readouts (countdowns) on the cards
setInterval(() => {
    for (const [id, card] of cards) card.tick(get(id));
}, 500);

store.start();
store.ping();
