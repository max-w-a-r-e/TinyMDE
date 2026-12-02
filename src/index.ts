import './ui/styles.css';
import { TinyMDEEditor, TinyMDEOptions } from './core/editor';
import { parseMarkdown, parseInline, escapeHtml } from './core/parser';
import {
  wrapSelection,
  toggleLinePrefix,
  toggleHeading,
  wrapLink,
  wrapCode,
  indentLines,
  type TextEditResult
} from './core/formatting';
import { HistoryStack, type HistoryEntry } from './core/history';
import {
  resolveKeyboardShortcut,
  type ShortcutAction,
  type KeyboardShortcutInput
} from './core/shortcuts';
import {
  TinyMDEToolbar,
  DEFAULT_TOOLBAR_ITEMS,
  type BuiltinToolbarItemId,
  type CustomToolbarItem,
  type ToolbarItemInput,
  type ToolbarConfig
} from './ui/toolbar';

/**
 * Public TinyMDE API
 */
export const TinyMDE = {
  /**
   * Initializes TinyMDE on a target textarea element.
   */
  init(options: TinyMDEOptions): TinyMDEEditor {
    return new TinyMDEEditor(options);
  },

  /**
   * Directly parses markdown to HTML without instantiating an editor.
   */
  parseMarkdown,
  parseInline,
  escapeHtml
};

export default TinyMDE;
export {
  TinyMDEEditor,
  TinyMDEToolbar,
  DEFAULT_TOOLBAR_ITEMS,
  parseMarkdown,
  parseInline,
  escapeHtml,
  wrapSelection,
  toggleLinePrefix,
  toggleHeading,
  wrapLink,
  wrapCode,
  indentLines,
  HistoryStack,
  resolveKeyboardShortcut,
  type TinyMDEOptions,
  type TextEditResult,
  type HistoryEntry,
  type ShortcutAction,
  type KeyboardShortcutInput,
  type BuiltinToolbarItemId,
  type CustomToolbarItem,
  type ToolbarItemInput,
  type ToolbarConfig
};
