import './view.css';
import { createStore } from '../shared/store.js';
import { applyPanel, createPanelElement, disposePanel, fitStage, playPanel } from './render.js';

const container = document.querySelector('.container');
const logEl = document.querySelector('.log');

/** @type {Map<string, {el: HTMLElement, shown: boolean, timer: number|null}>} */
const entries = new Map();
let firstApply = true;
let debug = false;

// panels are designed in a 1920x1080 frame; scale it to whatever size the browser source has
const fit = () => fitStage(container, window.innerWidth, window.innerHeight);
window.addEventListener('resize', fit);
fit();

function log(...args) {
    if (!debug) return;
    logEl.append(Object.assign(document.createElement('div'), { textContent: args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ') }));
}

function apply(state) {
    const animate = !firstApply;
    const live = new Set(state.panels.map((p) => p.id));

    for (const [id, entry] of entries) {
        if (live.has(id)) continue;
        if (entry.timer) clearTimeout(entry.timer);
        disposePanel(entry.el);
        entry.el.remove();
        entries.delete(id);
    }

    state.panels.forEach((panel, index) => {
        let entry = entries.get(panel.id);
        if (!entry) {
            entry = { el: createPanelElement(), shown: false, timer: null };
            entries.set(panel.id, entry);
            container.append(entry.el);
        }
        applyPanel(entry.el, panel, index + 1);

        if (panel.display && !entry.shown) {
            entry.shown = true;
            playPanel(entry.el, panel, true, animate);
            if (panel.autoHide > 0) {
                entry.timer = setTimeout(() => autoHide(panel.id), panel.autoHide * 1000);
            }
        } else if (!panel.display && entry.shown) {
            entry.shown = false;
            if (entry.timer) clearTimeout(entry.timer);
            entry.timer = null;
            playPanel(entry.el, panel, false, animate);
        }
    });
    firstApply = false;
}

function autoHide(id) {
    const entry = entries.get(id);
    if (entry) entry.timer = null;
    store.update((s) => {
        const p = s.panels.find((x) => x.id === id);
        if (p) p.display = false;
    });
}

const store = createStore('view', {
    onState(state, origin) {
        log(origin, 'state rev', state.rev);
        apply(state);
    },
    onCommand(name) {
        log('command', name);
        if (name === 'reload') window.location.reload();
        else if (name === 'debug') {
            debug = !debug;
            if (!debug) logEl.replaceChildren();
        }
    },
    onError(message) {
        console.warn(message);
    },
});

store.start();
