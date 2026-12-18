import { expect, test } from 'vitest';
import { History } from '../../src/editor/history/History';
import { labelForPath } from '../../src/editor/history/labelForPath';

/** a tiny "document": the history holds numbers, the caller applies them */
test('undo and redo put the state from before back, and the labels name the change', () => {
    const h = new History<number>();
    expect(h.undoLabel()).toBeNull();
    h.record(1, 'Fill colour', undefined, 0);
    h.record(2, 'Move', undefined, 10);
    expect(h.undoLabel()).toBe('Move');
    expect(h.undo(3)).toEqual({ state: 2, label: 'Move' });
    expect(h.redoLabel()).toBe('Move');
    expect(h.undoLabel()).toBe('Fill colour');
    expect(h.undo(2)).toEqual({ state: 1, label: 'Fill colour' });
    expect(h.undo(1)).toBeNull();
    expect(h.redo(1)).toEqual({ state: 2, label: 'Fill colour' });
    expect(h.redo(2)).toEqual({ state: 3, label: 'Move' });
    expect(h.redo(3)).toBeNull();
    expect(h.undoLabel()).toBe('Move');
});

test('peek shows the state the next undo or redo goes to', () => {
    const h = new History<number>();
    h.record(1, 'a', undefined, 0);
    expect(h.peekUndo()).toBe(1);
    expect(h.peekRedo()).toBeUndefined();
    h.undo(2);
    expect(h.peekRedo()).toBe(2);
});

test('a new change clears what could be redone', () => {
    const h = new History<number>();
    h.record(1, 'a', undefined, 0);
    h.undo(2);
    expect(h.redoLabel()).toBe('a');
    h.record(1, 'b', undefined, 5);
    expect(h.redoLabel()).toBeNull();
});

test('changes with one key close together are one step; a pause or another key starts a new one', () => {
    const h = new History<number>(100, 1000);
    h.record(1, 'Nudge', 'nudge', 0);
    expect(h.joins('nudge', 400)).toBe(true);
    h.record(2, 'Nudge', 'nudge', 400); // joins: keeps the first "before"
    h.record(3, 'Nudge', 'nudge', 1300); // within a second of the last one
    expect(h.size).toBe(1);
    expect(h.undo(4)).toEqual({ state: 1, label: 'Nudge' });
    h.redo(1);
    h.record(5, 'Nudge', 'nudge', 5000); // after a pause (and redo entries never join)
    expect(h.size).toBe(2);
    h.record(6, 'Other', 'other', 5100);
    expect(h.size).toBe(3);
    expect(h.joins(undefined, 5100)).toBe(false);
});

test('it keeps the last 100 steps', () => {
    const h = new History<number>(100, 1000);
    for (let i = 0; i < 130; i++) h.record(i, 'x' + i, undefined, i);
    expect(h.size).toBe(100);
    expect(h.undoLabel()).toBe('x129');
    let last = -1;
    for (let r = h.undo(0); r; r = h.undo(0)) last = r.state;
    expect(last).toBe(30);
    h.clear();
    expect(h.size).toBe(0);
    expect(h.redoLabel()).toBeNull();
});

test('labels for design paths', () => {
    expect(labelForPath('background.colour')).toBe('Fill colour');
    expect(labelForPath('layout.attach.gap')).toBe('Gap');
    expect(labelForPath('type.letterSpacing')).toBe('Letter spacing');
    expect(labelForPath('animation.stagger')).toBe('Stagger');
});
