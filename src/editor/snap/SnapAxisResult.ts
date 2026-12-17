import type { SnapTarget } from './SnapTarget';

export interface SnapAxisResult {
    offset: number;
    guides: SnapTarget[];
}
