import { test } from 'vitest';
import assert from 'node:assert/strict';
import { formatDatePattern } from '../../src/shared/template/formatDatePattern';
import { renderTemplate } from '../../src/shared/template/renderTemplate';
import { withFormat } from '../../src/shared/template/withFormat';
import { createToolset } from '../../src/tools/createToolset';
import { normalizeDesign } from '../../src/shared/design/normalizeDesign';

const d = new Date(2026, 11, 7, 15, 4, 9); // Mon 7 Dec 2026, 15:04:09 local

test('date patterns: dates, times and the mm rule', () => {
    assert.equal(formatDatePattern(d, 'dd:mm:yyyy'), '07:12:2026');
    assert.equal(formatDatePattern(d, 'dd/mm/yy'), '07/12/26');
    assert.equal(formatDatePattern(d, 'd/m/yyyy'), '7/12/2026');
    assert.equal(formatDatePattern(d, 'hh:mm'), '15:04');
    assert.equal(formatDatePattern(d, 'HH:MM:SS'), '15:04:09');
    assert.equal(formatDatePattern(d, 'h:mm AM/PM'), '3:04 PM');
    assert.equal(formatDatePattern(d, 'h:mm am/pm'), '3:04 pm');
    assert.equal(formatDatePattern(new Date(2026, 0, 1, 0, 30), 'h:mm A/P'), '12:30 A');
    assert.equal(formatDatePattern(d, 'mm:ss'), '04:09');
    assert.equal(formatDatePattern(d, 'yyyy-mm-dd hh:mm'), '2026-12-07 15:04');
    assert.equal(formatDatePattern(d, '"Today is" d'), 'Today is 7');
    assert.equal(formatDatePattern(d, '\\d d'), 'd 7');
    assert.equal(formatDatePattern(d, 'dddd'), d.toLocaleDateString(undefined, { weekday: 'long' }));
    assert.equal(formatDatePattern(d, 'mmmm'), d.toLocaleDateString(undefined, { month: 'long' }));
});

test('date values in templates use their own default or the given pattern', () => {
    const lookup = { t: withFormat(d, 'hh:mm'), raw: d };
    assert.equal(renderTemplate('{t}', lookup), '15:04');
    assert.equal(renderTemplate('{t|h:mm AM/PM}', lookup), '3:04 PM');
    assert.equal(renderTemplate('{t|dd:mm:yyyy}', lookup), '07:12:2026');
    assert.equal(renderTemplate('{raw}', lookup), '2026-12-07 15:04');
});

test('clock tool values accept patterns and keep their default formats', () => {
    const design = normalizeDesign({ tools: [{ id: 'clock', kind: 'clock', format: '12h', seconds: true }] });
    const set = createToolset(design, { content: {} } as never, { now: () => d.getTime() });
    const v = set.values();
    assert.equal(renderTemplate('{clock.time}', v), '3:04:09 PM');
    assert.equal(renderTemplate('{clock.time|hh:mm}', v), '15:04');
    assert.equal(renderTemplate('{clock.date|dd:mm:yyyy}', v), '07:12:2026');
    assert.equal(renderTemplate('{clock.date}', v), d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }));
    assert.equal(renderTemplate('{clock.now|ddd d mmm, h:mm am/pm}', v), `${d.toLocaleDateString(undefined, { weekday: 'short' })} 7 ${d.toLocaleDateString(undefined, { month: 'short' })}, 3:04 pm`);
});
