// Shows or hides one slot with the panel's designed in/out animation (WAAPI). It plays only when told to (by the view's director,
// or by the editor's preview buttons) and hands back a promise that resolves when the panel has arrived: on screen after an entrance,
// hidden after an exit. A running animation can be turned around from where it is (`reverse`) or jumped to its end (`finish`).

import type { Panel } from '../../shared/model/Panel';
import type { PanelFitter } from '../fit/PanelFitter';
import { EASE } from './EASE';
import { keyframes } from './keyframes';
import { layerFrames } from './layerFrames';

export class PanelPlayer {
    private anims: Animation[] = [];
    private main: Animation | null = null;
    /** where the running animation is heading */
    private heading: 'on' | 'off' = 'off';
    private waiters: (() => void)[] = [];

    /** `onShow` runs when the slot becomes visible (before it is measured), `onHide` once it is hidden again. */
    constructor(
        private root: HTMLElement,
        private fitter: PanelFitter,
        private onShow: () => void,
        private onHide: () => void,
        /** when true, hiding keeps the panel laid out but invisible (visibility) instead of removing it (display) */
        private keepLayout: () => boolean = () => false,
    ) {}

    /** whether an entrance or an exit is playing */
    get running(): boolean {
        return this.main !== null;
    }

    private reveal() {
        this.root.style.display = '';
        this.root.style.visibility = '';
        this.onShow();
        this.fitter.ensureFit();
    }

    private conceal() {
        if (this.keepLayout()) this.root.style.visibility = 'hidden';
        else this.root.style.display = 'none';
        this.fitter.markUnfitted();
        this.onHide();
    }

    private release() {
        const w = this.waiters;
        this.waiters = [];
        w.forEach((r) => r());
    }

    private drop() {
        this.anims.forEach((a) => a.cancel());
        this.anims = [];
        this.main = null;
    }

    /** the running animation has arrived at the end it was heading for */
    private arrive() {
        const to = this.heading;
        this.drop();
        if (to === 'off') this.conceal();
        this.release();
    }

    /** show the panel at once */
    show(): void {
        this.drop();
        this.heading = 'on';
        this.reveal();
        this.release();
    }

    /** hide the panel at once */
    hide(): void {
        this.drop();
        this.heading = 'off';
        this.conceal();
        this.release();
    }

    /** reveal the panel and play its entrance; resolves when it is fully on */
    enter(panel: Panel, animate = true): Promise<void> {
        return this.begin(panel, true, animate);
    }

    /** play the exit and hide the panel; resolves when it is gone */
    exit(panel: Panel, animate = true): Promise<void> {
        return this.begin(panel, false, animate);
    }

    private begin(panel: Panel, entering: boolean, animate: boolean): Promise<void> {
        this.drop();
        this.release();
        if (entering) this.reveal();
        const p = this.root.firstElementChild as HTMLElement | null;
        const { layout: L, animation: A } = panel.design;
        const type = entering ? A.in : A.out === 'mirror' ? A.in : A.out;
        const frames = animate && p ? keyframes(type, L.anchor, entering, L.kind) : null;
        this.heading = entering ? 'on' : 'off';
        if (!frames || A.duration === 0 || !p) {
            if (!entering) this.conceal();
            return Promise.resolve();
        }
        const [easeIn, easeOut] = EASE[A.easing];
        const main = p.animate(frames, { duration: A.duration, easing: entering ? easeIn : easeOut, fill: entering ? 'backwards' : 'forwards' });
        this.main = main;
        this.anims.push(main);
        if (entering && A.stagger > 0) {
            p.querySelectorAll('.layer').forEach((node, i) => {
                this.anims.push(node.animate(layerFrames(L.anchor), { duration: A.duration, delay: A.stagger * (i + 1), easing: easeIn, fill: 'backwards' }));
            });
        }
        const arrived = new Promise<void>((resolve) => this.waiters.push(resolve));
        main.onfinish = () => {
            if (this.main === main) this.arrive();
        };
        return arrived;
    }

    /** turn the entrance or exit that is playing around, from where it is (no jump); resolves when it has arrived at the other end */
    reverse(): Promise<void> {
        if (!this.main) return Promise.resolve();
        this.heading = this.heading === 'on' ? 'off' : 'on';
        const arrived = new Promise<void>((resolve) => this.waiters.push(resolve));
        // every animation turns around together and they all reach their start at the same moment, so the panel's own one reports
        for (const a of this.anims) a.reverse();
        return arrived;
    }

    /** jump the running animation to its end */
    finish(): void {
        if (this.main) this.arrive();
    }

    /** immediately remove any running animation (when a panel is deleted) */
    dispose(): void {
        this.drop();
        this.release();
    }
}
