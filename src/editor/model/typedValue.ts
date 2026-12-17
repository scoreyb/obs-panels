import { clampStep } from './clampStep';

/** A number typed into a stepper while typing: the value when it is complete and in range, otherwise null (nothing is applied yet). */
export function typedValue(text: string, min: number, max: number): number | null {
    const n = Number(text);
    return text !== '' && Number.isFinite(n) && n >= min && n <= max ? clampStep(n, min, max) : null;
}
