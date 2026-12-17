// Settings schemas for tool modules are written like design params and validated once, at load.
import { normalizeParam } from '../shared/params.js';

export function defs(list) {
    return list.map((raw) => {
        const p = normalizeParam(raw);
        if (!p) throw new Error('Bad tool setting: ' + JSON.stringify(raw));
        return p;
    });
}

export const SHOWN_START = { id: 'start', label: 'Starts', type: 'choice', options: [{ value: 'shown', label: 'When the panel is shown' }], default: 'shown' };
