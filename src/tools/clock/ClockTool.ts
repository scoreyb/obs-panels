import type { ToolContext } from '../ToolContext';
import type { ToolInstance } from '../ToolInstance';
import type { ToolModule } from '../ToolModule';
import { defineSettings } from '../defineSettings';
import { withFormat } from '../../shared/template/withFormat';
import { clockPattern } from './clockPattern';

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
        { name: 'now', type: 'text' as const, label: 'Date and time' },
    ];
    create(cfg: { format: string; seconds: boolean }, ctx: ToolContext): ToolInstance {
        return {
            start() {},
            stop() {},
            values() {
                const d = new Date(ctx.now());
                // dates, so {clock.time|hh:mm} or {clock.date|dd/mm/yyyy} can pick their own pattern
                return { time: withFormat(d, clockPattern(cfg.format, cfg.seconds)), date: withFormat(d, 'locale-date'), now: withFormat(d, 'yyyy-mm-dd hh:mm') };
            },
        };
    }
}
