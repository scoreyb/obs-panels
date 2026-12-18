/** What the director can ask of one rendered panel. The promises resolve when the animation has arrived at its end. */
export interface PanelHandle {
    /** length of the designed animation in ms; 0: it appears and disappears at once */
    duration(): number;
    /** reveal the panel and play its entrance */
    enter(): Promise<void>;
    /** play its exit and then hide it */
    exit(): Promise<void>;
    /** turn the entrance or exit that is playing around, from wherever it has got to; resolves when it has arrived at the other end */
    reverse(): Promise<void>;
    /** jump the animation that is playing to its end (it never reported back) */
    finish(): void;
    /** shown at once, with nothing playing */
    show(): void;
    /** hidden at once, with nothing playing */
    hide(): void;
}
