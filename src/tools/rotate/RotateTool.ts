import type { ToolContext } from '../ToolContext';
import type { ToolInstance } from '../ToolInstance';
import type { ToolModule } from '../ToolModule';
import { defineSettings } from '../defineSettings';

export class RotateTool implements ToolModule {
    kind = 'rotate';
    label = 'Rotate';
    settings = defineSettings([
        { id: 'items', label: 'Items', type: 'list', default: [] },
        { id: 'every', label: 'Change every', type: 'duration', default: 10, min: 1, max: 86400 },
    ]);
    values = [
        { name: 'item', type: 'text' as const, label: 'Current item' },
        { name: 'index', type: 'number' as const, label: 'Position (1 is the first item)' },
    ];
    create(cfg: { items: string[]; every: number }, ctx: ToolContext): ToolInstance {
        const items = cfg.items.filter((s) => s.trim() !== '');
        const every = Math.max(1, cfg.every) * 1000;
        return {
            start() {},
            stop() {},
            values() {
                if (!items.length) return { item: '', index: 0 };
                const i = Math.floor(Math.max(0, ctx.now() - ctx.shownAt) / every) % items.length;
                return { item: items[i], index: i + 1 };
            },
        };
    }
}
