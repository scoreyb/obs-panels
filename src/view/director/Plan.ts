import type { PlanStep } from './PlanStep';

export interface Plan {
    /** panels that were leaving and are wanted back: the exit is reversed at once, from wherever it has got to */
    restore: string[];
    steps: PlanStep[];
}
