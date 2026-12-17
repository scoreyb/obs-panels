/** A stepper value: rounded and kept between `min` and `max`. */
export function clampStep(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, Math.round(value)));
}
