import { ClockTool } from './clock/ClockTool';
import { CountdownTool } from './countdown/CountdownTool';
import { CounterTool } from './counter/CounterTool';
import { CountupTool } from './countup/CountupTool';
import { RandomTool } from './random/RandomTool';
import { RotateTool } from './rotate/RotateTool';
import type { ToolModule } from './ToolModule';

/** The tool registry, in the order the editor offers them. */
export const TOOLS: ToolModule[] = [new CountdownTool(), new CountupTool(), new ClockTool(), new RandomTool(), new RotateTool(), new CounterTool()];
