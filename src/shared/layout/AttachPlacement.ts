import type { PanelBoxInFrame } from '../design/PanelBoxInFrame';

/** Where the resolver puts a panel: its box and the `translate` that moves it there from its zero-offset position. */
export interface AttachPlacement extends PanelBoxInFrame {
    translate: { x: number; y: number };
    /** true when the position comes from a target */
    attached: boolean;
}
