import type { TickerSegment } from './TickerSegment';

/** the longest stretch of time one frame may account for, so a page that was paused does not leap */
const MAX_STEP_MS = 1000;
/** the conveyor is shifted back to the origin before its numbers get so large that layout loses precision */
const REBASE_AT = 1_000_000;

interface TickerStreamOptions {
    /** px per second */
    speed: number;
    /** width of the visible area of the track */
    area: number;
    /** how far past the right edge of the visible area the next segment is kept ready (the owner picks it: a little more than a frame lasts) */
    ahead: number;
    /** the space after each segment (already part of its width; it is not text) */
    gap: number;
    /** start with the visible area full (a still render), instead of empty from the right edge */
    full?: boolean;
    /** space before the first segment of a full start */
    lead?: number;
}

/**
 * The ticker as a conveyor: segments laid out left to right, all moved by one number, `travel`, which grows with the time that
 * has passed times the speed. Nothing here touches the DOM or reads entries: the owner measures a segment and appends it when
 * `needsAppend()` says so, choosing the entry with a `TickerCursor` at that moment.
 */
export class TickerStream {
    speed: number;
    area: number;
    ahead: number;
    readonly gap: number;
    /** how far the conveyor has moved */
    travel = 0;
    segments: TickerSegment[] = [];
    private time: number | null = null;
    private nextKey = 1;
    private filling: boolean;
    private lead: number;

    constructor(o: TickerStreamOptions) {
        this.speed = o.speed;
        this.area = o.area;
        this.ahead = o.ahead;
        this.gap = o.gap;
        this.filling = !!o.full;
        this.lead = o.lead ?? 0;
    }

    /** bring the conveyor to time `now` (ms): it moves by the time since the last call, and segments that have left are dropped */
    advance(now: number): void {
        if (this.time === null) {
            this.time = now;
            return;
        }
        const dt = Math.min(Math.max(now - this.time, 0), MAX_STEP_MS);
        this.time = now;
        this.travel += (this.speed * dt) / 1000;
        while (this.segments.length && this.xOf(this.segments[0]) + this.segments[0].width <= 0) this.segments.shift();
        if (this.travel > REBASE_AT) {
            for (const s of this.segments) s.start -= this.travel;
            this.travel = 0;
        }
    }

    /** change the speed from `now` on: segments keep their places */
    setSpeed(now: number, speed: number): void {
        this.advance(now);
        this.speed = speed;
    }

    /** where the segment's left edge is on screen */
    xOf(s: TickerSegment): number {
        return s.start - this.travel;
    }

    /** where the right edge of the last segment is on screen (0 for a full start with nothing yet, the right edge of the area for an empty one) */
    private tail(): number {
        const last = this.segments[this.segments.length - 1];
        if (last) return this.xOf(last) + last.width;
        return this.filling ? this.lead : this.area;
    }

    /** the last segment ends less than `ahead` past the right edge of the visible area: the next entry is due */
    needsAppend(): boolean {
        return this.tail() < this.area + this.ahead;
    }

    /** add a measured segment after the last one; it never starts left of the right edge, so it always comes in from there (except while filling) */
    append(id: string, text: string, width: number): TickerSegment {
        const last = this.segments[this.segments.length - 1];
        const floor = this.filling ? -Infinity : this.travel + this.area;
        const start = Math.max(last ? last.start + last.width : this.travel + (this.filling ? this.lead : this.area), floor);
        const seg: TickerSegment = { key: this.nextKey++, id, text, start, width: Math.max(1, width) };
        this.segments.push(seg);
        if (this.filling && this.xOf(seg) + seg.width >= this.area) this.filling = false;
        return seg;
    }

    /** a segment turned out wider or narrower (a placeholder changed shape): the ones after it move along; says whether anything changed */
    resize(key: number, width: number): boolean {
        const i = this.segments.findIndex((s) => s.key === key);
        if (i < 0 || Math.abs(this.segments[i].width - width) < 0.01) return false;
        const by = width - this.segments[i].width;
        this.segments[i].width = width;
        for (let j = i + 1; j < this.segments.length; j++) this.segments[j].start += by;
        return true;
    }

    /** the segments that are in the visible area (their text, not the gap after it, counts) */
    visible(): TickerSegment[] {
        return this.segments.filter((s) => this.xOf(s) < this.area && this.xOf(s) + s.width - this.gap > 0);
    }
}
