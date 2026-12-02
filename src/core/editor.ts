import { parseMarkdown } from './parser';
import {
  TextEditResult,
  indentLines,
  toggleHeading,
  toggleLinePrefix,
  wrapCode,
  wrapLink,
  wrapSelection
} from './formatting';
import { HistoryStack } from './history';
import { resolveKeyboardShortcut } from './shortcuts';
import {
  BuiltinToolbarItemId,
  DEFAULT_TOOLBAR_ITEMS,
  TinyMDEToolbar,
  ToolbarConfig
} from '../ui/toolbar';

export interface TinyMDEOptions {
  /**
   * CSS selector or target HTMLTextAreaElement to replace.
   */
  selector: string | HTMLTextAreaElement;

  /**
   * Whether to display the split-screen preview on initialization.
   * Defaults to true.
   */
  preview?: boolean;

  /**
   * Placeholder text when the editor is empty.
   */
  placeholder?: string;

  /**
   * Toolbar configuration: `false` to hide, `true` for defaults,
   * or an array of built-in IDs / custom toolbar items.
   */
  toolbar?: ToolbarConfig;

  /**
   * Maximum number of undo/redo history entries. Defaults to 100.
   */
  historyLimit?: number;
}

/**
 * TinyMDE Editor Instance
 */
export class TinyMDEEditor {
  public originalTextarea: HTMLTextAreaElement;
  public container: HTMLElement;
  public toolbar: TinyMDEToolbar | null;
  public inputElement: HTMLTextAreaElement;
  public previewElement: HTMLElement;
  public previewContainer: HTMLElement;
  public history: HistoryStack;

  private isPreviewOpen: boolean;
  private originalDisplay: string;
  private boundOnInput: (e: Event) => void;
  private boundOnKeyDown: (e: KeyboardEvent) => void;

  constructor(options: TinyMDEOptions) {
    // Resolve target textarea
    if (typeof options.selector === 'string') {
      const el = document.querySelector<HTMLTextAreaElement>(options.selector);
      if (!el || el.tagName !== 'TEXTAREA') {
        throw new Error(`[TinyMDE] Element not found for selector: "${options.selector}"`);
      }
      this.originalTextarea = el;
    } else if (options.selector && options.selector.tagName === 'TEXTAREA') {
      this.originalTextarea = options.selector;
    } else {
      throw new Error('[TinyMDE] A valid selector string or HTMLTextAreaElement must be provided.');
    }

    this.isPreviewOpen = options.preview !== false;
    this.originalDisplay = this.originalTextarea.style.display;

    // Build DOM structure
    this.container = document.createElement('div');
    this.container.className = 'tinymde-container';
    if (!this.isPreviewOpen) {
      this.container.classList.add('preview-hidden');
    }

    // History
    const initialValue = this.originalTextarea.value || '';
    this.history = new HistoryStack(
      { value: initialValue, selectionStart: 0, selectionEnd: 0 },
      options.historyLimit ?? 100
    );

    // Toolbar
    if (options.toolbar === false) {
      this.toolbar = null;
    } else {
      const toolbarItems = Array.isArray(options.toolbar)
        ? options.toolbar
        : DEFAULT_TOOLBAR_ITEMS;
      this.toolbar = new TinyMDEToolbar({
        items: toolbarItems,
        onFormat: (id) => this.applyFormat(id),
        onInsert: (prefix, suffix, defaultText) => this.insertMarkdown(prefix, suffix, defaultText),
        onTogglePreview: () => this.togglePreview(),
        isPreviewActive: () => this.isPreviewOpen,
        onUndo: () => this.undo(),
        onRedo: () => this.redo(),
        canUndo: () => this.canUndo(),
        canRedo: () => this.canRedo()
      });
      this.container.appendChild(this.toolbar.element);
    }

    // Body
    const body = document.createElement('div');
    body.className = 'tinymde-body';

    // Editor Pane
    const editorPane = document.createElement('div');
    editorPane.className = 'tinymde-pane tinymde-pane-editor';

    this.inputElement = document.createElement('textarea');
    this.inputElement.className = 'tinymde-input';
    this.inputElement.value = this.originalTextarea.value || '';
    if (options.placeholder) {
      this.inputElement.placeholder = options.placeholder;
    } else if (this.originalTextarea.placeholder) {
      this.inputElement.placeholder = this.originalTextarea.placeholder;
    }
    this.inputElement.spellcheck = false;
    editorPane.appendChild(this.inputElement);
    body.appendChild(editorPane);

    // Preview Pane
    this.previewContainer = document.createElement('div');
    this.previewContainer.className = 'tinymde-pane tinymde-pane-preview';

    this.previewElement = document.createElement('div');
    this.previewElement.className = 'tinymde-preview';
    this.previewContainer.appendChild(this.previewElement);
    body.appendChild(this.previewContainer);

    this.container.appendChild(body);

    // Hide original textarea and insert editor in DOM
    this.originalTextarea.style.display = 'none';
    this.originalTextarea.parentNode?.insertBefore(this.container, this.originalTextarea.nextSibling);

    // Initial render
    this.updatePreview();

    // Event listeners
    this.boundOnInput = () => {
      this.history.push({
        value: this.inputElement.value,
        selectionStart: this.inputElement.selectionStart ?? this.inputElement.value.length,
        selectionEnd: this.inputElement.selectionEnd ?? this.inputElement.value.length
      });
      this.toolbar?.updateHistoryState();
      this.syncToOriginal();
    };
    this.boundOnKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);

    this.inputElement.addEventListener('input', this.boundOnInput);
    this.inputElement.addEventListener('keydown', this.boundOnKeyDown);
  }

  /**
   * Handles keyboard shortcuts (Ctrl+B, Ctrl+I, Ctrl+K, Tab/Shift+Tab, Ctrl+Z/Y).
   */
  private handleKeyDown(e: KeyboardEvent): void {
    const action = resolveKeyboardShortcut(e);
    if (!action) return;

    e.preventDefault();

    switch (action) {
      case 'bold':
      case 'italic':
      case 'link':
        this.applyFormat(action);
        break;
      case 'indent':
      case 'outdent': {
        const start = this.inputElement.selectionStart ?? this.inputElement.value.length;
        const end = this.inputElement.selectionEnd ?? this.inputElement.value.length;
        const result = indentLines(this.inputElement.value, start, end, action === 'outdent');
        this.applyTextEdit(result);
        break;
      }
      case 'undo':
        this.undo();
        break;
      case 'redo':
        this.redo();
        break;
    }
  }

  /**
   * Synchronizes editor content back to the original textarea and updates preview.
   */
  private syncToOriginal(): void {
    const content = this.inputElement.value;
    if (this.originalTextarea.value !== content) {
      this.originalTextarea.value = content;
      // Dispatch events so external form handlers and validators detect changes
      this.originalTextarea.dispatchEvent(new Event('input', { bubbles: true }));
      this.originalTextarea.dispatchEvent(new Event('change', { bubbles: true }));
    }
    this.updatePreview();
  }

  /**
   * Re-renders markdown into the preview pane.
   */
  private updatePreview(): void {
    if (this.isPreviewOpen) {
      this.previewElement.innerHTML = parseMarkdown(this.inputElement.value);
    }
  }

  /**
   * Applies a TextEditResult to the textarea, records history, and syncs state.
   */
  protected applyTextEdit(result: TextEditResult): void {
    const input = this.inputElement;
    input.focus();
    input.value = result.value;
    input.setSelectionRange(result.selectionStart, result.selectionEnd);
    this.history.push({
      value: result.value,
      selectionStart: result.selectionStart,
      selectionEnd: result.selectionEnd
    });
    this.toolbar?.updateHistoryState();
    this.syncToOriginal();
  }

  /**
   * Undoes the last edit using the internal history stack.
   */
  public undo(): boolean {
    const entry = this.history.undo();
    if (!entry) return false;

    this.inputElement.focus();
    this.inputElement.value = entry.value;
    this.inputElement.setSelectionRange(entry.selectionStart, entry.selectionEnd);
    this.toolbar?.updateHistoryState();
    this.syncToOriginal();
    return true;
  }

  /**
   * Redoes the previously undone edit using the internal history stack.
   */
  public redo(): boolean {
    const entry = this.history.redo();
    if (!entry) return false;

    this.inputElement.focus();
    this.inputElement.value = entry.value;
    this.inputElement.setSelectionRange(entry.selectionStart, entry.selectionEnd);
    this.toolbar?.updateHistoryState();
    this.syncToOriginal();
    return true;
  }

  public canUndo(): boolean {
    return this.history.canUndo();
  }

  public canRedo(): boolean {
    return this.history.canRedo();
  }

  /**
   * Applies a built-in Markdown formatting action to the current selection.
   */
  public applyFormat(id: BuiltinToolbarItemId): void {
    const input = this.inputElement;
    const value = input.value;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? value.length;

    let result: TextEditResult | null = null;

    switch (id) {
      case 'bold':
        result = wrapSelection(value, start, end, '**', '**', 'bold text', true);
        break;
      case 'italic':
        result = wrapSelection(value, start, end, '*', '*', 'italic text', true);
        break;
      case 'heading':
        result = toggleHeading(value, start, end, undefined, 'Heading');
        break;
      case 'h1':
        result = toggleHeading(value, start, end, 1, 'Heading 1');
        break;
      case 'h2':
        result = toggleHeading(value, start, end, 2, 'Heading 2');
        break;
      case 'h3':
        result = toggleHeading(value, start, end, 3, 'Heading 3');
        break;
      case 'link':
        result = wrapLink(value, start, end, 'link text', 'https://');
        break;
      case 'quote':
        result = toggleLinePrefix(value, start, end, '> ', 'Quote');
        break;
      case 'code':
        result = wrapCode(value, start, end, 'code');
        break;
      case 'codeblock':
        result = wrapSelection(value, start, end, '```\n', '\n```', 'code block', true);
        break;
      case 'ul':
        result = toggleLinePrefix(value, start, end, '- ', 'List item');
        break;
      case 'ol':
        result = toggleLinePrefix(value, start, end, '1. ', 'Numbered item');
        break;
      default:
        break;
    }

    if (result) {
      this.applyTextEdit(result);
    }
  }

  /**
   * Inserts markdown formatting at current cursor selection.
   */
  public insertMarkdown(prefix: string, suffix = '', defaultText = ''): void {
    const input = this.inputElement;
    const value = input.value;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? value.length;

    const result = wrapSelection(value, start, end, prefix, suffix, defaultText, false);
    this.applyTextEdit(result);
  }

  /**
   * Toggles the split-screen preview visibility.
   */
  public togglePreview(visible?: boolean): void {
    this.isPreviewOpen = typeof visible === 'boolean' ? visible : !this.isPreviewOpen;
    if (this.isPreviewOpen) {
      this.container.classList.remove('preview-hidden');
      this.updatePreview();
    } else {
      this.container.classList.add('preview-hidden');
    }
    this.toolbar?.updatePreviewState();
  }

  /**
   * Returns current markdown text.
   */
  public getContent(): string {
    return this.inputElement.value;
  }

  /**
   * Sets editor markdown content, updating original textarea and preview.
   */
  public setContent(markdown: string): void {
    this.inputElement.value = markdown;
    this.history.push({
      value: markdown,
      selectionStart: markdown.length,
      selectionEnd: markdown.length
    });
    this.toolbar?.updateHistoryState();
    this.syncToOriginal();
  }

  /**
   * Cleans up editor DOM elements and restores original textarea.
   */
  public destroy(): void {
    this.inputElement.removeEventListener('input', this.boundOnInput);
    this.inputElement.removeEventListener('keydown', this.boundOnKeyDown);
    this.toolbar?.destroy();
    this.container.remove();
    this.originalTextarea.style.display = this.originalDisplay;
  }
}
