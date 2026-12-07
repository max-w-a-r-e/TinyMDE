# TinyMDE 📝

A lightweight, zero-dependency, framework-agnostic drop-in Markdown editor written in TypeScript. Inspired by the ease of TinyMCE, TinyMDE provides live split-screen preview, an integrated toolbar, and instant synchronization with original HTML `<textarea>` elements.

[![CI](https://github.com/max-w-a-r-e/TinyMDE/actions/workflows/ci.yml/badge.svg)](https://github.com/max-w-a-r-e/TinyMDE/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Highlights

- **Zero Runtime Dependencies**: Pure TypeScript and CSS, no bulky third-party parsing or UI packages.
- **Framework Agnostic**: Works with vanilla JavaScript, React, Vue, Svelte, or server-rendered HTML.
- **Drop-in Replacement**: Initializes with one function call (`TinyMDE.init()`), keeping your existing form submission workflow intact.
- **Auto-Sync**: Automatically updates the underlying `<textarea>` on every edit, emitting standard `input` and `change` events.
- **Live Split-Screen Preview**: Real-time rendering alongside the editing pane.
- **Custom Fast Parser**: Hand-crafted line/regex parser supporting headings (# to ###), bold, italic, inline code, fenced code blocks, links, and lists with built-in HTML escaping.

---

## Quick Start

### Option A: Install via npm

```bash
npm install @max-ware/tinymde
```

```html
<link rel="stylesheet" href="@max-ware/tinymde/styles.css" />
<script type="module">
  import { TinyMDE } from '@max-ware/tinymde';

  TinyMDE.init({
    selector: '#my-markdown-editor',
    preview: true
  });
</script>
```

### Option B: CDN (No Build Step)

Because TinyMDE has zero runtime dependencies, you can load the ES module directly in modern browsers via [unpkg](https://unpkg.com/) or [jsDelivr](https://www.jsdelivr.com/):

```html
<link rel="stylesheet" href="https://unpkg.com/@max-ware/tinymde/dist/styles.css" />
<script type="module">
  import { TinyMDE } from 'https://unpkg.com/@max-ware/tinymde/dist/tinymde.js';

  TinyMDE.init({
    selector: '#my-markdown-editor',
    preview: true
  });
</script>
```

Or use the UMD bundle with a classic `<script>` tag:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@max-ware/tinymde/dist/styles.css" />
<script src="https://cdn.jsdelivr.net/npm/@max-ware/tinymde/dist/tinymde.umd.js"></script>
<script>
  window.TinyMDE.TinyMDE.init({
    selector: '#my-markdown-editor',
    preview: true
  });
</script>
```

### Markup

```html
<form action="/submit" method="POST">
  <textarea id="my-markdown-editor" name="content">
# Welcome to TinyMDE

Start typing your **markdown** content here!
  </textarea>
  <button type="submit">Save</button>
</form>
```

---

## API Reference

### `TinyMDE.init(options: TinyMDEOptions): TinyMDEEditor`

Initializes TinyMDE on the target element.

#### Options

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `selector` | `string \| HTMLTextAreaElement` | *Required* | CSS selector or DOM element reference for the source `<textarea>`. |
| `preview` | `boolean` | `true` | Whether to display the live split-screen preview pane. |
| `placeholder` | `string` | `""` | Placeholder text displayed when editor is empty. |
| `toolbar` | `boolean \| ToolbarItemInput[]` | `DEFAULT_TOOLBAR_ITEMS` | `false` to hide, or an array of built-in IDs (`bold`, `italic`, `heading`, `link`, `quote`, `code`, `ul`, `ol`, `undo`, `redo`, `preview`, `\|`) / custom items. |
| `historyLimit` | `number` | `100` | Maximum number of entries in the undo/redo history stack. |

#### Return Value: `TinyMDEEditor`

The returned instance provides programmatic control:

- `editor.getContent(): string`: Retrieves current markdown text.
- `editor.setContent(markdown: string): void`: Sets editor content and updates both preview and target `<textarea>`.
- `editor.togglePreview(visible?: boolean): void`: Toggles or sets preview visibility.
- `editor.applyFormat(id: BuiltinToolbarItemId): void`: Applies built-in Markdown formatting (`bold`, `italic`, `heading`, `link`, `quote`, `code`, etc.) to the current selection.
- `editor.insertMarkdown(prefix: string, suffix?: string, defaultText?: string): void`: Wraps current selection or inserts markdown syntax.
- `editor.undo(): boolean` / `editor.redo(): boolean`: Undoes or redoes changes using the built-in history stack (`canUndo()`, `canRedo()`).
- `editor.destroy(): void`: Restores original `<textarea>` and cleans up DOM event listeners.

#### Keyboard Shortcuts

- `Ctrl+B` / `Cmd+B`: Toggle bold (`**text**`)
- `Ctrl+I` / `Cmd+I`: Toggle italic (`*text*`)
- `Ctrl+K` / `Cmd+K`: Insert/wrap link (`[text](url)`)
- `Tab` / `Shift+Tab`: Indent / outdent lines (2 spaces)
- `Ctrl+Z` / `Cmd+Z`: Undo
- `Ctrl+Y` / `Ctrl+Shift+Z` / `Cmd+Shift+Z`: Redo

---

## Development & Testing

```bash
# Clone the repository
git clone https://github.com/max-w-a-r-e/TinyMDE.git
cd tinymde

# Install dev dependencies
npm install

# Run unit test suite
npm test

# Run build (produces ESM & UMD bundles in dist/)
npm run build
```

---

## License

MIT © 2026 TinyMDE Contributors. See [LICENSE](LICENSE) for details.
