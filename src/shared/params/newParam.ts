import type { Param } from './Param';
import type { ParamType } from './ParamType';
import { normalizeParam } from './normalizeParam';

/** A fresh definition of a type for the editor's "Add field" (id and label are made unique by the caller). */
export function newParam(type: ParamType, id: string, label: string): Param | null {
    const extras: Partial<Record<ParamType, object>> = {
        choice: { options: [{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }] },
        duration: { default: 600 },
        number: { default: 10 },
    };
    return normalizeParam({ id, label, type, ...(extras[type] || {}) });
}
