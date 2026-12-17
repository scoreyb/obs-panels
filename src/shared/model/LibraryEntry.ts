import type { Design } from '../design/Design';
import type { PanelContent } from './PanelContent';

/** A saved design ("library"): sampleContent is what the design was saved with (null: none). */
export interface LibraryEntry {
    id: string;
    name: string;
    design: Design;
    sampleContent: PanelContent | null;
    createdAt: number;
}
