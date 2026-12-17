import type { TimelineRow } from './TimelineRow';

export interface Timeline {
    rows: TimelineRow[];
    inMs: number;
    outMs: number;
}
