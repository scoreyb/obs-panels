import { FRAME } from '../shared/design/FRAME';

/** The scale that fits the 1920x1080 frame into a viewport (panels are designed in that frame). */
export function fitStage(viewportWidth: number, viewportHeight: number): number {
    return Math.min(viewportWidth / FRAME.width, viewportHeight / FRAME.height);
}
