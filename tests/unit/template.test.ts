import { test } from 'vitest';
import assert from 'node:assert/strict';
import { formatValue } from '../../src/shared/template/formatValue';
import { hasTokens } from '../../src/shared/template/hasTokens';
import { parseTemplate } from '../../src/shared/template/parseTemplate';
import { renderTemplate } from '../../src/shared/template/renderTemplate';
import { templateTokens } from '../../src/shared/template/templateTokens';
import { unknownTokens } from '../../src/shared/template/unknownTokens';
import { withFormat } from '../../src/shared/template/withFormat';

test('parseTemplate splits text and tokens', () => {
    const parts = parseTemplate('Begins in {minutes} min, {clock.remaining|mm:ss}!');
    assert.deepEqual(parts.map((p) => p.text ?? p.token), ['Begins in ', { name: 'minutes', format: '' }, ' min, ', { name: 'clock.remaining', format: 'mm:ss' }, '!']);
    assert.deepEqual(parseTemplate(''), []);
    assert.deepEqual(parseTemplate(undefined), []);
});

test('escapes and malformed braces are literal text', () => {
    assert.equal(renderTemplate('{{minutes}}', { minutes: 5 }), '{minutes}');
    assert.equal(renderTemplate('a {{ b }} c', {}), 'a { b } c');
    assert.equal(renderTemplate('{ minutes }', { minutes: 5 }), '5'); // spaces around a name are fine
    assert.equal(renderTemplate('{}', {}), '{}');
    assert.equal(renderTemplate('{unclosed', {}), '{unclosed');
    assert.equal(renderTemplate('{1bad} {a b} {a|}', {}), '{1bad} {a b} {a|}');
    assert.equal(renderTemplate('100% {x}}', { x: 'y' }), '100% y}');
});

test('unknown names render empty and are reported', () => {
    assert.equal(renderTemplate('Hi {nope}!', {}), 'Hi !');
    assert.equal(renderTemplate('{constructor}{toString}', {}), '');
    assert.deepEqual(templateTokens('{a} {b|0} {a} {a|upper}').map((t) => t.name + '|' + t.format), ['a|', 'b|0', 'a|upper']);
    assert.deepEqual(unknownTokens('{a} {b} {b} {c.d}', new Set(['a'])), ['b', 'c.d']);
    assert.deepEqual(unknownTokens('{a} {b}', ['a', 'b']), []);
    assert.deepEqual(unknownTokens('{a} {b}', (n) => (n === 'a' ? 1 : undefined)), ['b']);
    assert.equal(hasTokens('plain {{x}}'), false);
    assert.equal(hasTokens('{x}'), true);
});

test('number formats', () => {
    assert.equal(renderTemplate('{n|0}', { n: 2.5 }), '3');
    assert.equal(renderTemplate('{n|0.0}', { n: 2 }), '2.0');
    assert.equal(renderTemplate('{n|0.00}', { n: 1.005 + 1 }), '2.00');
    assert.equal(renderTemplate('{n}', { n: 0.1 + 0.2 }), '0.3');
    assert.equal(renderTemplate('{n}', { n: NaN }), '');
    assert.equal(renderTemplate('{s|0}', { s: 'text' }), 'text');
});

test('duration formats round up to whole seconds', () => {
    const at = (fmt, v) => renderTemplate(`{t|${fmt}}`, { t: v });
    assert.equal(at('mm:ss', 65), '01:05');
    assert.equal(at('mm:ss', 600), '10:00');
    assert.equal(at('mm:ss', 5400), '90:00');
    assert.equal(at('mm:ss', 59.2), '01:00');
    assert.equal(at('mm:ss', 0), '00:00');
    assert.equal(at('mm:ss', -5), '00:00');
    assert.equal(at('hh:mm:ss', 3725), '01:02:05');
    assert.equal(at('m', 61), '2');
    assert.equal(at('m', 60), '1');
    assert.equal(at('m', 0), '0');
    assert.equal(at('s', 90.4), '91');
    assert.equal(at('time', 90), '01:30');
    assert.equal(at('time', 3600), '1:00:00');
});

test('case formats and value kinds', () => {
    assert.equal(renderTemplate('{s|upper} {s|lower}', { s: 'Hello' }), 'HELLO hello');
    assert.equal(renderTemplate('{b} {b|upper}', { b: true }), 'yes YES');
    assert.equal(renderTemplate('{l}', { l: ['a', 'b'] }), 'a, b');
    assert.equal(renderTemplate('{n|upper}', { n: 5 }), '5');
    assert.equal(renderTemplate('{s|bogus}', { s: 'x' }), 'x');
});

test('a wrapped value supplies the default format, an explicit one wins', () => {
    const lookup = (n) => (n === 'd' ? withFormat(125, 'time') : undefined);
    assert.equal(renderTemplate('{d}', lookup), '02:05');
    assert.equal(renderTemplate('{d|m}', lookup), '3');
    assert.equal(formatValue(null), '');
});

test('markup in values stays text (callers use textContent)', () => {
    assert.equal(renderTemplate('{x}', { x: '<img src=x onerror=alert(1)>' }), '<img src=x onerror=alert(1)>');
    assert.equal(renderTemplate('<b>{x}</b>', { x: 'a' }), '<b>a</b>'); // the template is not interpreted as HTML either
});

test('lookup can be a Map or a plain object, own properties only', () => {
    assert.equal(renderTemplate('{a}', new Map([['a', 1]])), '1');
    assert.equal(renderTemplate('{a}', { a: 1 }), '1');
    assert.equal(renderTemplate('{a}', null), '');
});
