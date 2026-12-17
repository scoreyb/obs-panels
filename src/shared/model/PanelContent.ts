import type { ParamValueMap } from '../params/ParamValueMap';

/** What a panel says (as opposed to its design, which is how it looks). */
export interface PanelContent {
    title: string;
    subtitle: string;
    body: string;
    items: string[];
    tickerItems: string[];
    label: string;
    logo: string;
    image: string;
    imageWidth: number;
    params: ParamValueMap;
}
