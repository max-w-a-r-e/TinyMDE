import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TinyMDEToolbar, DEFAULT_TOOLBAR_ITEMS } from '../src/ui/toolbar';
import { TinyMDEEditor } from '../src/core/editor';

class MockClassList {
  private classes = new Set<string>();
  add(...tokens: string[]) {
    tokens.forEach((t) => this.classes.add(t));
  }
  remove(...tokens: string[]) {
    tokens.forEach((t) => this.classes.delete(t));
  }
  contains(token: string) {
    return this.classes.has(token);
  }
}

class MockElement {
  public tagName: string;
  public className = '';
  public classList = new MockClassList();
  public style: Record<string, string> = {};
  public dataset: Record<string, string> = {};
  public attributes: Record<string, string> = {};
  public children: MockElement[] = [];
  public parentNode: MockElement | null = null;
  public nextSibling: MockElement | null = null;
  public listeners: Record<string, Array<(e: unknown) => void>> = {};
  public value = '';
  public placeholder = '';
  public spellcheck = true;
  public disabled = false;
  public type = '';
  public title = '';
  public textContent = '';
  public selectionStart = 0;
  public selectionEnd = 0;
  private _innerHTML = '';

  constructor(tagName: string) {
    this.tagName = tagName.toUpperCase();
  }

  get innerHTML() {
    return this._innerHTML;
  }

  set innerHTML(val: string) {
    this._innerHTML = val;
    if (val === '') {
      this.children = [];
    }
  }

  setAttribute(name: string, val: string) {
    this.attributes[name] = val;
  }

  appendChild(child: MockElement) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  insertBefore(newNode: MockElement, _refNode: MockElement | null) {
    newNode.parentNode = this;
    this.children.push(newNode);
    return newNode;
  }

  addEventListener(type: string, fn: (e: unknown) => void) {
    if (!this.listeners[type]) this.listeners[type] = [];
    this.listeners[type].push(fn);
  }

  removeEventListener(type: string, fn: (e: unknown) => void) {
    if (!this.listeners[type]) return;
    this.listeners[type] = this.listeners[type].filter((l) => l !== fn);
  }

  dispatchEvent(event: { type: string; preventDefault?: () => void }) {
    const list = this.listeners[event.type] || [];
    list.forEach((fn) => fn(event));
    return true;
  }

  setSelectionRange(start: number, end: number) {
    this.selectionStart = start;
    this.selectionEnd = end;
  }

  focus() {}

  remove() {
    if (this.parentNode) {
      this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
      this.parentNode = null;
    }
  }
}

describe('Configurable Toolbar & Editor Integration', () => {
  const originalDocument = globalThis.document;
  const originalEvent = globalThis.Event;

  beforeEach(() => {
    (globalThis as unknown as { document: unknown }).document = {
      createElement: (tag: string) => new MockElement(tag),
      querySelector: () => null
    };
    (globalThis as unknown as { Event: unknown }).Event = class {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    };
  });

  afterEach(() => {
    (globalThis as unknown as { document: unknown }).document = originalDocument;
    (globalThis as unknown as { Event: unknown }).Event = originalEvent;
  });

  it('renders only configured toolbar items in specified order', () => {
    const formatted: string[] = [];
    const toolbar = new TinyMDEToolbar({
      items: ['bold', 'italic', '|', 'quote', 'code', 'link', 'heading'],
      onFormat: (id) => formatted.push(id),
      onInsert: () => {},
      onTogglePreview: () => {},
      isPreviewActive: () => true
    });

    expect(toolbar.getItemIds()).toEqual(['bold', 'italic', 'quote', 'code', 'link', 'heading']);
    expect(toolbar.element.children.length).toBe(7);
    expect(toolbar.element.children[2].className).toBe('tinymde-toolbar-separator');

    const quoteBtn = toolbar.element.children[3];
    quoteBtn.dispatchEvent({ type: 'click', preventDefault: () => {} });
    expect(formatted).toEqual(['quote']);
  });

  it('includes bold, italic, heading, link, quote, and code in default toolbar', () => {
    const ids = DEFAULT_TOOLBAR_ITEMS.filter((i) => i !== '|' && i !== 'separator');
    expect(ids).toEqual(
      expect.arrayContaining(['bold', 'italic', 'heading', 'link', 'quote', 'code'])
    );
  });

  it('supports disabling toolbar with toolbar: false and wires shortcuts & history', () => {
    const parent = new MockElement('div');
    const textarea = new MockElement('textarea');
    textarea.value = 'Hello world';
    parent.appendChild(textarea);

    const editor = new TinyMDEEditor({
      selector: textarea as unknown as HTMLTextAreaElement,
      toolbar: false,
      preview: false
    });

    expect(editor.toolbar).toBeNull();

    // Select 'world' and press Ctrl+B
    editor.inputElement.setSelectionRange(6, 11);
    editor.inputElement.dispatchEvent({
      type: 'keydown',
      key: 'b',
      ctrlKey: true,
      preventDefault: () => {}
    } as unknown as Event);

    expect(editor.getContent()).toBe('Hello **world**');
    expect(editor.canUndo()).toBe(true);

    // Undo via Ctrl+Z
    editor.inputElement.dispatchEvent({
      type: 'keydown',
      key: 'z',
      ctrlKey: true,
      preventDefault: () => {}
    } as unknown as Event);

    expect(editor.getContent()).toBe('Hello world');
    expect(editor.canRedo()).toBe(true);

    // Redo via Ctrl+Y
    editor.inputElement.dispatchEvent({
      type: 'keydown',
      key: 'y',
      ctrlKey: true,
      preventDefault: () => {}
    } as unknown as Event);

    expect(editor.getContent()).toBe('Hello **world**');

    editor.destroy();
  });
});
