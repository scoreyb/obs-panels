import type { Param } from '../../shared/params/Param';
import type { FieldCheck } from './FieldCheck';

/** A number typed into a setting: only a finite number inside the setting's range is accepted. */
export function checkNumber(raw: string, param: Pick<Param, 'min' | 'max'>): FieldCheck<number> {
    const n = Number(raw);
    if (raw === '' || !Number.isFinite(n)) return { ok: false, error: 'invalid' };
    if (n < (param.min ?? -Infinity) || n > (param.max ?? Infinity)) return { ok: false, error: 'range' };
    return { ok: true, value: n };
}
