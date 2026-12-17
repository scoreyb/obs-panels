// The "Fields" inspector tab: the settings this design declares (design.params), its tools (design.tools), plus
// sample text that can use their values as {placeholders}. Definitions live in the design; sample values live in the draft's content.

import { MAX_PARAMS, PARAM_ID, PARAM_TYPES, PARAM_TYPE_LABELS, newParam, paramValues } from '../shared/params.js';
import { renameTemplateToken, unknownTokens } from '../shared/template.js';
import { MAX_TOOLS, TOOLS, getTool, normalizeTool, placeholderList, placeholderNames } from '../tools/index.js';
import { paramControl, settingControl } from '../config/paramfields.js';
import { confirmButton, h } from '../config/ui.js';

const TEXTS = [['title', 'Title', 'input'], ['subtitle', 'Subtitle', 'input'], ['body', 'Lines', 'textarea']];
const toId = (s) => s.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^[^a-z]+/, '').slice(0, 32);
const optionLines = (options) => options.map((o) => (o.label === o.value ? o.value : `${o.value} | ${o.label}`)).join('\n');
const parseOptions = (text) => text.split('\n').map((l) => { const i = l.indexOf('|'); const value = (i < 0 ? l : l.slice(0, i)).trim(); return value ? { value, label: i < 0 ? value : l.slice(i + 1).trim() || value } : null; }).filter(Boolean);

/**
 * api: { design(), mutate(fn(design)), content(), mutateContent(fn(content)), error(msg) }
 * Returns { el, sync() }.
 */
export function createFieldsTab(api) {
    let uid = 0;
    const nid = () => 'fld' + ++uid;
    const focused = (e) => document.activeElement === e;

    // ---- sample text ----
    const warns = {};
    const inputs = {};
    let target = 'title';
    const textRows = TEXTS.map(([key, label, tag]) => {
        const id = nid();
        const props = { id, class: 'input', 'aria-label': label, onInput: (e) => api.mutateContent((c) => (c[key] = e.target.value)), onFocus: () => (target = key) };
        const input = (inputs[key] = tag === 'input' ? h('input', { ...props, type: 'text' }) : h('textarea', { ...props, rows: 3 }));
        const warn = (warns[key] = h('p', { class: 'note', role: 'status' }));
        return h('div', { class: 'ctl stack' }, h('label', { for: id }, label), input, warn);
    });
    const chipRow = h('div', { class: 'seg-row ph-chips', role: 'group', 'aria-label': 'Insert a field into the text' });
    let chipSig = '';
    function insert(text) {
        const input = inputs[target];
        const [a, b] = [input.selectionStart ?? input.value.length, input.selectionEnd ?? input.value.length];
        input.setRangeText(`{${text}}`, a, b, 'end');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
    }

    const idTaken = (id) => api.design().params.some((q) => q.id === id) || api.design().tools.some((q) => q.id === id);

    // ---- field list ----
    const list = h('div', { class: 'field-list' });
    const emptyNote = h('p', { class: 'hint' }, 'No fields yet. Fields are settings the person using this design fills in on the dock, such as a time, a name or a choice. Use them in the text as {name}.');
    let rows = [];
    let listSig = '';

    function buildRow(param, i) {
        const get = () => api.design().params[i];
        const edit = (fn) => api.mutate((d) => fn(d.params[i]));
        const syncers = [];
        const ctl = (label, control, id, cls = '') => h('div', { class: 'ctl ' + cls }, h('label', { for: id }, label), control);

        const labelId = nid();
        const labelIn = h('input', { id: labelId, type: 'text', class: 'input', maxLength: 60, onInput: (e) => edit((p) => (p.label = e.target.value)) });
        syncers.push((p) => { if (!focused(labelIn)) labelIn.value = p.label; });

        const idId = nid();
        const idIn = h('input', { id: idId, type: 'text', class: 'input mono', maxLength: 32, spellcheck: false, onChange: (e) => {
            const next = toId(e.target.value);
            const old = get().id;
            if (next === old) { e.target.value = old; return; }
            if (!PARAM_ID.test(next) || idTaken(next)) {
                api.error(next ? `“${next}” is already used by another field.` : 'A field name starts with a letter and uses letters, digits and _.');
                e.target.value = old;
                return;
            }
            const sample = api.content().params[old];
            api.mutate((d) => { d.params[i].id = next; });
            api.mutateContent((c) => {
                if (sample !== undefined) c.params[next] = sample;
                for (const [key] of TEXTS) c[key] = renameTemplateToken(c[key], old, next);
            });
        } });
        syncers.push((p) => { if (!focused(idIn)) idIn.value = p.id; });

        const typeId = nid();
        const typeIn = h('select', { id: typeId, class: 'input', onChange: (e) => {
            const p = get();
            api.mutate((d) => { d.params[i] = newParam(e.target.value, p.id, p.label); });
            api.mutateContent((c) => { delete c.params[p.id]; });
        } }, PARAM_TYPES.map((t) => h('option', { value: t }, PARAM_TYPE_LABELS[t])));
        syncers.push((p) => (typeIn.value = p.type));

        const extras = [];
        const numField = (key, label, step = 'any') => {
            const id = nid();
            const input = h('input', { id, type: 'number', class: 'input', step, onInput: (e) => { if (e.target.value !== '' && Number.isFinite(Number(e.target.value))) edit((p) => (p[key] = Number(e.target.value))); } });
            syncers.push((p) => { if (!focused(input)) input.value = p[key]; });
            return ctl(label, input, id);
        };
        if (param.type === 'number') {
            extras.push(numField('min', 'Minimum'), numField('max', 'Maximum'), numField('step', 'Step'));
            const id = nid();
            const unit = h('input', { id, type: 'text', class: 'input', maxLength: 12, placeholder: 'e.g. min', onInput: (e) => edit((p) => (p.unit = e.target.value)) });
            syncers.push((p) => { if (!focused(unit)) unit.value = p.unit; });
            extras.push(ctl('Unit', unit, id));
        } else if (param.type === 'choice') {
            const id = nid();
            const opts = h('textarea', { id, class: 'input mono', rows: 3, spellcheck: false, 'aria-label': 'Options', onInput: (e) => { const o = parseOptions(e.target.value); if (o.length) edit((p) => (p.options = o)); } });
            syncers.push((p) => { if (!focused(opts)) opts.value = optionLines(p.options); });
            extras.push(h('div', { class: 'ctl stack' }, h('label', { for: id }, 'Options, one per line: value | label'), opts));
        } else if (param.type === 'duration') {
            extras.push(h('p', { class: 'hint' }, 'Durations are typed as 10m, 90s, 1h30m or 5:00 and kept as seconds.'));
        }

        const defId = nid();
        const defCtl = paramControl(param, param.default, (v) => edit((p) => (p.default = v)), defId);
        syncers.push((p) => defCtl.update(p, p.default));
        const sampleId = nid();
        const sampleCtl = paramControl(param, paramValues(api.design(), { content: api.content() })[param.id], (v) => api.mutateContent((c) => (c.params[get().id] = v)), sampleId);
        syncers.push((p) => sampleCtl.update(p, paramValues(api.design(), { content: api.content() })[p.id]));

        const swap = (j) => api.mutate((d) => { [d.params[i], d.params[j]] = [d.params[j], d.params[i]]; });
        const total = () => api.design().params.length;
        const up = h('button', { type: 'button', class: 'btn btn-small', 'aria-label': 'Move field up', title: 'Move up', onClick: () => swap(i - 1) }, '↑');
        const down = h('button', { type: 'button', class: 'btn btn-small', 'aria-label': 'Move field down', title: 'Move down', onClick: () => swap(i + 1) }, '↓');
        syncers.push(() => { up.disabled = i === 0; down.disabled = i >= total() - 1; });
        const remove = confirmButton('Remove', 'Sure?', () => {
            const id = get().id;
            api.mutate((d) => { d.params.splice(i, 1); });
            api.mutateContent((c) => { delete c.params[id]; });
        }, 'btn-small btn-danger push-right', { 'aria-label': 'Remove field' });

        const title = h('span', { class: 'field-title' });
        syncers.push((p) => (title.textContent = `{${p.id}}`));
        const el = h('div', { class: 'field-card' },
            h('div', { class: 'field-head' }, title, h('span', { class: 'field-type' }, PARAM_TYPE_LABELS[param.type]), up, down, remove),
            ctl('Label', labelIn, labelId), ctl('Name', idIn, idId), ctl('Type', typeIn, typeId), ...extras,
            ctl('Default', defCtl, defId, 'top'), ctl('Sample value', sampleCtl, sampleId, 'top'));
        return { el, sync: (p) => syncers.forEach((fn) => fn(p)) };
    }

    // ---- add ----
    const addType = h('select', { class: 'input', 'aria-label': 'Type of the new field' }, PARAM_TYPES.map((t) => h('option', { value: t }, PARAM_TYPE_LABELS[t])));
    const addBtn = h('button', { type: 'button', class: 'btn btn-small btn-amber', onClick: () => {
        const used = new Set([...api.design().params, ...api.design().tools].map((p) => p.id));
        let n = 1;
        while (used.has('field' + n)) n++;
        const type = addType.value;
        api.mutate((d) => { d.params.push(newParam(type, 'field' + n, 'Field ' + n)); });
    } }, 'Add field');

    // ---- tools ----
    const toolList = h('div', { class: 'field-list' });
    let toolRows = [];
    let toolSig = '';

    function buildTool(tool, i) {
        const mod = getTool(tool.kind);
        const get = () => api.design().tools[i];
        const edit = (fn) => api.mutate((d) => fn(d.tools[i]));
        const syncers = [];
        const ctl = (label, control, id, cls = '') => h('div', { class: 'ctl ' + cls }, h('label', { for: id }, label), control);

        const nameId = nid();
        const nameIn = h('input', { id: nameId, type: 'text', class: 'input mono', maxLength: 32, spellcheck: false, onChange: (e) => {
            const next = toId(e.target.value);
            const old = get().id;
            if (next === old) { e.target.value = old; return; }
            if (!PARAM_ID.test(next) || idTaken(next)) {
                api.error(next ? `“${next}” is already used by another field or tool.` : 'A tool name starts with a letter and uses letters, digits and _.');
                e.target.value = old;
                return;
            }
            api.mutate((d) => { d.tools[i].id = next; });
            api.mutateContent((c) => { for (const [key] of TEXTS) c[key] = renameTemplateToken(c[key], old, next); });
        } });
        syncers.push((t) => { if (!focused(nameIn)) nameIn.value = t.id; });

        const settings = mod.settings.map((s) => {
            const id = nid();
            const c = settingControl(s, tool[s.id], (v) => edit((t) => (t[s.id] = v)), id);
            syncers.push((t) => c.update(s, t[s.id]));
            return ctl(s.label, c, id, 'top');
        });
        const values = h('div', { class: 'hint' });
        syncers.push((t) => (values.textContent = 'Values: ' + mod.values.map((v) => `{${t.id}.${v.name}${v.type === 'duration' ? '|mm:ss' : ''}}`).join('  ')));

        const swap = (j) => api.mutate((d) => { [d.tools[i], d.tools[j]] = [d.tools[j], d.tools[i]]; });
        const up = h('button', { type: 'button', class: 'btn btn-small', 'aria-label': 'Move tool up', title: 'Move up', onClick: () => swap(i - 1) }, '↑');
        const down = h('button', { type: 'button', class: 'btn btn-small', 'aria-label': 'Move tool down', title: 'Move down', onClick: () => swap(i + 1) }, '↓');
        syncers.push(() => { up.disabled = i === 0; down.disabled = i >= api.design().tools.length - 1; });
        const remove = confirmButton('Remove', 'Sure?', () => api.mutate((d) => { d.tools.splice(i, 1); }), 'btn-small btn-danger push-right', { 'aria-label': 'Remove tool' });
        const title = h('span', { class: 'field-title' });
        syncers.push((t) => (title.textContent = t.id));
        const el = h('div', { class: 'field-card' },
            h('div', { class: 'field-head' }, title, h('span', { class: 'field-type' }, mod.label), up, down, remove),
            ctl('Name', nameIn, nameId), ...settings, values);
        return { el, sync: (t) => syncers.forEach((fn) => fn(t)) };
    }

    const toolKind = h('select', { class: 'input', 'aria-label': 'Kind of the new tool' }, TOOLS.map((t) => h('option', { value: t.kind }, t.label)));
    const addTool = h('button', { type: 'button', class: 'btn btn-small btn-amber', onClick: () => {
        const kind = toolKind.value;
        let n = 1;
        let id = kind;
        while (idTaken(id)) id = kind + ++n;
        api.mutate((d) => { d.tools.push(normalizeTool({ id, kind })); });
    } }, 'Add tool');

    function sync() {
        const design = api.design();
        const content = api.content();
        const names = placeholderNames(design);
        // sample text and its warnings
        for (const [key] of TEXTS) {
            if (!focused(inputs[key])) inputs[key].value = content[key];
            const bad = unknownTokens(content[key], names);
            warns[key].textContent = bad.length ? `Unknown field ${bad.map((n) => `{${n}}`).join(', ')}: it shows nothing.` : '';
        }
        // chips
        const holders = placeholderList(design);
        const sig = holders.map((p) => p.insert).join(',');
        if (sig !== chipSig) {
            chipSig = sig;
            chipRow.replaceChildren(...holders.map((p) => h('button', { type: 'button', class: 'seg-btn mono', title: p.label, onMousedown: (e) => e.preventDefault(), onClick: () => insert(p.insert) }, `{${p.insert}}`)));
            chipRow.hidden = !holders.length;
        }
        // field list: rebuilt when the set of fields or their kind changes, refreshed in place otherwise
        const lsig = JSON.stringify(design.params.map((p) => [p.id, p.type]));
        if (lsig !== listSig) {
            listSig = lsig;
            rows = design.params.map((p, i) => buildRow(p, i));
            list.replaceChildren(...rows.map((r) => r.el));
        }
        emptyNote.hidden = design.params.length > 0;
        rows.forEach((r, i) => r.sync(design.params[i]));
        addBtn.disabled = design.params.length >= MAX_PARAMS;

        const tsig = JSON.stringify(design.tools.map((t) => [t.id, t.kind]));
        if (tsig !== toolSig) {
            toolSig = tsig;
            toolRows = design.tools.map((t, i) => buildTool(t, i));
            toolList.replaceChildren(...toolRows.map((r) => r.el));
        }
        toolRows.forEach((r, i) => r.sync(design.tools[i]));
        toolEmpty.hidden = design.tools.length > 0;
        addTool.disabled = design.tools.length >= MAX_TOOLS;
    }

    const toolEmpty = h('p', { class: 'hint' }, 'Tools add live values to the text: a countdown, a clock, a rotating list, a counter. Use their values as {name.value}.');
    const el = h('div', { class: 'fields-tab' },
        h('h3', { class: 'sub-head' }, 'Sample text'),
        h('p', { class: 'hint' }, 'What the preview shows. Each panel keeps its own text. Use {name} to put a field in the text, {{ for a literal brace.'),
        ...textRows, chipRow,
        h('h3', { class: 'sub-head' }, 'Fields'),
        emptyNote, list,
        h('div', { class: 'inline' }, addType, addBtn),
        h('h3', { class: 'sub-head' }, 'Tools'),
        toolEmpty, toolList,
        h('div', { class: 'inline' }, toolKind, addTool));
    return { el, sync };
}
