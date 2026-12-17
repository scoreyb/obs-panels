// Small DOM helpers for building the dock without innerHTML string concatenation.

export function h(tag, props = {}, ...children) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === 'class') e.className = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k in e && k !== 'list') e[k] = v;
        else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
    return e;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, ...children) {
    const e = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    e.append(...children);
    return e;
}

const icons = {
    logo: () => svg('svg', { width: 26, height: 26, viewBox: '0 0 26 26', 'aria-hidden': 'true' }, svg('rect', { x: 1, y: 1, width: 24, height: 24, rx: 6, fill: '#1c1f26', stroke: '#3a3f4b' }), svg('rect', { x: 5, y: 15, width: 16, height: 5, rx: 1.5, fill: '#f5b947' }), svg('rect', { x: 5, y: 9, width: 10, height: 3, rx: 1, fill: '#8a91a0' })),
    warn: () => svg('svg', { width: 12, height: 12, viewBox: '0 0 12 12', 'aria-hidden': 'true' }, svg('path', { d: 'M6 1L11 10H1Z', fill: 'none', stroke: '#ff7a7a', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }), svg('path', { d: 'M6 4.5v2.5M6 8.4v.1', stroke: '#ff7a7a', 'stroke-width': 1.4, 'stroke-linecap': 'round' })),
    play: () => svg('svg', { width: 20, height: 20, viewBox: '0 0 20 20', 'aria-hidden': 'true' }, svg('path', { d: 'M6 4l9 6-9 6z', fill: 'currentColor' })),
};
export const icon = (name) => icons[name]();

export function field(label, control, id) {
    return h('div', { class: 'field' }, h('label', { for: id }, label), control);
}

export function textInput(id, value, onInput, props = {}) {
    return h('input', { id, type: 'text', class: 'input', value, onInput: (e) => onInput(e.target.value), ...props });
}

export function textArea(id, value, rows, onInput, props = {}) {
    return h('textarea', { id, class: 'input', rows, value, onInput: (e) => onInput(e.target.value), ...props });
}

export function button(label, onClick, cls = '', props = {}) {
    return h('button', { type: 'button', class: 'btn ' + cls, onClick, ...props }, label);
}

/** A button that needs two clicks (used for destructive actions; confirm() is unreliable in docks). */
export function confirmButton(label, armedLabel, onConfirm, cls = '', props = {}) {
    let timer = null;
    const b = button(label, () => {
        if (timer) {
            clearTimeout(timer);
            timer = null;
            b.textContent = label;
            b.classList.remove('armed');
            onConfirm();
        } else {
            b.textContent = armedLabel;
            b.classList.add('armed');
            timer = setTimeout(() => {
                timer = null;
                b.textContent = label;
                b.classList.remove('armed');
            }, 3000);
        }
    }, cls, props);
    return b;
}

/** A modal sheet built on <dialog>: focus handling and Escape come from the platform. */
export function sheet(title, ...content) {
    const dlg = h('dialog', { class: 'sheet', 'aria-label': title });
    const close = () => dlg.close();
    dlg.append(
        h('div', { class: 'sheet-head' }, h('h2', {}, title), button('Close', close, 'btn-quiet', { 'aria-label': 'Close ' + title })),
        h('div', { class: 'sheet-body' }, ...content),
    );
    dlg.addEventListener('click', (e) => {
        if (e.target === dlg) close();
    });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
    return { dlg, close };
}
