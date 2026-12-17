import type { Design } from './Design';
import type { DesignBackground } from './DesignBackground';

/** The defaults: like a Design, but the background has no `fit`/`slice` yet (they depend on the background type). */
export type BaseDesign = Omit<Design, 'background'> & { background: Omit<DesignBackground, 'fit' | 'slice'> };
