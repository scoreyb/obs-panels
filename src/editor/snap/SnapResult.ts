import type { SnapTarget } from './SnapTarget';

export interface SnapResult {
    x: number;
    y: number;
    guides: (SnapTarget & { axis: 'x' | 'y' })[];
}
