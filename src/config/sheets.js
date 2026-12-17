// The two sheets opened from the footer: preset picker and import / export.

import { exportJson, parseImportAll } from '../shared/model.js';
import { PRESETS, samplePanel } from '../shared/presets.js';
import { button, confirmButton, h, sheet } from './ui.js';
import { createThumb } from './thumb.js';

export function openPresetPicker(onPick, library = [], onPickDesign = () => {}) {
    const grid = h('div', { class: 'picker' });
    const own = h('div', { class: 'picker' });
    const { close } = sheet('Add from preset', grid, ...(library.length ? [h('h3', { class: 'sub-head' }, 'Your designs'), own] : []));
    for (const entry of library) {
        own.append(h('button', { type: 'button', class: 'picker-item', onClick: () => { close(); onPickDesign(entry); } }, createThumb(samplePanel(entry.design, entry.sampleContent), 'thumb picker-thumb'), h('span', { class: 'picker-name' }, entry.name), h('span', { class: 'picker-desc' }, 'Saved design')));
    }
    for (const pr of PRESETS) {
        const sample = { id: 'sample', name: pr.name, display: false, autoHide: 0, design: pr.design, content: { ...pr.sampleContent, imageWidth: 400 } };
        grid.append(
            h('button', { type: 'button', class: 'picker-item', onClick: () => { close(); onPick(pr.id); } },
                createThumb(sample, 'thumb picker-thumb'),
                h('span', { class: 'picker-name' }, pr.name),
                h('span', { class: 'picker-desc' }, pr.description)),
        );
    }
}

/** ctx: { getState(), addPanels(panels), clearAll() } */
export function openBackup(ctx) {
    const text = h('textarea', { class: 'input', rows: 9, 'aria-label': 'Backup JSON', placeholder: 'Exported JSON appears here. Paste JSON here and press Import to add panels.' });
    const msg = h('p', { class: 'muted', role: 'status' });
    const fileInput = h('input', { type: 'file', accept: '.json,application/json', class: 'input', 'aria-label': 'Load a backup file', onChange: (e) => { const f = e.target.files[0]; if (f) f.text().then((t) => (text.value = t)); } });
    const doExport = () => {
        text.value = exportJson(ctx.getState());
        text.select();
        msg.textContent = 'Copy this text to back it up.';
    };
    const doImport = () => {
        try {
            const { panels, designs } = parseImportAll(text.value);
            ctx.addPanels(panels, designs);
            msg.textContent = `Imported ${panels.length} panel(s) and ${designs.length} saved design(s).`;
        } catch (e) {
            msg.textContent = 'Import failed: ' + e.message;
        }
    };
    sheet('Import / export', text, h('div', { class: 'actions' }, button('Export', doExport, 'btn-small'), button('Import', doImport, 'btn-small btn-amber'), fileInput), msg,
        h('div', { class: 'actions' }, confirmButton('Delete all panels', 'Really delete everything?', () => { ctx.clearAll(); msg.textContent = 'All panels deleted.'; }, 'btn-small btn-danger')));
}
