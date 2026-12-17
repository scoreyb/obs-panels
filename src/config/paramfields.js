// One input per design parameter type, shared by the dock's Settings section and the editor's Fields tab.
// paramControl() returns an element; it calls onValue(value) only with values that are valid for the
// parameter (so a half-typed number or a bad duration never reaches the panel) and shows a message otherwise.

import { formatDuration, parseDuration } from '../shared/params.js';
import { h } from './ui.js';

const hexOf = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v) ? '#' + [...v.slice(1)].map((c) => c + c).join('').toLowerCase() : '#ffffff');
const lines = (v) => v.split('\n').filter((l) => l.trim() !== '');

/**
 * @param param  a normalised parameter definition
 * @param value  the current value
 * @param onValue (value) => void
 * @param id     id for the main input (so a <label for> works)
 * @returns an element with .update(param, value) to refresh it from outside (ignored while it has focus)
 */
export function paramControl(param, value, onValue, id) {
    const msg = h('p', { class: 'field-msg', role: 'status', hidden: true });
    const say = (text) => {
        msg.textContent = text || '';
        msg.hidden = !text;
        input && input.setAttribute('aria-invalid', String(!!text));
    };
    const focused = () => document.activeElement === input;
    let input;
    let body;
    let refresh = () => {};
    const base = { id, 'aria-describedby': undefined };

    switch (param.type) {
        case 'number': {
            input = h('input', { ...base, type: 'number', class: 'input', min: param.min, max: param.max, step: param.step, value: String(value),
                onInput: (e) => {
                    const n = Number(e.target.value);
                    if (e.target.value === '' || !Number.isFinite(n)) return say('Enter a number');
                    if (n < param.min || n > param.max) return say(`Between ${param.min} and ${param.max}`);
                    say('');
                    onValue(n);
                } });
            body = h('div', { class: 'inline' }, input, param.unit ? h('span', { class: 'unit' }, param.unit) : null);
            refresh = (p, v) => { param = p; input.min = p.min; input.max = p.max; input.step = p.step; if (!focused()) { input.value = String(v); say(''); } };
            break;
        }
        case 'duration': {
            input = h('input', { ...base, type: 'text', class: 'input', value: formatDuration(value), placeholder: '10m, 90s, 1h30m or 5:00', autocomplete: 'off', spellcheck: false,
                onInput: (e) => {
                    const d = parseDuration(e.target.value);
                    if (d === null) return say('Not a duration. Try 10m, 90s, 1h30m or 5:00');
                    if (d < param.min || d > param.max) return say(`Between ${formatDuration(param.min)} and ${formatDuration(param.max)}`);
                    say('');
                    onValue(d);
                },
                onChange: (e) => { const d = parseDuration(e.target.value); if (d !== null && d >= param.min && d <= param.max) e.target.value = formatDuration(d); } });
            body = input;
            refresh = (p, v) => { param = p; if (!focused()) { input.value = formatDuration(v); say(''); } };
            break;
        }
        case 'choice': {
            input = h('select', { ...base, class: 'input', onChange: (e) => onValue(e.target.value) }, param.options.map((o) => h('option', { value: o.value }, o.label)));
            input.value = value;
            body = input;
            refresh = (p, v) => {
                if (input.options.length !== p.options.length || p.options.some((o, i) => input.options[i].value !== o.value || input.options[i].textContent !== o.label)) input.replaceChildren(...p.options.map((o) => h('option', { value: o.value }, o.label)));
                input.value = v;
            };
            break;
        }
        case 'toggle': {
            input = h('input', { ...base, type: 'checkbox', checked: value === true, onChange: (e) => onValue(e.target.checked) });
            body = h('label', { class: 'check', for: id }, input, h('span', {}, 'On'));
            refresh = (p, v) => { input.checked = v === true; };
            break;
        }
        case 'list': {
            input = h('textarea', { ...base, class: 'input', rows: 3, value: value.join('\n'), placeholder: 'One per line', onInput: (e) => onValue(lines(e.target.value)) });
            body = input;
            refresh = (p, v) => { if (!focused()) input.value = v.join('\n'); };
            break;
        }
        case 'colour': {
            const text = h('span', { class: 'mono-val' }, value);
            input = h('input', { ...base, type: 'color', class: 'colour', value: hexOf(value), onInput: (e) => { text.textContent = e.target.value; onValue(e.target.value); } });
            body = h('div', { class: 'inline' }, input, text);
            refresh = (p, v) => { input.value = hexOf(v); text.textContent = v; };
            break;
        }
        default: {
            input = h('input', { ...base, type: 'text', class: 'input', value, maxLength: 500, onInput: (e) => onValue(e.target.value) });
            body = input;
            refresh = (p, v) => { if (!focused()) input.value = v; };
        }
    }
    const el = h('div', { class: 'pctl' }, body, msg);
    if (param.help) el.append(h('p', { class: 'field-help' }, param.help));
    el.update = (p, v) => refresh(p, v);
    return el;
}

const TEMPLATED = ['number', 'duration'];

/**
 * Like paramControl, for a tool setting: number and duration settings are a text box that takes either a value
 * or a template such as {minutes}m (kept as text, filled in from the design's fields when the panel runs).
 */
export function settingControl(setting, value, onValue, id) {
    if (!TEMPLATED.includes(setting.type)) return paramControl(setting, value, onValue, id);
    const show = (v) => (typeof v === 'string' ? v : setting.type === 'duration' ? formatDuration(v) : String(v));
    const msg = h('p', { class: 'field-msg', role: 'status', hidden: true });
    const say = (t) => { msg.textContent = t || ''; msg.hidden = !t; input.setAttribute('aria-invalid', String(!!t)); };
    const input = h('input', { id, type: 'text', class: 'input', value: show(value), autocomplete: 'off', spellcheck: false,
        placeholder: setting.type === 'duration' ? '10m, 90s, 5:00 or {field}m' : 'a number or {field}',
        onInput: (e) => {
            const raw = e.target.value;
            if (/\{[A-Za-z]/.test(raw)) { say(''); return onValue(raw.slice(0, 200)); }
            const n = setting.type === 'duration' ? parseDuration(raw) : raw.trim() === '' ? null : Number(raw);
            if (n === null || !Number.isFinite(n)) return say(setting.type === 'duration' ? 'Not a duration. Try 10m, 90s, 5:00 or {field}m' : 'Enter a number or {field}');
            if (n < setting.min || n > setting.max) return say(`Between ${setting.min} and ${setting.max}`);
            say('');
            onValue(n);
        } });
    const el = h('div', { class: 'pctl' }, input, msg);
    if (setting.help) el.append(h('p', { class: 'field-help' }, setting.help));
    el.update = (s, v) => { setting = s; if (document.activeElement !== input) { input.value = show(v); say(''); } };
    return el;
}
