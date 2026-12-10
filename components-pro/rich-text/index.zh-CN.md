---
category: Pro Components
subtitle: 富文本编辑器
type: Data Display
title: RichText
cols: 1
---

富文本编辑器。

## 何时使用

富文本编辑器，编辑器主题默认 snow，如需切换主题，自行引入样式。

## API

### RichText

| 属性  | 说明     | 类型     | 默认值             |
| ----- | -------- | -------- | ------------------ |
| options | 编辑器配置，详见[Quill 2 配置](https://quilljs.com/docs/configuration/)| object |  |
| mode | 编辑器模式，可选值 editor preview | string | `editor` |
| toolbar | 工具栏，可使用内置工具栏 `normal`、设为 `none` 隐藏，或提供自定义渲染函数 | `'normal' \| 'none' \| ((props: { dataSet?: DataSet; id?: string }) => ReactNode)` | `normal` |

更多属性请参考 [FormField](/components-pro/field/#FormField)。

### RichText.RichTextViewer

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| deltaOps | 编辑器渲染值 | Delta.ops | 无 |

### toolbar

- 自定义工具栏文档：[Quill Toolbar](https://quilljs.com/docs/modules/toolbar/)。

### 从 Quill 1 迁移

- 旧版 `options.onChange` 实际只接收全文 `ops[]`。升级后它接收 `(html, delta, source, editor)`：第一参是 HTML，第二参只是本次修改。若要保存字段，请用顶层 `RichText.onChange` 的第一参（全文 `ops[]`，清空为 `null`）；若需要在编辑器回调里读取全文，请取 `editor.getContents().ops`，不要保存增量 `delta`。

- 粘贴或拖入多个图片文件时，每次操作只插入第一张支持的图片。粘贴替换当前选区；拖放使用落点。`options.modules.imageDropAndPaste: false` 禁用图片文件粘贴和拖放，不影响普通文本、HTML 粘贴或工具栏插图。
- 移除 `options.scrollingContainer`：Quill 2 自动识别滚动祖先，请在容器上设置 CSS `overflow`。`options.strict` 也已移除，不再提供旧行为兼容开关。
- 移除 `options.modules.clipboard.matchVisual`：粘贴 HTML 时按语义解析空白，不再按视觉间距补空行；依赖旧排版的内容需检查粘贴结果。
- 自定义剪贴板代码请将 `clipboard.convert(html)` 改为 `clipboard.convert({ html })`；旧 `pasteHTML` 别名改用 `clipboard.dangerouslyPasteHTML`，只传入可信或已净化的 HTML。

### 旧项目的构建要求

- Choerodon UI 整库要求 `react` 和 `react-dom` 均满足 `>=16.14.0 <17.0.0`。富文本编辑器依赖 `react-quill-new` 使用 `react/jsx-runtime`，该入口从 React 16.14.0 起在 React 16 系列中提供。
- Webpack 4 不能直接解析 Quill 2 依赖中的类字段和可选链。将 `react-quill-new`、`quill`、`parchment` 的 `.js` / `.mjs` 纳入 Babel 转译，不要对这些包使用通用的 `node_modules` 排除规则。
- Webpack 4 不支持 `package.json` 的 `exports` 映射。为 `yet-another-react-lightbox`、`yet-another-react-lightbox/plugins/zoom` 和 `yet-another-react-lightbox/styles.css` 分别设置精确的 `resolve.alias`（键以 `$` 结尾，值为该入口的 `require.resolve(...)` 结果）；完整示例见仓库的 `site/bisheng.config.js`。

<style>
.code-box .c7n-row {
  margin-bottom: .24rem;
}
</style>
