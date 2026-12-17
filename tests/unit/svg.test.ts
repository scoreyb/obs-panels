import { test } from 'vitest';
import assert from 'node:assert/strict';
import { guardSvg } from '../../src/shared/svg/guardSvg';
import { normalizeDesign } from '../../src/shared/design/normalizeDesign';

test('script elements and their content are removed', () => {
    const out = guardSvg('<svg viewBox="0 0 10 10"><script>alert(1)</script><rect width="5" height="5"/></svg>');
    assert.doesNotMatch(out, /script|alert/i);
    assert.match(out, /<rect/);
});

test('on* handlers are stripped, in any quoting style or case', () => {
    const out = guardSvg(`<svg><rect onclick="x()" OnLoad='y()' onmouseover=z() width="1"/><circle onerror = "q" r="2"/></svg>`);
    assert.doesNotMatch(out, /on[a-z]+\s*=/i);
    assert.match(out, /width="1"/);
});

test('foreignObject (even nested) is removed with its content', () => {
    const out = guardSvg('<svg><foreignObject><div><foreignObject>x</foreignObject>y</div><iframe src="http://e"></iframe></foreignObject><g/></svg>');
    assert.doesNotMatch(out, /foreignObject|iframe|<div/i);
    assert.match(out, /<g\/>/);
});

test('external and script hrefs are dropped, internal references are kept', () => {
    const out = guardSvg('<svg><use href="http://evil.test/a.svg#x"/><a xlink:href="javascript:alert(1)"><rect/></a><use href="#ok"/><image href="https://evil.test/p.png"/></svg>');
    assert.doesNotMatch(out, /evil|javascript/i);
    assert.match(out, /href="#ok"/);
});

test('unsafe style values are dropped, safe ones kept', () => {
    const out = guardSvg('<svg><rect style="fill:url(http://evil.test/x)"/><rect style="fill:red"/><rect style="background:url(#grad)"/></svg>');
    assert.doesNotMatch(out, /evil/);
    assert.match(out, /fill:red/);
});

test('non-svg input and oversized input are rejected', () => {
    assert.equal(guardSvg('<div>hi</div>'), '');
    assert.equal(guardSvg('hello'), '');
    assert.equal(guardSvg(null), '');
    assert.equal(guardSvg('<svg>' + 'x'.repeat(70000) + '</svg>'), '');
});

test('a clean svg passes through intact', () => {
    const src = '<svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="4" class="a-dash" stroke-dasharray="70 10"/></svg>';
    assert.equal(guardSvg(src), src.replace('"/></svg>', '"/></svg>'));
});

test('normalizeDesign guards background.svg', () => {
    const d = normalizeDesign({ background: { type: 'svg', svg: '<svg><script>1</script><circle onclick="2" r="3"/></svg>' } });
    assert.doesNotMatch(d.background.svg, /script|onclick/);
    assert.match(d.background.svg, /circle/);
});
