import type { Design } from '../../shared/design/Design';
import type { PanelContent } from '../../shared/model/PanelContent';
import type { Timeline } from './Timeline';
import type { TimelineBar } from './TimelineBar';
import type { TimelineLabel } from './TimelineLabel';

const HOLD_DEFAULT = 8000;

/** The strip under the stage: the entrance, each layer's stagger, the hold and the exit, derived from the design. */
export function timelineRows(design: Design, content: PanelContent, autoHide: number): Timeline {
    const A = design.animation;
    const layers: TimelineLabel[] = [];
    if (design.layout.kind === 'ticker') layers.push('tag', 'items');
    else if (design.layout.kind === 'badge') layers.push('ring');
    else {
        if (content.title) layers.push('title');
        if (content.subtitle) layers.push('subtitle');
        if (content.body || content.items.length) layers.push('lines');
        if (!layers.length) layers.push('title');
    }
    const inMs = A.in === 'none' ? 0 : A.duration;
    const outType = A.out === 'mirror' ? A.in : A.out;
    const outMs = outType === 'none' ? 0 : A.duration;
    const hold = autoHide > 0 ? autoHide * 1000 : HOLD_DEFAULT;
    const inEnd = inMs + (inMs ? A.stagger * layers.length : 0);
    const total = Math.max(1, inEnd + hold + outMs);
    const pct = (ms: number) => (ms / total) * 100;
    const bar = (kind: TimelineBar['kind'], start: number, end: number): TimelineBar => ({ kind, left: pct(start), width: pct(Math.max(0, end - start)) });
    const rows: [TimelineLabel, number, number][] = [['background', 0, inMs], ...layers.map((l, i): [TimelineLabel, number, number] => [l, inMs ? A.stagger * (i + 1) : 0, (inMs ? A.stagger * (i + 1) : 0) + inMs])];
    return {
        rows: rows.map(([label, s, e]) => ({ label, bars: [bar('in', s, e), bar('hold', e, inEnd + hold), bar('out', inEnd + hold, total)] })),
        inMs,
        outMs,
    };
}
