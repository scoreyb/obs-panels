import { expect, test } from 'vitest';
import { PRESET_GROUPS } from '../../src/shared/group/PRESET_GROUPS';
import { addGroup } from '../../src/dock/mutations/addGroup';
import { editorLink } from '../../src/dock/model/editorLink';
import { emptyState } from '../../src/shared/model/emptyState';
import { instancesOf } from '../../src/shared/group/instancesOf';
import { moveMember } from '../../src/shared/group/moveMember';
import { newMemberId } from '../../src/shared/group/newMemberId';
import { removeMember } from '../../src/shared/group/removeMember';
import { syncGroupInstances } from '../../src/shared/group/syncGroupInstances';
import type { GroupMember } from '../../src/shared/group/GroupMember';

const news = PRESET_GROUPS.find((g) => g.id === 'news-stack')!;
const clone = (m: GroupMember[]): GroupMember[] => structuredClone(m);

test('member ids are new letters-and-digits ids', () => {
    expect(newMemberId([])).toBe('m1');
    expect(newMemberId(['ticker', 'name', 'tag'])).toBe('m4');
    expect(newMemberId(['m1', 'm3', 'x'])).toBe('m4');
});

test('members move one place and stay put at the ends', () => {
    const ids = (m: { memberId: string }[]) => m.map((x) => x.memberId);
    expect(ids(moveMember(news.members, 'name', -1))).toEqual(['name', 'ticker', 'tag']);
    expect(ids(moveMember(news.members, 'name', 1))).toEqual(['ticker', 'tag', 'name']);
    expect(ids(moveMember(news.members, 'ticker', -1))).toEqual(['ticker', 'name', 'tag']);
    expect(ids(moveMember(news.members, 'tag', 1))).toEqual(['ticker', 'name', 'tag']);
});

test('removing a member detaches what was attached to it, keeping its place', () => {
    const boxes = new Map([['tag', { x: 40, y: 100, w: 300, h: 70 }]]);
    const list = clone(news.members);
    const left = removeMember(list, 'name', boxes);
    expect(left.map((m) => m.memberId)).toEqual(['ticker', 'tag']);
    const tag = left.find((m) => m.memberId === 'tag')!;
    expect(tag.design.layout.attach).toBeUndefined();
    expect(tag.design.layout.anchor).toBe('top-left'); // nearest anchor to where it was
    expect(tag.design.layout.offsetY).toBe(100 - 54); // from the safe margin (5%)
    // the ticker, which was attached to nothing, is the same object; other members are not touched
    expect(left[0]).toBe(list[0]);
    // without a box the attachment is simply dropped
    expect(removeMember(clone(news.members), 'name').find((m) => m.memberId === 'tag')!.design.layout.attach).toBeUndefined();
});

test('saving a group updates every dock instance: new members appear hidden, removed ones leave the group in place, slots follow', () => {
    const s = emptyState();
    const ref = { kind: 'custom' as const, id: 'g1' };
    addGroup(s, { members: clone(news.members) }, ref);
    addGroup(s, { members: clone(news.members) }, ref);
    expect(instancesOf(s, ref)).toHaveLength(2);
    s.panels.forEach((p) => (p.display = true));
    const [first] = instancesOf(s, ref);
    const members = clone(news.members).filter((m) => m.memberId !== 'name');
    members.push({ ...clone(news.members)[1], memberId: 'm4', name: 'Extra', slot: 'x' });
    members[members.findIndex((m) => m.memberId === 'tag')].slot = 'tagslot';
    const boxes = new Map(s.panels.filter((p) => p.group!.memberId === 'name').map((p) => [p.id, { x: 0, y: 300, w: 600, h: 200 }]));
    const n = syncGroupInstances(s, ref, ref, members, undefined, boxes);
    expect(n).toBeGreaterThan(0);
    // the name panels left their groups and stay where they were; the rest are in, with the slot
    const names = s.panels.filter((p) => p.name === 'Alex Rivera' || (!p.group && p.design.layout.anchor));
    expect(s.panels.filter((p) => !p.group)).toHaveLength(2);
    expect(names.length).toBeGreaterThan(0);
    for (const p of s.panels.filter((p) => !p.group)) expect(p.design.layout.attach).toBeUndefined();
    for (const inst of instancesOf(s, ref)) {
        const mine = s.panels.filter((p) => p.group?.instanceId === inst);
        expect(mine.map((p) => p.group!.memberId).sort()).toEqual(['m4', 'tag', 'ticker']);
        expect(mine.find((p) => p.group!.memberId === 'm4')).toMatchObject({ display: false, group: { slot: 'x' } });
        expect(mine.find((p) => p.group!.memberId === 'tag')!.group!.slot).toBe('tagslot');
    }
    expect(first).toBeTruthy();
});

test('only the chosen instances switch, and a built-in group becomes the saved one', () => {
    const s = emptyState();
    const preset = { kind: 'preset' as const, id: 'news-stack' };
    addGroup(s, news, preset);
    addGroup(s, news, preset);
    const [a, b] = instancesOf(s, preset);
    const custom = { kind: 'custom' as const, id: 'c1' };
    syncGroupInstances(s, preset, custom, clone(news.members), [a]);
    expect(instancesOf(s, custom)).toEqual([a]);
    expect(instancesOf(s, preset)).toEqual([b]);
});

test('Edit design on a grouped panel opens the group with that member, others open their design', () => {
    const s = emptyState();
    addGroup(s, news, { kind: 'preset', id: 'news-stack' });
    s.groups.push({ id: 'g9', name: 'Mine', members: clone(news.members), createdAt: 1 });
    addGroup(s, news, { kind: 'custom', id: 'g9' });
    addGroup(s, news, { kind: 'custom', id: 'gone' });
    const id = (i: number) => encodeURIComponent(s.panels[i].id);
    expect(editorLink(s, s.panels[1])).toBe('editor.html?group=preset:news-stack&panel=' + id(1));
    expect(editorLink(s, s.panels[3], 'layout')).toBe('editor.html?group=g9&panel=' + id(3) + '&tab=layout');
    expect(editorLink(s, s.panels[6])).toBe('editor.html?panel=' + id(6)); // its group is gone
});
