import type { AnimIn } from './AnimIn';
import type { AnimOut } from './AnimOut';
import type { Easing } from './Easing';

export interface DesignAnimation {
    in: AnimIn;
    out: AnimOut;
    duration: number;
    easing: Easing;
    stagger: number;
    loop: boolean;
    tickerSpeed: number;
}
