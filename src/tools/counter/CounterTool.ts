import type { ToolContext } from '../ToolContext';
import type { ToolInstance } from '../ToolInstance';
import type { ToolModule } from '../ToolModule';
import type { ToolStateEntry } from '../ToolStateEntry';
import { defineSettings } from '../defineSettings';

export class CounterTool implements ToolModule {
    kind = 'counter';
    label = 'Counter';
    ticks = false; // changes only when someone presses a button in the dock
    settings = defineSettings([
        { id: 'start', label: 'Start at', type: 'number', default: 0, min: -1000000, max: 1000000 },
        { id: 'step', label: 'Step', type: 'number', default: 1, min: 0.001, max: 1000000, step: 0.001 },
    ]);
    values = [{ name: 'count', type: 'number' as const, label: 'Count' }];
    actions: [string, string][] = [['dec', '−'], ['inc', '+'], ['reset', 'Reset']];
    /** The panel's saved state for this tool after an action. */
    act(action: string, cfg: { start: number; step: number }, state: ToolStateEntry): ToolStateEntry {
        const now = typeof state.count === 'number' ? state.count : cfg.start;
        if (action === 'inc') return { count: now + cfg.step };
        if (action === 'dec') return { count: now - cfg.step };
        return {};
    }
    create(cfg: { start: number; step: number }, ctx: ToolContext): ToolInstance {
        return { start() {}, stop() {}, values: () => ({ count: typeof ctx.state.count === 'number' ? ctx.state.count : cfg.start }) };
    }
}
