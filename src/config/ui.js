// Small DOM helpers for building the config UI without innerHTML string concatenation.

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

/** A labelled row of inputs. */
export function row(...children) {
    return h('div', { class: 'row-fields' }, ...children);
}

export function labelled(text, input) {
    return h('label', {}, text, input);
}

export function text(value, onInput, props = {}) {
    return h('input', { type: 'text', class: 'form-control form-control-sm grow', value, onInput: (e) => onInput(e.target.value), ...props });
}

export function number(value, onInput, props = {}) {
    return h('input', {
        type: 'number',
        class: 'form-control form-control-sm',
        value: value === null ? '' : value,
        onInput: (e) => {
            const raw = e.target.value;
            if (raw === '') return onInput(null);
            const n = Number(raw);
            if (Number.isFinite(n)) onInput(n);
        },
        ...props,
    });
}

export function colour(value, onInput, title) {
    return h('input', { type: 'color', class: 'form-control form-control-color', value, title, onInput: (e) => onInput(e.target.value) });
}

export function checkbox(checked, onChange, label) {
    return h('label', { class: 'form-check form-check-inline m-0' }, h('input', { type: 'checkbox', class: 'form-check-input', checked, onChange: (e) => onChange(e.target.checked) }), ' ', label);
}

export function select(value, options, onChange, props = {}) {
    const entries = Array.isArray(options) ? options.map((o) => [o, o]) : Object.entries(options);
    const s = h('select', { class: 'form-select form-select-sm w-auto', onChange: (e) => onChange(e.target.value), ...props }, entries.map(([v, label]) => h('option', { value: v }, label)));
    s.value = value;
    return s;
}

export function button(label, onClick, cls = 'btn-secondary', props = {}) {
    return h('button', { type: 'button', class: 'btn btn-sm ' + cls, onClick, ...props }, label);
}

/** A button that needs two clicks (used for destructive actions; confirm() is unreliable in docks). */
export function confirmButton(label, armedLabel, onConfirm, cls = 'btn-outline-danger', props = {}) {
    let timer = null;
    const b = button(label, () => {
        if (timer) {
            clearTimeout(timer);
            timer = null;
            b.textContent = label;
            onConfirm();
        } else {
            b.textContent = armedLabel;
            timer = setTimeout(() => {
                timer = null;
                b.textContent = label;
            }, 3000);
        }
    }, cls, props);
    return b;
}
