import type { ToolContext } from '../ToolContext';
import type { ToolInstance } from '../ToolInstance';
import type { ToolModule } from '../ToolModule';
import { SHOWN_START } from '../SHOWN_START';
import { defineSettings } from '../defineSettings';

export class CountupTool implements ToolModule {
    kind = 'countup';
    label = 'Count up';
    settings = defineSettings([SHOWN_START]);
    values = [{ name: 'elapsed', type: 'duration' as const, label: 'Time since shown' }];
    create(_cfg: unknown, ctx: ToolContext): ToolInstance {
        return { start() {}, stop() {}, values: () => ({ elapsed: Math.max(0, ctx.now() - ctx.shownAt) / 1000 }) };
    }
}
