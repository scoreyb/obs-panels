export interface ToolReadoutInfo {
    kind: 'countdown' | 'countup' | 'item';
    /** a countdown that has run out */
    done: boolean;
    /** the time (countdown: left, count up: passed) or the current item, as text */
    text: string;
}
