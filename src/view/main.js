import './view.css';
import { createStore } from '../shared/store.js';
import { applyPanel, createPanelElement, keyframes } from './render.js';

const container = document.querySelector('.container');
const logEl = document.querySelector('.log');

/** @type {Map<string, {el: HTMLElement, shown: boolean, timer: number|null, anim: Animation|null}>} */
const entries = new Map();
let firstApply = true;
let debug = false;

function log(...args) {
    if (!debug) return;
    logEl.append(Object.assign(document.createElement('div'), { textContent: args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ') }));
}

function play(entry, panel, entering, animate) {
    const type = entering ? panel.animation.in : panel.animation.out;
    const frames = animate ? keyframes(type, panel.position, entering) : null;
    if (entry.anim) entry.anim.cancel();
    entry.anim = null;

    if (entering) entry.el.style.display = '';
    if (!frames || panel.animation.duration === 0) {
        if (!entering) entry.el.style.display = 'none';
        return;
    }
    const anim = entry.el.animate(frames, { duration: panel.animation.duration, easing: entering ? 'ease-out' : 'ease-in', fill: entering ? 'none' : 'forwards' });
    entry.anim = anim;
    if (!entering) {
        const finish = () => {
            if (entry.anim === anim) {
                entry.el.style.display = 'none';
                anim.cancel();
                entry.anim = null;
            }
        };
        anim.onfinish = finish;
        // a page that isn't being painted never ticks its animations; don't leave the panel stuck
        setTimeout(finish, panel.animation.duration + 150);
    }
}

function apply(state) {
    const animate = !firstApply;
    const live = new Set(state.panels.map((p) => p.id));

    for (const [id, entry] of entries) {
        if (live.has(id)) continue;
        if (entry.timer) clearTimeout(entry.timer);
        if (entry.anim) entry.anim.cancel();
        entry.el.remove();
        entries.delete(id);
    }

    state.panels.forEach((panel, index) => {
        let entry = entries.get(panel.id);
        if (!entry) {
            entry = { el: createPanelElement(), shown: false, timer: null, anim: null };
            entries.set(panel.id, entry);
            container.append(entry.el);
        }
        applyPanel(entry.el, panel, index + 1);

        if (panel.display && !entry.shown) {
            entry.shown = true;
            play(entry, panel, true, animate);
            if (panel.autoHide > 0) {
                entry.timer = setTimeout(() => autoHide(panel.id), panel.autoHide * 1000);
            }
        } else if (!panel.display && entry.shown) {
            entry.shown = false;
            if (entry.timer) clearTimeout(entry.timer);
            entry.timer = null;
            play(entry, panel, false, animate);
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
