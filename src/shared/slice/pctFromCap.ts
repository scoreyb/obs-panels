import type { Nat } from './Nat';

/** Inverse of sliceCaps for one edge: the percentage that makes a cap `px` wide. */
export function pctFromCap(edge: 'left' | 'right' | 'top' | 'bottom', px: number, W: number, H: number, nat: Nat): number {
    const v = edge === 'left' || edge === 'right' ? (px / ((H / nat.h) * nat.w)) * 100 : (px / ((W / nat.w) * nat.h)) * 100;
    return Math.max(0, Math.min(49, v));
}
