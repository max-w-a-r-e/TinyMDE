export type BuiltinToolbarItemId =
  | 'bold'
  | 'italic'
  | 'heading'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'link'
  | 'quote'
  | 'code'
  | 'codeblock'
  | 'ul'
  | 'ol'
  | 'undo'
  | 'redo'
  | 'preview'
  | 'separator'
  | '|';

export interface CustomToolbarItem {
  id: string;
  label: string;
  title?: string;
  prefix?: string;
  suffix?: string;
  defaultText?: string;
  action?: () => void;
}

export type ToolbarItemInput = BuiltinToolbarItemId | CustomToolbarItem;

export type ToolbarConfig = boolean | ToolbarItemInput[];

export const DEFAULT_TOOLBAR_ITEMS: ToolbarItemInput[] = [
  'bold',
  'italic',
  'heading',
  '|',
  'quote',
  'code',
  'link',
  '|',
  'ul',
  'ol',
  'preview'
];

export interface ToolbarOptions {
  items?: ToolbarItemInput[];
  onFormat: (id: BuiltinToolbarItemId) => void;
  onInsert: (prefix: string, suffix?: string, defaultText?: string) => void;
  onTogglePreview: () => void;
  isPreviewActive: () => boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: () => boolean;
  canRedo?: () => boolean;
}

interface ResolvedToolbarItem {
  id: string;
  label: string;
  title: string;
  onClick: () => void;
  isToggle?: boolean;
}

const BUILTIN_ITEM_META: Record<
  Exclude<BuiltinToolbarItemId, 'separator' | '|'>,
  { label: string; title: string; isToggle?: boolean }
> = {
  bold: { label: 'B', title: 'Bold (Ctrl+B)' },
  italic: { label: 'I', title: 'Italic (Ctrl+I)' },
  heading: { label: 'H', title: 'Heading (#)' },
  h1: { label: 'H1', title: 'Heading 1 (#)' },
  h2: { label: 'H2', title: 'Heading 2 (##)' },
  h3: { label: 'H3', title: 'Heading 3 (###)' },
  link: { label: '🔗', title: 'Insert Link ([text](url))' },
  quote: { label: '❝', title: 'Blockquote (>)' },
  code: { label: '< >', title: 'Code (`code`)' },
  codeblock: { label: '```', title: 'Code Block (```)' },
  ul: { label: '• List', title: 'Unordered List (- item)' },
  ol: { label: '1. List', title: 'Ordered List (1. item)' },
  undo: { label: '↶', title: 'Undo (Ctrl+Z)' },
  redo: { label: '↷', title: 'Redo (Ctrl+Y)' },
  preview: { label: '👁 Preview', title: 'Toggle Split-Screen Preview', isToggle: true }
};

/**
 * Creates and manages the configurable TinyMDE toolbar.
 */
export class TinyMDEToolbar {
  public element: HTMLElement;
  private previewBtn: HTMLButtonElement | null = null;
  private undoBtn: HTMLButtonElement | null = null;
  private redoBtn: HTMLButtonElement | null = null;
  private options: ToolbarOptions;
  private items: ToolbarItemInput[];

  constructor(options: ToolbarOptions) {
    this.options = options;
    this.items = options.items ?? DEFAULT_TOOLBAR_ITEMS;
    this.element = document.createElement('div');
    this.element.className = 'tinymde-toolbar';
    this.element.setAttribute('role', 'toolbar');
    this.element.setAttribute('aria-label', 'Markdown formatting tools');
    this.render();
  }

  private resolveItem(item: ToolbarItemInput): ResolvedToolbarItem | 'separator' | null {
    if (item === '|' || item === 'separator') {
      return 'separator';
    }

    if (typeof item === 'string') {
      const meta = BUILTIN_ITEM_META[item];
      if (!meta) return null;

      if (item === 'preview') {
        return {
          id: 'preview',
          label: meta.label,
          title: meta.title,
          isToggle: true,
          onClick: () => {
            this.options.onTogglePreview();
            this.updatePreviewState();
          }
        };
      }

      if (item === 'undo') {
        return {
          id: 'undo',
          label: meta.label,
          title: meta.title,
          onClick: () => this.options.onUndo?.()
        };
      }

      if (item === 'redo') {
        return {
          id: 'redo',
          label: meta.label,
          title: meta.title,
          onClick: () => this.options.onRedo?.()
        };
      }

      return {
        id: item,
        label: meta.label,
        title: meta.title,
        onClick: () => this.options.onFormat(item)
      };
    }

    return {
      id: item.id,
      label: item.label,
      title: item.title || item.label,
      onClick: () => {
        if (item.action) {
          item.action();
        } else if (item.prefix !== undefined) {
          this.options.onInsert(item.prefix, item.suffix ?? '', item.defaultText ?? '');
        }
      }
    };
  }

  private render(): void {
    this.element.innerHTML = '';
    this.previewBtn = null;
    this.undoBtn = null;
    this.redoBtn = null;

    this.items.forEach((rawItem) => {
      const resolved = this.resolveItem(rawItem);
      if (!resolved) return;

      if (resolved === 'separator') {
        const sep = document.createElement('span');
        sep.className = 'tinymde-toolbar-separator';
        sep.setAttribute('aria-hidden', 'true');
        this.element.appendChild(sep);
        return;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tinymde-btn tinymde-btn-${resolved.id}`;
      btn.textContent = resolved.label;
      btn.title = resolved.title;
      btn.setAttribute('aria-label', resolved.title);
      btn.dataset.tool = resolved.id;

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        resolved.onClick();
      });

      if (resolved.isToggle) {
        this.previewBtn = btn;
        if (this.options.isPreviewActive()) {
          btn.classList.add('active');
        }
      }

      if (resolved.id === 'undo') {
        this.undoBtn = btn;
      } else if (resolved.id === 'redo') {
        this.redoBtn = btn;
      }

      this.element.appendChild(btn);
    });

    this.updateHistoryState();
  }

  public setItems(items: ToolbarItemInput[]): void {
    this.items = items;
    this.render();
  }

  public getItemIds(): string[] {
    return this.items
      .filter((item) => item !== '|' && item !== 'separator')
      .map((item) => (typeof item === 'string' ? item : item.id));
  }

  public updatePreviewState(): void {
    if (this.previewBtn) {
      if (this.options.isPreviewActive()) {
        this.previewBtn.classList.add('active');
      } else {
        this.previewBtn.classList.remove('active');
      }
    }
  }

  public updateHistoryState(): void {
    if (this.undoBtn && this.options.canUndo) {
      this.undoBtn.disabled = !this.options.canUndo();
    }
    if (this.redoBtn && this.options.canRedo) {
      this.redoBtn.disabled = !this.options.canRedo();
    }
  }

  public destroy(): void {
    this.element.remove();
  }
}
