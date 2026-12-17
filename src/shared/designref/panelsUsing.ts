import type { Panel } from '../model/Panel';
import type { DesignRef } from './DesignRef';
import { sameRef } from './sameRef';

/** The panels whose design reference is `ref`. */
export const panelsUsing = (panels: Panel[], ref: DesignRef): Panel[] => panels.filter((p) => sameRef(p.designRef, ref));
