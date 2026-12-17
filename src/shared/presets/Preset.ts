import type { Design } from '../design/Design';
import type { SampleContent } from './SampleContent';

export interface Preset {
    id: string;
    name: string;
    description: string;
    design: Design;
    sampleContent: SampleContent;
}
