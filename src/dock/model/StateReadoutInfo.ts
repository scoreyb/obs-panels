export interface StateReadoutInfo {
    /** what the state waits for, e.g. "clock: Finished" (or the raw name when the design has no such value) */
    label: string;
    /** the condition is negated */
    not: boolean;
    /** the first text the state shows (placeholders filled in), shortened; empty when it sets none */
    result: string;
    /** the state takes the panel off the view */
    hide: boolean;
}
