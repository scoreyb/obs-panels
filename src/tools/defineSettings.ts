import { normalizeParam } from '../shared/params/normalizeParam';
import type { Param } from '../shared/params/Param';

/** Settings schemas for tool modules are written like design params and validated once, at load. */
export function defineSettings(list: object[]): Param[] {
    return list.map((raw) => {
        const p = normalizeParam(raw);
        if (!p) throw new Error('Bad tool setting: ' + JSON.stringify(raw));
        return p;
    });
}
