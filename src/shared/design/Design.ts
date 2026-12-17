import type { Param } from '../params/Param';
import type { ToolConfig } from '../../tools/ToolConfig';
import type { DesignAnimation } from './DesignAnimation';
import type { DesignBackground } from './DesignBackground';
import type { DesignLayout } from './DesignLayout';
import type { DesignShape } from './DesignShape';
import type { DesignType } from './DesignType';

/** The look of a panel, as normalised by normalizeDesign(). */
export interface Design {
    /** the preset this design started from; null once it is custom */
    presetId: string | null;
    layout: DesignLayout;
    shape: DesignShape;
    background: DesignBackground;
    type: DesignType;
    accent: string;
    animation: DesignAnimation;
    /** settings the design declares beyond title/body */
    params: Param[];
    /** built-in tool instances (countdown, clock...) */
    tools: ToolConfig[];
}
