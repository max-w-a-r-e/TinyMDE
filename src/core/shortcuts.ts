export type ShortcutAction =
  | 'bold'
  | 'italic'
  | 'link'
  | 'indent'
  | 'outdent'
  | 'undo'
  | 'redo';

export interface KeyboardShortcutInput {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

/**
 * Resolves a keyboard event into a TinyMDE shortcut action, or null if unhandled.
 */
export function resolveKeyboardShortcut(event: KeyboardShortcutInput): ShortcutAction | null {
  const mod = Boolean(event.ctrlKey || event.metaKey);
  const alt = Boolean(event.altKey);
  const shift = Boolean(event.shiftKey);
  const key = event.key.toLowerCase();

  if (event.key === 'Tab' && !mod && !alt) {
    return shift ? 'outdent' : 'indent';
  }

  if (!mod || alt) {
    return null;
  }

  if (key === 'b' && !shift) {
    return 'bold';
  }
  if (key === 'i' && !shift) {
    return 'italic';
  }
  if (key === 'k' && !shift) {
    return 'link';
  }
  if (key === 'z') {
    return shift ? 'redo' : 'undo';
  }
  if (key === 'y' && !shift) {
    return 'redo';
  }

  return null;
}
