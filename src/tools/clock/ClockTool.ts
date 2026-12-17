import type { ToolContext } from '../ToolContext';
import type { ToolInstance } from '../ToolInstance';
import type { ToolModule } from '../ToolModule';
import { defineSettings } from '../defineSettings';
import { formatClock } from './formatClock';

export class ClockTool implements ToolModule {
    kind = 'clock';
    label = 'Clock';
    settings = defineSettings([
        { id: 'format', label: 'Format', type: 'choice', options: [{ value: '24h', label: '24 hour' }, { value: '12h', label: '12 hour' }], default: '24h' },
        { id: 'seconds', label: 'Show seconds', type: 'toggle', default: false },
    ]);
    values = [
        { name: 'time', type: 'text' as const, label: 'Time of day' },
        { name: 'date', type: 'text' as const, label: 'Date' },
    ];
    create(cfg: { format: string; seconds: boolean }, ctx: ToolContext): ToolInstance {
        return {
            start() {},
            stop() {},
            values() {
                const d = new Date(ctx.now());
                return { time: formatClock(d, cfg.format, cfg.seconds), date: d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) };
            },
        };
    }
}
