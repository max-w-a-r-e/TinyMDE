export interface TextEditResult {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

/**
 * Wraps or unwraps the current selection in a text string with `prefix` and `suffix`.
 */
export function wrapSelection(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  prefix: string,
  suffix = '',
  defaultText = '',
  toggle = true
): TextEditResult {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));

  const before = value.substring(0, start);
  const selected = value.substring(start, end);
  const after = value.substring(end);

  if (toggle && prefix.length > 0 && suffix.length > 0) {
    // Avoid mistaking bold (**) for italic (*) when checking surrounding markers
    const isSingleStarCollision =
      prefix === '*' && suffix === '*' && before.endsWith('**') && after.startsWith('**');

    if (!isSingleStarCollision && before.endsWith(prefix) && after.startsWith(suffix)) {
      const newBefore = before.slice(0, before.length - prefix.length);
      const newAfter = after.slice(suffix.length);
      const newStart = start - prefix.length;
      return {
        value: `${newBefore}${selected}${newAfter}`,
        selectionStart: newStart,
        selectionEnd: newStart + selected.length
      };
    }

    const isSelectedSingleStarCollision =
      prefix === '*' &&
      suffix === '*' &&
      selected.startsWith('**') &&
      selected.endsWith('**') &&
      selected.length >= 4;

    if (
      !isSelectedSingleStarCollision &&
      selected.length >= prefix.length + suffix.length &&
      selected.startsWith(prefix) &&
      selected.endsWith(suffix)
    ) {
      const inner = selected.slice(prefix.length, selected.length - suffix.length);
      return {
        value: `${before}${inner}${after}`,
        selectionStart: start,
        selectionEnd: start + inner.length
      };
    }
  }

  const textToInsert = selected || defaultText;
  const replacement = `${prefix}${textToInsert}${suffix}`;
  const newStart = start + prefix.length;

  return {
    value: `${before}${replacement}${after}`,
    selectionStart: newStart,
    selectionEnd: newStart + textToInsert.length
  };
}

/**
 * Finds the start and end indices covering all lines touched by the current selection.
 */
function getSelectedLineRange(
  value: string,
  selectionStart: number,
  selectionEnd: number
): { lineStart: number; lineEnd: number } {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));

  const lineStart = value.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  let lineEnd = value.indexOf('\n', end);
  if (lineEnd === -1) {
    lineEnd = value.length;
  }

  // If selection ends right at the start of a new line (after '\n') and is non-empty,
  // don't include that trailing empty/next line.
  if (end > start && value[end - 1] === '\n') {
    lineEnd = end - 1;
  }

  return { lineStart, lineEnd };
}

/**
 * Toggles a line prefix (e.g. `> `, `- `, `1. `) across all selected lines.
 */
export function toggleLinePrefix(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  prefix: string,
  defaultText = ''
): TextEditResult {
  const { lineStart, lineEnd } = getSelectedLineRange(value, selectionStart, selectionEnd);
  const block = value.substring(lineStart, lineEnd);

  if (block.length === 0 && defaultText.length > 0) {
    const before = value.substring(0, lineStart);
    const after = value.substring(lineEnd);
    const inserted = `${prefix}${defaultText}`;
    return {
      value: `${before}${inserted}${after}`,
      selectionStart: lineStart + prefix.length,
      selectionEnd: lineStart + inserted.length
    };
  }

  const lines = block.split('\n');
  const nonEmptyLines = lines.filter((l) => l.length > 0);
  const allHavePrefix =
    nonEmptyLines.length > 0 && nonEmptyLines.every((l) => l.startsWith(prefix));

  const updatedLines = lines.map((line) => {
    if (allHavePrefix) {
      return line.startsWith(prefix) ? line.slice(prefix.length) : line;
    }
    return line.length > 0 || lines.length === 1 ? `${prefix}${line}` : line;
  });

  const updatedBlock = updatedLines.join('\n');
  const before = value.substring(0, lineStart);
  const after = value.substring(lineEnd);

  return {
    value: `${before}${updatedBlock}${after}`,
    selectionStart: lineStart,
    selectionEnd: lineStart + updatedBlock.length
  };
}

/**
 * Cycles heading levels (# -> ## -> ### -> none) on the selected line(s),
 * or sets a specific heading level (1-3) when `level` is provided.
 */
export function toggleHeading(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  level?: 1 | 2 | 3,
  defaultText = 'Heading'
): TextEditResult {
  const { lineStart, lineEnd } = getSelectedLineRange(value, selectionStart, selectionEnd);
  const block = value.substring(lineStart, lineEnd);

  if (block.length === 0) {
    const prefix = '#'.repeat(level ?? 1) + ' ';
    const before = value.substring(0, lineStart);
    const after = value.substring(lineEnd);
    const inserted = `${prefix}${defaultText}`;
    return {
      value: `${before}${inserted}${after}`,
      selectionStart: lineStart + prefix.length,
      selectionEnd: lineStart + inserted.length
    };
  }

  const lines = block.split('\n');
  const updatedLines = lines.map((line) => {
    const match = line.match(/^(#{1,3})\s+(.*)$/);
    if (level) {
      const targetPrefix = `${'#'.repeat(level)} `;
      if (match && match[1].length === level) {
        return match[2];
      }
      const content = match ? match[2] : line.replace(/^#+\s*/, '');
      return `${targetPrefix}${content}`;
    }

    if (!match) {
      return `# ${line}`;
    }
    const currentLevel = match[1].length;
    if (currentLevel < 3) {
      return `${'#'.repeat(currentLevel + 1)} ${match[2]}`;
    }
    return match[2];
  });

  const updatedBlock = updatedLines.join('\n');
  const before = value.substring(0, lineStart);
  const after = value.substring(lineEnd);

  return {
    value: `${before}${updatedBlock}${after}`,
    selectionStart: lineStart,
    selectionEnd: lineStart + updatedBlock.length
  };
}

/**
 * Formats a Markdown link around the selection.
 * If the selection looks like a URL, uses it as the link target.
 */
export function wrapLink(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  defaultText = 'link text',
  defaultUrl = 'https://'
): TextEditResult {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));
  const selected = value.substring(start, end);

  if (/^https?:\/\/\S+$/i.test(selected)) {
    const before = value.substring(0, start);
    const after = value.substring(end);
    const replacement = `[${defaultText}](${selected})`;
    return {
      value: `${before}${replacement}${after}`,
      selectionStart: start + 1,
      selectionEnd: start + 1 + defaultText.length
    };
  }

  return wrapSelection(value, start, end, '[', `](${defaultUrl})`, defaultText, false);
}

/**
 * Formats inline code (`code`) or a fenced code block (```) when selection is multiline.
 */
export function wrapCode(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  defaultText = 'code'
): TextEditResult {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));
  const selected = value.substring(start, end);

  if (selected.includes('\n')) {
    return wrapSelection(value, start, end, '```\n', '\n```', defaultText, true);
  }
  return wrapSelection(value, start, end, '`', '`', defaultText, true);
}

/**
 * Indents or outdents selected lines by `indent` spaces (default: 2 spaces).
 */
export function indentLines(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  outdent = false,
  indent = '  '
): TextEditResult {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));

  // Single-cursor Tab (no selection) inserts spaces directly at cursor
  if (!outdent && start === end) {
    const before = value.substring(0, start);
    const after = value.substring(end);
    return {
      value: `${before}${indent}${after}`,
      selectionStart: start + indent.length,
      selectionEnd: start + indent.length
    };
  }

  const { lineStart, lineEnd } = getSelectedLineRange(value, start, end);
  const block = value.substring(lineStart, lineEnd);
  const lines = block.split('\n');

  let firstLineDelta = 0;
  let totalDelta = 0;

  const updatedLines = lines.map((line, index) => {
    if (outdent) {
      let removed = 0;
      if (line.startsWith(indent)) {
        removed = indent.length;
      } else if (line.startsWith('\t')) {
        removed = 1;
      } else {
        const leadingSpaces = line.match(/^ +/);
        if (leadingSpaces) {
          removed = Math.min(leadingSpaces[0].length, indent.length);
        }
      }
      if (index === 0) firstLineDelta = -removed;
      totalDelta -= removed;
      return line.slice(removed);
    }

    if (index === 0) firstLineDelta = indent.length;
    totalDelta += indent.length;
    return `${indent}${line}`;
  });

  const updatedBlock = updatedLines.join('\n');
  const before = value.substring(0, lineStart);
  const after = value.substring(lineEnd);

  const newStart = Math.max(lineStart, start + firstLineDelta);
  const newEnd = Math.max(newStart, end + totalDelta);

  return {
    value: `${before}${updatedBlock}${after}`,
    selectionStart: newStart,
    selectionEnd: newEnd
  };
}
