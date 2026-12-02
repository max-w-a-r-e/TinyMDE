import { describe, it, expect } from 'vitest';
import { HistoryStack } from '../src/core/history';

describe('Undo/Redo HistoryStack', () => {
  it('records changes and supports undo and redo', () => {
    const history = new HistoryStack({ value: 'initial', selectionStart: 7, selectionEnd: 7 });
    expect(history.canUndo()).toBe(false);
    expect(history.canRedo()).toBe(false);

    history.push({ value: 'initial edit 1', selectionStart: 14, selectionEnd: 14 });
    history.push({ value: 'initial edit 2', selectionStart: 14, selectionEnd: 14 });

    expect(history.canUndo()).toBe(true);
    expect(history.canRedo()).toBe(false);

    const firstUndo = history.undo();
    expect(firstUndo).toEqual({ value: 'initial edit 1', selectionStart: 14, selectionEnd: 14 });
    expect(history.canRedo()).toBe(true);

    const secondUndo = history.undo();
    expect(secondUndo).toEqual({ value: 'initial', selectionStart: 7, selectionEnd: 7 });
    expect(history.canUndo()).toBe(false);

    const firstRedo = history.redo();
    expect(firstRedo).toEqual({ value: 'initial edit 1', selectionStart: 14, selectionEnd: 14 });
  });

  it('clears redo stack when a new change is pushed after undo', () => {
    const history = new HistoryStack({ value: 'a', selectionStart: 1, selectionEnd: 1 });
    history.push({ value: 'ab', selectionStart: 2, selectionEnd: 2 });
    history.undo();
    expect(history.canRedo()).toBe(true);

    history.push({ value: 'ac', selectionStart: 2, selectionEnd: 2 });
    expect(history.canRedo()).toBe(false);
    expect(history.redo()).toBeNull();
  });

  it('ignores duplicate values and enforces maxSize', () => {
    const history = new HistoryStack({ value: '0', selectionStart: 1, selectionEnd: 1 }, 2);
    expect(history.push({ value: '0', selectionStart: 0, selectionEnd: 0 })).toBe(false);

    history.push({ value: '1', selectionStart: 1, selectionEnd: 1 });
    history.push({ value: '2', selectionStart: 1, selectionEnd: 1 });
    history.push({ value: '3', selectionStart: 1, selectionEnd: 1 });

    expect(history.undo()?.value).toBe('2');
    expect(history.undo()?.value).toBe('1');
    expect(history.undo()).toBeNull();
  });
});
