import { parseMarkdown } from './parser';
import {
  TextEditResult,
  toggleHeading,
  toggleLinePrefix,
  wrapCode,
  wrapLink,
  wrapSelection
} from './formatting';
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

  private isPreviewOpen: boolean;
  private originalDisplay: string;
  private boundOnInput: (e: Event) => void;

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
        isPreviewActive: () => this.isPreviewOpen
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
    this.boundOnInput = () => this.syncToOriginal();
    this.inputElement.addEventListener('input', this.boundOnInput);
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
   * Applies a TextEditResult to the textarea and syncs state.
   */
  protected applyTextEdit(result: TextEditResult): void {
    const input = this.inputElement;
    input.focus();
    input.value = result.value;
    input.setSelectionRange(result.selectionStart, result.selectionEnd);
    this.syncToOriginal();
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
    this.syncToOriginal();
  }

  /**
   * Cleans up editor DOM elements and restores original textarea.
   */
  public destroy(): void {
    this.inputElement.removeEventListener('input', this.boundOnInput);
    this.toolbar?.destroy();
    this.container.remove();
    this.originalTextarea.style.display = this.originalDisplay;
  }
}
