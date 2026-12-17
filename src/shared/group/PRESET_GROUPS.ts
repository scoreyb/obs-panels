// The built-in groups. Members are positioned against each other with layout.attach, so changing one moves the ones stacked on it.

import { BASE_DESIGN } from '../design/BASE_DESIGN';
import { mergeDesign } from '../design/mergeDesign';
import { getPreset } from '../presets/getPreset';
import type { GroupMember } from './GroupMember';
import type { PresetGroup } from './PresetGroup';
import { normalizeGroupMembers } from './normalizeGroupMembers';

const classic = getPreset('classic').design;
const ticker = getPreset('ticker').design;

const rawMembers = [
    {
        memberId: 'ticker',
        name: 'Ticker',
        design: { ...ticker, presetId: null },
        sampleContent: { label: 'NEWS', tickerEntries: [
            { id: 'e1', text: 'Stage two of the rollout starts on Friday', enabled: true },
            { id: 'e2', text: 'Questions? Drop them in chat with #ask', enabled: true },
            { id: 'e3', text: 'Full release notes are in the description', enabled: true },
        ] },
    },
    {
        memberId: 'name',
        name: 'Name',
        design: mergeDesign(BASE_DESIGN, {
            layout: { anchor: 'bottom-left', offsetX: 19, offsetY: -54, attach: { to: 'ticker', side: 'above', align: 'start', gap: 16 } },
            shape: { radius: 0, border: { width: 20, colour: '#d93636', sides: 'left' }, shadow: true },
            background: { colour: '#111318' },
            type: { titleFont: 'condensed', titleSize: 92, titleWeight: 400, titleColour: '#ffffff', letterSpacing: 0.04, subtitleSize: 46, subtitleColour: '#e8eaef' },
            accent: '#d93636',
        }),
        sampleContent: { title: 'Alex Rivera', subtitle: 'Host · The Weekly Build' },
    },
    {
        memberId: 'tag',
        name: 'Tag',
        design: mergeDesign(BASE_DESIGN, {
            layout: { anchor: 'bottom-left', offsetX: 0, offsetY: 0, paddingX: 36, paddingY: 12, attach: { to: 'name', side: 'above', align: 'start', gap: 8 } },
            shape: { radius: 6, border: { width: 0, sides: 'none' }, shadow: false },
            background: { colour: '#d93636' },
            type: { titleFont: 'condensed', titleSize: 48, titleWeight: 400, titleColour: '#ffffff', letterSpacing: 0.08 },
            accent: '#d93636',
            animation: { in: 'fade', duration: 400 },
            tools: [{ id: 'clock', kind: 'clock', format: '24h', seconds: false, panelSettings: ['format'] }],
        }),
        sampleContent: { title: 'LIVE · {clock.time}' },
    },
];

const pair = (memberId: string, name: string, colour: string, title: string, subtitle: string) => ({
    memberId,
    name,
    slot: 'name',
    design: mergeDesign(classic, { presetId: null, layout: { anchor: 'bottom-left' }, shape: { border: { colour } }, accent: colour }),
    sampleContent: { title, subtitle },
});

/** The built-in groups, fully normalised. */
export const PRESET_GROUPS: PresetGroup[] = [
    {
        id: 'news-stack',
        name: 'News stack',
        description: 'Ticker, name box and a LIVE tag stacked on it',
        members: normalizeGroupMembers(rawMembers) as GroupMember[],
    },
    {
        id: 'lower-thirds-pair',
        name: 'Lower thirds pair',
        description: 'Guest and Host name boxes that replace each other',
        members: normalizeGroupMembers([
            pair('guest', 'Guest', '#f5b947', 'Sam Okafor', 'Guest · Rust tooling'),
            pair('host', 'Host', '#5eead4', 'Alex Rivera', 'Host · The Weekly Build'),
        ]) as GroupMember[],
    },
];
