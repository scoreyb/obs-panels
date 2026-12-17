import { FRAME } from '../../shared/design/FRAME';
import type { SnapInput } from './SnapInput';
import type { SnapResult } from './SnapResult';
import { snapAxis } from './snapAxis';
import { targetsFor } from './targetsFor';

export function computeSnap({ offset, base, size, safe, threshold, shift = false, snap = true, grid = 8, frame = FRAME, ghosts }: SnapInput): SnapResult {
    const gridded = (v: number) => (shift ? Math.round(v) : Math.round(v / grid) * grid);
    const out: SnapResult = { x: gridded(offset.x), y: gridded(offset.y), guides: [] };
    if (shift || !snap) return out;
    const sx = snapAxis(offset.x, base.x, size.w, [...(ghosts?.x ?? []), ...targetsFor(frame.width, safe.x)], threshold);
    const sy = snapAxis(offset.y, base.y, size.h, [...(ghosts?.y ?? []), ...targetsFor(frame.height, safe.y)], threshold);
    if (sx) {
        out.x = sx.offset;
        out.guides.push(...sx.guides.map((g) => ({ axis: 'x' as const, ...g })));
    }
    if (sy) {
        out.y = sy.offset;
        out.guides.push(...sy.guides.map((g) => ({ axis: 'y' as const, ...g })));
    }
    return out;
}
