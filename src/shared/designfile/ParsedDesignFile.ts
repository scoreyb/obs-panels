import type { Design } from '../design/Design';
import type { PanelContent } from '../model/PanelContent';

export interface ParsedDesignFile {
    name: string;
    design: Design;
    sampleContent: PanelContent;
}
