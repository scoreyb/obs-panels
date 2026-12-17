import type { ToolSettingValues } from '../../tools/ToolSettingValues';
import type { TickerEntry } from '../ticker/TickerEntry';
import type { ParamValueMap } from '../params/ParamValueMap';

/** What a panel says (as opposed to its design, which is how it looks). */
export interface PanelContent {
    title: string;
    subtitle: string;
    body: string;
    items: string[];
    /** the ticker's headlines; only enabled ones scroll */
    tickerEntries: TickerEntry[];
    /** the texts of the enabled entries (the old field, still read when there are no entries) */
    tickerItems: string[];
    label: string;
    logo: string;
    image: string;
    imageWidth: number;
    params: ParamValueMap;
    /** the panel's own values for the tool settings its design leaves to the dock */
    toolSettings: ToolSettingValues;
}
