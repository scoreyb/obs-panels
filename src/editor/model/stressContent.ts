import type { PanelContent } from '../../shared/model/PanelContent';

/** Long text for the stage's stress test. Preview only: it is never part of the draft, so it is never saved or pushed. */
export function stressContent(c: PanelContent): PanelContent {
    return {
        ...c,
        title: 'Dr. Alexandria Montgomery-Featherstonehaugh III, Chief Executive Officer',
        subtitle: 'Founder and long-serving host of the Weekly Build podcast, live from the studio floor',
        body: Array.from({ length: 6 }, (_, i) => `Line ${i + 1}: a rather long sentence that keeps going so that it has to wrap onto another line`).join('\n'),
        items: [],
        tickerEntries: [
            { id: 'x1', text: 'Breaking: an extremely long headline that goes on and on to test the ticker speed and spacing', enabled: true },
            { id: 'x2', text: 'Another long headline: please send your questions to the chat with the tag #ask before the break', enabled: true },
        ],
        tickerItems: ['Breaking: an extremely long headline that goes on and on to test the ticker speed and spacing', 'Another long headline: please send your questions to the chat with the tag #ask before the break'],
        label: c.label || 'LIVE',
    };
}
