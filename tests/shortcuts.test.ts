import { describe, it, expect } from 'vitest';
import { resolveKeyboardShortcut } from '../src/core/shortcuts';

describe('Keyboard Shortcuts', () => {
  it('resolves Ctrl+B and Cmd+B to bold', () => {
    expect(resolveKeyboardShortcut({ key: 'b', ctrlKey: true })).toBe('bold');
    expect(resolveKeyboardShortcut({ key: 'B', metaKey: true })).toBe('bold');
  });

  it('resolves Ctrl+I and Cmd+I to italic', () => {
    expect(resolveKeyboardShortcut({ key: 'i', ctrlKey: true })).toBe('italic');
    expect(resolveKeyboardShortcut({ key: 'I', metaKey: true })).toBe('italic');
  });

  it('resolves Tab and Shift+Tab to indent and outdent', () => {
    expect(resolveKeyboardShortcut({ key: 'Tab' })).toBe('indent');
    expect(resolveKeyboardShortcut({ key: 'Tab', shiftKey: true })).toBe('outdent');
    expect(resolveKeyboardShortcut({ key: 'Tab', ctrlKey: true })).toBeNull();
  });

  it('resolves undo and redo shortcuts', () => {
    expect(resolveKeyboardShortcut({ key: 'z', ctrlKey: true })).toBe('undo');
    expect(resolveKeyboardShortcut({ key: 'y', ctrlKey: true })).toBe('redo');
    expect(resolveKeyboardShortcut({ key: 'z', ctrlKey: true, shiftKey: true })).toBe('redo');
  });

  it('returns null for unhandled keys', () => {
    expect(resolveKeyboardShortcut({ key: 'a' })).toBeNull();
    expect(resolveKeyboardShortcut({ key: 'b', ctrlKey: true, altKey: true })).toBeNull();
  });
});
