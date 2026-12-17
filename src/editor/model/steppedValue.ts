import { clampStep } from './clampStep';
import { holdMultiplier } from './holdMultiplier';

/** The value after one press of a stepper button (`direction` -1 or 1); `repeats` is how many times a held button already fired. */
export function steppedValue(current: number, direction: -1 | 1, step: number, repeats: number, min: number, max: number): number {
    return clampStep(current + direction * step * holdMultiplier(repeats), min, max);
}
