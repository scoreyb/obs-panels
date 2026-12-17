// Shows or hides one slot with the panel's designed in/out animation (WAAPI).

import type { Panel } from '../../shared/model/Panel';
import type { PanelFitter } from '../fit/PanelFitter';
import { EASE } from './EASE';
import { keyframes } from './keyframes';
import { layerFrames } from './layerFrames';

export class PanelPlayer {
    private anims: Animation[] = [];
    private timer: ReturnType<typeof setTimeout> | undefined;
    private done: (() => void) | null = null;

    /** `onEnter` runs when the slot becomes visible (before it is measured). */
    constructor(
        private root: HTMLElement,
        private fitter: PanelFitter,
        private onEnter: () => void,
        /** when true, hiding keeps the panel laid out but invisible (visibility) instead of removing it (display) */
        private keepLayout: () => boolean = () => false,
    ) {}

    private conceal() {
        if (this.keepLayout()) this.root.style.visibility = 'hidden';
        else this.root.style.display = 'none';
    }

    private release() {
        const d = this.done;
        this.done = null;
        d?.();
    }

    private cancelAll() {
        this.anims.forEach((a) => a.cancel());
        this.anims = [];
    }

    /**
     * Show or hide a panel with its designed animation. `animate=false` shows/hides immediately
     * (used for the very first state so a reload doesn't replay every entrance).
     */
    play(panel: Panel, entering: boolean, animate = true): Promise<void> {
        const root = this.root;
        this.cancelAll();
        clearTimeout(this.timer);
        this.release();

        if (entering) {
            root.style.display = '';
            root.style.visibility = '';
            this.onEnter();
            this.fitter.ensureFit();
        }
        const p = root.firstElementChild as HTMLElement | null;
        const { layout: L, animation: A } = panel.design;
        const type = entering ? A.in : A.out === 'mirror' ? A.in : A.out;
        const frames = animate && p ? keyframes(type, L.anchor, entering, L.kind) : null;
        if (!frames || A.duration === 0 || !p) {
            if (!entering) {
                this.conceal();
                this.fitter.markUnfitted();
            }
            return Promise.resolve();
        }

        const [easeIn, easeOut] = EASE[A.easing];
        const main = p.animate(frames, { duration: A.duration, easing: entering ? easeIn : easeOut, fill: entering ? 'backwards' : 'forwards' });
        this.anims.push(main);

        if (entering) {
            if (A.stagger > 0) {
                p.querySelectorAll('.layer').forEach((node, i) => {
                    this.anims.push(node.animate(layerFrames(L.anchor), { duration: A.duration, delay: A.stagger * (i + 1), easing: easeIn, fill: 'backwards' }));
                });
            }
            return Promise.resolve();
        }
        const finished = new Promise<void>((resolve) => (this.done = resolve));
        const finish = () => {
            if (this.anims.includes(main)) {
                this.conceal();
                this.fitter.markUnfitted();
                this.cancelAll();
                this.release();
            }
        };
        main.onfinish = finish;
        // a page that isn't being painted never ticks its animations; don't leave the panel stuck
        this.timer = setTimeout(finish, A.duration + 150);
        return finished;
    }

    /** Immediately remove any running animation and timer (when a panel is deleted). */
    dispose(): void {
        this.cancelAll();
        clearTimeout(this.timer);
        this.release();
    }
}
