import type { Param } from '../../shared/params/Param';
import { parseDuration } from '../../shared/params/parseDuration';
import type { FieldCheck } from './FieldCheck';

/** A duration typed into a setting ("10m", "90s", "5:00"): only a duration inside the setting's range is accepted (seconds). */
export function checkDuration(raw: string, param: Pick<Param, 'min' | 'max'>): FieldCheck<number> {
    const d = parseDuration(raw);
    if (d === null) return { ok: false, error: 'invalid' };
    if (d < (param.min ?? -Infinity) || d > (param.max ?? Infinity)) return { ok: false, error: 'range' };
    return { ok: true, value: d };
}
