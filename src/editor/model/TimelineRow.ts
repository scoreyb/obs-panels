import type { TimelineBar } from './TimelineBar';
import type { TimelineLabel } from './TimelineLabel';

export interface TimelineRow {
    label: TimelineLabel;
    bars: TimelineBar[];
}
