import type { BgType } from './BgType';
import type { DesignSlice } from './DesignSlice';
import type { Fit } from './Fit';

export interface DesignBackground {
    type: BgType;
    colour: string;
    colour2: string;
    opacity: number;
    angle: number;
    image: string;
    svg: string;
    scrim: boolean;
    fit: Fit;
    slice: DesignSlice;
}
