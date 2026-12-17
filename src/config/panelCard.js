import { ANIMATIONS, KINDS, POSITIONS, WIDTHS } from '../shared/model.js';
import { button, checkbox, colour, confirmButton, h, labelled, number, row, select, text } from './ui.js';
import { fileToDataUrl } from './image.js';

/**
 * Build the card for one panel.
 * @param {object} panel   snapshot used for initial values (edits go through ctx.edit)
 * @param {object} ctx     { edit(id, mutator, opts), act(action, id), isOpen(id), setOpen(id, bool), error(msg) }
 */
export function buildPanelCard(panel, index, count, ctx) {
    const id = panel.id;
    const edit = (fn, opts) => ctx.edit(id, fn, opts);
    const c = panel.content;

    const nameBtn = h('button', { type: 'button', class: 'btn btn-link btn-sm name' }, panelLabel(panel));
    const showSwitch = h('input', { type: 'checkbox', class: 'btn-check show-switch', id: 'show-' + id, checked: panel.display, onChange: (e) => edit((p) => (p.display = e.target.checked), { rerender: false }) });
    const showLabel = h('label', { class: 'btn btn-sm btn-outline-success', for: 'show-' + id }, 'Live');

    const header = h(
        'div',
        { class: 'card-header' },
        showSwitch,
        showLabel,
        nameBtn,
        button('↑', () => ctx.act('up', id), 'btn-outline-secondary', { disabled: index === 0, title: 'Move up (lower in stacking order is earlier)' }),
        button('↓', () => ctx.act('down', id), 'btn-outline-secondary', { disabled: index === count - 1, title: 'Move down' }),
        button('⧉', () => ctx.act('duplicate', id), 'btn-outline-secondary', { title: 'Duplicate' }),
        confirmButton('✕', 'Sure?', () => ctx.act('delete', id), 'btn-outline-danger', { title: 'Delete' }),
    );

    const refreshName = () => (nameBtn.textContent = panelLabel(ctx.get(id)));

    const body = h('div', { class: 'panel-body' });
    body.hidden = !ctx.isOpen(id);
    nameBtn.addEventListener('click', () => {
        body.hidden = !body.hidden;
        ctx.setOpen(id, !body.hidden);
    });

    // ---- content ----
    const fields = [];
    const titleRow = () =>
        row(
            checkbox(c.title.display, (v) => edit((p) => (p.content.title.display = v)), 'Title'),
            text(c.title.text, (v) => { edit((p) => (p.content.title.text = v), { rerender: false }); refreshName(); }, { placeholder: 'Title' }),
            number(c.title.size, (v) => edit((p) => (p.content.title.size = v ?? 48), { rerender: false }), { title: 'Size (px)', min: 1 }),
            colour(c.title.colour, (v) => edit((p) => (p.content.title.colour = v), { rerender: false }), 'Title colour'),
        );

    switch (panel.kind) {
        case 'lower-third':
            fields.push(
                titleRow(),
                row(
                    checkbox(c.subtitle.display, (v) => edit((p) => (p.content.subtitle.display = v)), 'Subtitle'),
                    text(c.subtitle.text, (v) => edit((p) => (p.content.subtitle.text = v), { rerender: false }), { placeholder: 'Subtitle' }),
                    number(c.subtitle.size, (v) => edit((p) => (p.content.subtitle.size = v ?? 24), { rerender: false }), { title: 'Size (px)', min: 1 }),
                    colour(c.subtitle.colour, (v) => edit((p) => (p.content.subtitle.colour = v), { rerender: false }), 'Subtitle colour'),
                ),
                row(
                    checkbox(c.divider.display, (v) => edit((p) => (p.content.divider.display = v)), 'Divider'),
                    colour(c.divider.background, (v) => edit((p) => (p.content.divider.background = v), { rerender: false }), 'Divider colour'),
                ),
                row(checkbox(c.logo.display, (v) => edit((p) => (p.content.logo.display = v)), 'Logo'), imageInput(c.logo.source, (v) => edit((p) => (p.content.logo.source = v), { rerender: false }), ctx)),
            );
            break;
        case 'text':
            fields.push(
                titleRow(),
                row(h('textarea', { class: 'form-control form-control-sm', rows: 4, value: c.body.text, placeholder: 'Paragraph', onInput: (e) => edit((p) => (p.content.body.text = e.target.value), { rerender: false }) })),
                row(
                    labelled('Size', number(c.body.size, (v) => edit((p) => (p.content.body.size = v ?? 28), { rerender: false }), { min: 1 })),
                    colour(c.body.colour, (v) => edit((p) => (p.content.body.colour = v), { rerender: false }), 'Text colour'),
                ),
            );
            break;
        case 'bullets':
            fields.push(
                titleRow(),
                row(h('textarea', { class: 'form-control form-control-sm', rows: 5, value: c.list.items.join('\n'), placeholder: 'One bullet per line', onInput: (e) => edit((p) => (p.content.list.items = e.target.value.split('\n').filter((l) => l.trim() !== '')), { rerender: false }) })),
                row(
                    labelled('Size', number(c.list.size, (v) => edit((p) => (p.content.list.size = v ?? 28), { rerender: false }), { min: 1 })),
                    colour(c.list.colour, (v) => edit((p) => (p.content.list.colour = v), { rerender: false }), 'Text colour'),
                ),
            );
            break;
        case 'image':
            fields.push(
                row(imageInput(c.image.source, (v) => edit((p) => (p.content.image.source = v), { rerender: false }), ctx)),
                row(labelled('Width (px)', number(c.image.width, (v) => edit((p) => (p.content.image.width = v ?? 400), { rerender: false }), { min: 1 }))),
            );
            break;
    }

    const kindRow = row(labelled('Type ', select(panel.kind, KINDS, (v) => edit((p) => (p.kind = v)))));

    const marginInput = (side) =>
        labelled(side[0].toUpperCase(), number(panel.margins[side], (v) => edit((p) => (p.margins[side] = v), { rerender: false }), { title: `Margin ${side} (px, empty = unset)`, min: 0 }));

    const layout = h(
        'fieldset',
        {},
        h('legend', {}, 'Layout & style'),
        row(
            labelled('Position ', select(panel.position, POSITIONS, (v) => edit((p) => (p.position = v), { rerender: false }))),
            labelled('Width ', select(panel.layout.width, WIDTHS, (v) => edit((p) => (p.layout.width = v)))),
            panel.layout.width === 'fixed' ? number(panel.layout.widthPx, (v) => edit((p) => (p.layout.widthPx = v ?? 600), { rerender: false }), { title: 'Width (px)', min: 1 }) : null,
        ),
        row(h('span', { class: 'small text-secondary' }, 'Margins'), h('span', { class: 'row-fields margin-grid m-0' }, ['top', 'right', 'bottom', 'left'].map(marginInput))),
        row(
            labelled('Background', colour(panel.style.background, (v) => edit((p) => (p.style.background = v), { rerender: false }), 'Background colour')),
            labelled('Opacity %', number(panel.style.opacity, (v) => edit((p) => (p.style.opacity = v ?? 100), { rerender: false }), { min: 0, max: 100 })),
        ),
        row(
            labelled('Border', colour(panel.style.border.colour, (v) => edit((p) => (p.style.border.colour = v), { rerender: false }), 'Border colour')),
            number(panel.style.border.weight, (v) => edit((p) => (p.style.border.weight = v ?? 0), { rerender: false }), { title: 'Border weight (px)', min: 0 }),
            labelled('Padding', number(panel.style.padding, (v) => edit((p) => (p.style.padding = v ?? 0), { rerender: false }), { min: 0 })),
            labelled('Radius', number(panel.style.radius, (v) => edit((p) => (p.style.radius = v ?? 0), { rerender: false }), { min: 0 })),
        ),
    );

    const anim = h(
        'fieldset',
        {},
        h('legend', {}, 'Animation'),
        row(
            labelled('In ', select(panel.animation.in, ANIMATIONS, (v) => edit((p) => (p.animation.in = v), { rerender: false }))),
            labelled('Out ', select(panel.animation.out, ANIMATIONS, (v) => edit((p) => (p.animation.out = v), { rerender: false }))),
            labelled('ms', number(panel.animation.duration, (v) => edit((p) => (p.animation.duration = v ?? 500), { rerender: false }), { min: 0, max: 5000, step: 100 })),
        ),
        row(labelled('Auto-hide after (s, 0 = never)', number(panel.autoHide, (v) => edit((p) => (p.autoHide = v ?? 0), { rerender: false }), { min: 0 }))),
    );

    body.append(kindRow, ...fields, layout, anim);

    const card = h('div', { class: 'card panel-card' + (panel.display ? ' live' : ''), 'data-id': id }, header, body);
    return card;
}

function panelLabel(panel) {
    const c = panel.content;
    const t = panel.kind === 'bullets' || panel.kind === 'text' || panel.kind === 'lower-third' ? c.title.text : '';
    return `${t || '(untitled)'} · ${KINDS[panel.kind]}`;
}

/** URL input plus a file picker that embeds the picked image as a data URL. */
function imageInput(value, onValue, ctx) {
    const input = text(value.startsWith('data:') ? '' : value, (v) => onValue(v), { placeholder: value.startsWith('data:') ? '(uploaded image)' : 'Image URL or choose a file' });
    const file = h('input', {
        type: 'file',
        accept: 'image/*',
        class: 'form-control form-control-sm w-auto',
        onChange: async (e) => {
            const f = e.target.files[0];
            if (!f) return;
            try {
                const url = await fileToDataUrl(f);
                onValue(url);
                input.value = '';
                input.placeholder = '(uploaded image)';
            } catch (err) {
                ctx.error(err.message);
            }
        },
    });
    return h('span', { class: 'row-fields m-0 grow' }, input, file);
}
