import { describe, it, expect } from 'vitest';
import {
  wrapSelection,
  toggleHeading,
  toggleLinePrefix,
  wrapLink,
  wrapCode,
  indentLines
} from '../src/core/formatting';

describe('Text Selection Wrapping & Formatting', () => {
  describe('wrapSelection', () => {
    it('wraps selected text with bold markers', () => {
      const res = wrapSelection('Hello world', 6, 11, '**', '**', 'bold text');
      expect(res.value).toBe('Hello **world**');
      expect(res.selectionStart).toBe(8);
      expect(res.selectionEnd).toBe(13);
    });

    it('inserts default text when selection is empty', () => {
      const res = wrapSelection('Hello ', 6, 6, '*', '*', 'italic text');
      expect(res.value).toBe('Hello *italic text*');
      expect(res.selectionStart).toBe(7);
      expect(res.selectionEnd).toBe(18);
    });

    it('unwraps when selection is already surrounded by markers', () => {
      const res = wrapSelection('Hello **world**', 8, 13, '**', '**', 'bold text');
      expect(res.value).toBe('Hello world');
      expect(res.selectionStart).toBe(6);
      expect(res.selectionEnd).toBe(11);
    });

    it('does not confuse **bold** with *italic* when toggling italic', () => {
      const res = wrapSelection('**world**', 2, 7, '*', '*', 'italic text');
      expect(res.value).toBe('***world***');
    });
  });

  describe('toggleHeading', () => {
    it('cycles heading levels (# -> ## -> ### -> plain)', () => {
      let res = toggleHeading('Title', 0, 5);
      expect(res.value).toBe('# Title');

      res = toggleHeading(res.value, 0, res.value.length);
      expect(res.value).toBe('## Title');

      res = toggleHeading(res.value, 0, res.value.length);
      expect(res.value).toBe('### Title');

      res = toggleHeading(res.value, 0, res.value.length);
      expect(res.value).toBe('Title');
    });

    it('sets and toggles a specific heading level', () => {
      const h2 = toggleHeading('Section', 2, 2, 2);
      expect(h2.value).toBe('## Section');

      const plain = toggleHeading(h2.value, 3, 3, 2);
      expect(plain.value).toBe('Section');
    });
  });

  describe('toggleLinePrefix (quote & lists)', () => {
    it('toggles blockquote prefix on multiple lines', () => {
      const text = 'Line 1\nLine 2';
      const quoted = toggleLinePrefix(text, 0, text.length, '> ', 'Quote');
      expect(quoted.value).toBe('> Line 1\n> Line 2');

      const unquoted = toggleLinePrefix(quoted.value, 0, quoted.value.length, '> ', 'Quote');
      expect(unquoted.value).toBe('Line 1\nLine 2');
    });
  });

  describe('wrapLink', () => {
    it('wraps selected text as link label', () => {
      const res = wrapLink('Click here now', 6, 10);
      expect(res.value).toBe('Click [here](https://) now');
      expect(res.selectionStart).toBe(7);
      expect(res.selectionEnd).toBe(11);
    });

    it('uses selected URL as link target', () => {
      const res = wrapLink('Visit https://example.com today', 6, 25);
      expect(res.value).toBe('Visit [link text](https://example.com) today');
      expect(res.selectionStart).toBe(7);
      expect(res.selectionEnd).toBe(16);
    });
  });

  describe('wrapCode', () => {
    it('uses inline backticks for single-line selection', () => {
      const res = wrapCode('Use const x', 4, 11);
      expect(res.value).toBe('Use `const x`');
    });

    it('uses fenced code block for multiline selection', () => {
      const res = wrapCode('line1\nline2', 0, 11);
      expect(res.value).toBe('```\nline1\nline2\n```');
    });
  });

  describe('indentLines (Tab / Shift+Tab)', () => {
    it('inserts two spaces at single cursor position', () => {
      const res = indentLines('hello', 2, 2, false);
      expect(res.value).toBe('he  llo');
      expect(res.selectionStart).toBe(4);
      expect(res.selectionEnd).toBe(4);
    });

    it('indents and outdents multi-line selections', () => {
      const text = 'item 1\nitem 2';
      const indented = indentLines(text, 0, text.length, false);
      expect(indented.value).toBe('  item 1\n  item 2');

      const outdented = indentLines(indented.value, 0, indented.value.length, true);
      expect(outdented.value).toBe('item 1\nitem 2');
    });
  });
});
