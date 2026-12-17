/** How many steps a held stepper button takes per repeat: the longer it is held, the faster it goes. */
export function holdMultiplier(repeats: number): number {
    return repeats > 20 ? 5 : repeats > 8 ? 2 : 1;
}
