import { clampStep } from './clampStep';

/** What a stepper holds once its box is left: the typed number clamped, or the current value when it is not a number. */
export function committedValue(text: string, current: number, min: number, max: number): number {
    const n = Number(text);
    return clampStep(Number.isFinite(n) ? n : current, min, max);
}
