---
category: Pro Components
subtitle: rich text editor
type: Data Display
title: RichText
cols: 1
---

Rich text editor.

## When to use

Rich text editor.

## API

### RichText

| Property | Description | Type | Default Value |
| ----- | -------- | -------- | ------------------ |
| options | Editor configuration, see [Quill 2 configuration](https://quilljs.com/docs/configuration/)| object | |
| mode | Editor mode, optional value editor preview | string | `editor` |
| toolbar | Use `normal` for the built-in toolbar, `none` to hide it, or a custom render function. | `'normal' \| 'none' \| ((props: { dataSet?: DataSet; id?: string }) => ReactNode)` | `normal` |

For more attributes, please refer to [FormField](/components-pro/field/#FormField).

### RichText.RichTextViewer

| Parameters | Description | Type | Default Value |
| --- | --- | --- | --- |
| deltaOps | Editor rendering value | Delta.ops | None |

### toolbar

- See the [Quill toolbar documentation](https://quilljs.com/docs/modules/toolbar/).

### Migrating from Quill 1

- Previously, `options.onChange` received only the full document's `ops[]`. It now receives `(html, delta, source, editor)`: the first argument is HTML and the second describes only the latest change. To save the field, use the first argument of the top-level `RichText.onChange` (full `ops[]`, or `null` when cleared). To read the full document inside the editor callback, use `editor.getContents().ops`; do not save the incremental `delta`.

- Pasting or dropping multiple image files inserts only the first supported image per action. Paste replaces the selection; drop inserts at the drop point. Set `options.modules.imageDropAndPaste` to `false` to disable image file paste and drop without disabling text or HTML paste or the toolbar image button.
- Remove `options.scrollingContainer`. Quill 2 detects the scrollable ancestor; set CSS `overflow` on the container instead. Remove `options.strict` as well: there is no longer a switch for legacy behavior.
- Remove `options.modules.clipboard.matchVisual`. HTML paste now interprets whitespace semantically rather than inserting blank lines based on visual spacing. Check pasted content that relied on the old layout.
- In custom clipboard code, replace `clipboard.convert(html)` with `clipboard.convert({ html })`. Replace the `pasteHTML` alias with `clipboard.dangerouslyPasteHTML` and pass only trusted or sanitized HTML.

### Build requirements for legacy projects

- Choerodon UI requires both `react` and `react-dom` to satisfy `>=16.14.0 <17.0.0`. The rich text editor dependency `react-quill-new` imports `react/jsx-runtime`, which is available in the React 16 series starting with 16.14.0.
- Webpack 4 cannot parse class fields and optional chaining in Quill 2 dependencies. Include `.js` and `.mjs` files from `react-quill-new`, `quill`, and `parchment` in Babel transpilation rather than excluding all of `node_modules`.
- Webpack 4 does not resolve `package.json` `exports` mappings. Add exact `resolve.alias` entries for `yet-another-react-lightbox`, `yet-another-react-lightbox/plugins/zoom`, and `yet-another-react-lightbox/styles.css`. Append `$` to each key and use `require.resolve(...)` on the corresponding entry as its value. See `site/bisheng.config.js` in the repository for a working configuration.

<style>
.code-box .c7n-row {
  margin-bottom: .24rem;
}
</style>
