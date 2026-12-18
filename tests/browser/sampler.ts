import type { Page } from '@playwright/test';

// Frame sampling for the transition specs: a requestAnimationFrame loop inside the view records what viewers could see in every
// frame (real time, no fake clock: these specs watch animations).

export interface PanelFrame {
    id: string;
    /** the slot is laid out and not hidden */
    shown: boolean;
    opacity: number;
    /** translateX of the panel element, px */
    x: number;
    /** left edge of the panel element on screen, px */
    left: number;
    clip: string;
}

export interface SegmentFrame {
    key: string;
    text: string;
    left: number;
}

export interface Frame {
    t: number;
    panels: PanelFrame[];
    segments: SegmentFrame[];
    /** right edge of the ticker's visible area, px (0 without a ticker) */
    areaRight: number;
}

export async function startSampling(view: Page): Promise<void> {
    await view.evaluate(() => {
        const w = window as unknown as { __frames: unknown[]; __sampling: boolean };
        w.__frames = [];
        w.__sampling = true;
        const tick = () => {
            if (!w.__sampling) return;
            const panels = [...document.querySelectorAll<HTMLElement>('.container > .slot[data-panel]')].map((slot) => {
                const cs = getComputedStyle(slot);
                const el = slot.firstElementChild as HTMLElement | null;
                const pcs = el ? getComputedStyle(el) : null;
                const m = pcs && pcs.transform !== 'none' ? new DOMMatrixReadOnly(pcs.transform) : null;
                return {
                    id: slot.dataset.panel!,
                    shown: cs.display !== 'none' && cs.visibility !== 'hidden',
                    opacity: pcs ? Number(pcs.opacity) : 0,
                    x: m ? m.m41 : 0,
                    left: el ? el.getBoundingClientRect().left : 0,
                    clip: pcs?.clipPath ?? 'none',
                };
            });
            const scroll = document.querySelector('.ticker-scroll');
            const segments = [...document.querySelectorAll<HTMLElement>('.ticker-item[data-key]')].map((el) => ({
                key: el.dataset.key!,
                text: el.textContent ?? '',
                left: el.getBoundingClientRect().left,
            }));
            w.__frames.push({ t: performance.now(), panels, segments, areaRight: scroll ? scroll.getBoundingClientRect().right : 0 });
            requestAnimationFrame(tick);
        };
        tick();
    });
}

export async function stopSampling(view: Page): Promise<Frame[]> {
    return view.evaluate(() => {
        const w = window as unknown as { __frames: Frame[]; __sampling: boolean };
        w.__sampling = false;
        return w.__frames;
    });
}

/** what a viewer can see of the panel in this frame */
export function visible(f: Frame, id: string): boolean {
    const p = f.panels.find((x) => x.id === id);
    return !!p && p.shown && p.opacity > 0.02 && !/inset\((100%|[^)]* 100%)/.test(p.clip);
}

/** the index of the first frame where `test` holds (-1 if never) */
export const firstWhere = (frames: Frame[], test: (f: Frame) => boolean, from = 0): number => {
    for (let i = from; i < frames.length; i++) if (test(frames[i])) return i;
    return -1;
};
