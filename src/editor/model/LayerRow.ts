import type { InspectorTab } from '../InspectorTab';
import type { LayerKey } from './LayerKey';

export interface LayerRow {
    key: LayerKey;
    tab: InspectorTab;
}
