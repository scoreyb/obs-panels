import type { ToolContext } from '../ToolContext';
import type { ToolInstance } from '../ToolInstance';
import type { ToolModule } from '../ToolModule';
import { defineSettings } from '../defineSettings';
import { nextOccurrence } from './nextOccurrence';
import { parseClockTime } from './parseClockTime';

export class CountdownTool implements ToolModule {
    kind = 'countdown';
    label = 'Countdown';
    settings = defineSettings([
        { id: 'duration', label: 'Duration', type: 'duration', default: 600, max: 604800 },
        { id: 'start', label: 'Starts', type: 'choice', options: [{ value: 'shown', label: 'When the panel is shown' }, { value: 'time', label: 'Counts to a time of day' }], default: 'shown' },
        { id: 'target', label: 'Time of day', type: 'text', default: '', help: 'HH:MM, 24 hour. Used when it counts to a time of day.' },
    ]);
    values = [
        { name: 'remaining', type: 'duration' as const, label: 'Time left' },
        { name: 'done', type: 'bool' as const, label: 'Finished' },
        { name: 'elapsed', type: 'duration' as const, label: 'Time passed' },
    ];
    create(cfg: { duration: number; start: string; target: string }, ctx: ToolContext): ToolInstance {
        const t0 = ctx.shownAt;
        const clock = cfg.start === 'time' ? parseClockTime(cfg.target) : null;
        const end = cfg.start === 'time' ? (clock ? nextOccurrence(t0, clock.h, clock.m) : t0) : t0 + cfg.duration * 1000;
        return {
            start() {},
            stop() {},
            values() {
                const now = ctx.now();
                return { remaining: Math.max(0, (end - now) / 1000), done: now >= end, elapsed: Math.max(0, Math.min(now, end) - t0) / 1000 };
            },
        };
    }
}
