import { TOOLS } from './TOOLS';
import type { ToolModule } from './ToolModule';

export const getTool = (kind: unknown): ToolModule | null => TOOLS.find((t) => t.kind === kind) || null;
