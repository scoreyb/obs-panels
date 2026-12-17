import type { Design } from '../design/Design';
import type { Panel } from '../model/Panel';
import { GENERIC_SAMPLE } from './GENERIC_SAMPLE';
import type { SampleContent } from './SampleContent';

/** A throwaway panel object for rendering thumbnails of a design. */
export function samplePanel(design: Design, content?: SampleContent | null): Panel {
    return { id: 'sample', name: '', display: false, autoHide: 0, shownAt: null, toolState: {}, design, content: { title: '', subtitle: '', body: '', items: [], tickerItems: [], label: '', logo: '', image: '', params: {}, imageWidth: 400, ...(content || GENERIC_SAMPLE) } };
}
