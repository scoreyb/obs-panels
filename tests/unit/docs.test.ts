// Keeps docs/AI_DESIGN_SKILL.md honest: every example design in the guide must import cleanly, and
// every field the example writes must survive normalisation unchanged (so a renamed or re-ranged
// field in the schema breaks this test instead of silently breaking the guide).

import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BASE_DESIGN } from '../../src/shared/design/BASE_DESIGN';
import { FITS } from '../../src/shared/design/FITS';
import { LAYOUT_KINDS } from '../../src/shared/design/LAYOUT_KINDS';
import { OVERFLOWS } from '../../src/shared/design/OVERFLOWS';
import { parseGroupFile } from '../../src/shared/designfile/parseGroupFile';
import { parseDesignFile } from '../../src/shared/designfile/parseDesignFile';

const doc = readFileSync(new URL('../../docs/AI_DESIGN_SKILL.md', import.meta.url), 'utf8');
const blocks = [...doc.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1]);
const examples = blocks.filter((b) => /"design"\s*:\s*\{\s*\n\s*"layout"/.test(b) && !b.includes('obs-panels/group'));
const groupExamples = blocks.filter((b) => b.includes('"format": "obs-panels/group"'));

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const quotes = (s) => s.replace(/"/g, "'").replace(/\s+/g, ' ').trim();

/** Every field written in `input` must equal the same field in `output`. Returns the list of differences. */
function diff(input, output, path = '') {
    const out = [];
    for (const [k, v] of Object.entries(input)) {
        const here = path ? `${path}.${k}` : k;
        if (isObj(v)) {
            if (!isObj(output[k])) out.push(`${here}: expected an object`);
            else out.push(...diff(v, output[k], here));
        } else if (typeof v === 'string' && /^\s*<svg/i.test(v)) {
            if (quotes(String(output[k])) !== quotes(v)) out.push(`${here}: svg changed`);
        } else if (JSON.stringify(output[k]) !== JSON.stringify(v)) {
            out.push(`${here}: wrote ${JSON.stringify(v)}, normalised to ${JSON.stringify(output[k])}`);
        }
    }
    return out;
}

test('the guide has its examples', () => {
    assert.ok(examples.length >= 6, `found ${examples.length} example designs`);
});

examples.forEach((block, i) => {
    const raw = JSON.parse(block); // every example is valid JSON
    test(`guide example ${i + 1} (${raw.name}) imports and normalises to itself`, () => {
        assert.equal(raw.format, 'obs-panels/design');
        assert.equal(raw.version, 4);
        const parsed = parseDesignFile(block);
        assert.equal(parsed.name, raw.name);
        assert.deepEqual(diff(raw.design, parsed.design), []);
        assert.deepEqual(diff(raw.sampleContent || {}, parsed.sampleContent), []);
    });
});

test('the guide mentions every layout kind, overflow mode and fit it supports', () => {
    for (const w of [...LAYOUT_KINDS, ...OVERFLOWS.filter((o) => o !== 'auto'), ...FITS]) assert.ok(doc.includes('`' + w + '`'), `the guide never mentions \`${w}\``);
    for (const f of ['overflow', 'minScale', 'scrollSpeed', 'fit', 'slice', 'sampleContent']) assert.ok(doc.includes('`' + f + '`'), `the guide never mentions \`${f}\``);
});

test('documented defaults match the schema', () => {
    const L = BASE_DESIGN.layout;
    assert.match(doc, new RegExp(`\\| \`minScale\` \\| 0\\.4–1 \\[${L.minScale}\\]`));
    assert.match(doc, new RegExp(`\\| \`scrollSpeed\` \\| 10–300 \\[${L.scrollSpeed}\\]`));
    assert.match(doc, /\| `overflow` \|[^\n]*\[`auto`\]/);
});

test('the sliced chevron example is really sliced and growing', () => {
    const chevron = examples.map((b) => JSON.parse(b)).find((e) => e.name === 'Chevron tag');
    const parsed = parseDesignFile(JSON.stringify(chevron));
    assert.equal(parsed.design.background.fit, 'slice');
    assert.equal(parsed.design.layout.overflow, 'grow');
    // the caps match the artwork: 12 and 40 units of a 400 unit viewBox
    assert.equal(parsed.design.background.slice.left, (12 / 400) * 100);
    assert.equal(parsed.design.background.slice.right, (40 / 400) * 100);
});

test('the guide has a group example and it imports and normalises to itself', () => {
    assert.ok(groupExamples.length >= 1, 'no group example in the guide');
    for (const block of groupExamples) {
        const raw = JSON.parse(block);
        assert.equal(raw.version, 5);
        const parsed = parseGroupFile(block);
        assert.equal(parsed.name, raw.name);
        assert.deepEqual(parsed.members.map((m) => m.memberId), raw.members.map((m) => m.memberId));
        raw.members.forEach((m, i) => {
            assert.deepEqual(diff(m.design, parsed.members[i].design), [], m.memberId);
            assert.deepEqual(diff(m.sampleContent || {}, parsed.members[i].sampleContent || {}), [], m.memberId);
        });
        // the attachments all survive (none points nowhere or in a loop)
        assert.equal(parsed.members.filter((m) => m.design.layout.attach).length, raw.members.filter((m) => m.design.layout?.attach).length);
    }
});

test('the guide documents the attach fields and group format', () => {
    for (const w of ['layout.attach', 'obs-panels/group', 'tickerEntries', 'slot', 'collapse', 'above', 'below', 'start', 'center']) assert.ok(doc.includes(w), `the guide never mentions ${w}`);
    for (const f of ['to', 'side', 'align', 'gap']) assert.ok(doc.includes('| `' + f + '` |'), `no table row for attach.${f}`);
});
