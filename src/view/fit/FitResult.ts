import type { Overflow } from '../../shared/design/Overflow';

/**
 * How the text fits its panel. Published on the panel element (data-overflow="true" when the text does not fit at its
 * designed size, data-overflow-state, data-fit-scale) and as a `panelfit` event on the slot.
 */
export interface FitResult {
    overflow: boolean;
    cut: boolean;
    state: 'fits' | 'shrunk' | 'clipped' | 'scrolling';
    scale: number;
    mode: Exclude<Overflow, 'auto'>;
    requested: Overflow;
    grewToMax?: boolean;
}
