# Choerodon UI 升级破坏性变更清单（react-19-feature 分支 vs master）

> 供接入项目升级参考。对比基准：master（`370f10cf6d`）→ `react-19-feature` 当前工作树（基于 `6326d6565`）。下文依赖版本以清单声明为准，不代表锁文件解析出的版本。
>
> **升级前置条件（最重要）**：应用需满足 `react` 和 `react-dom` `^19.3.1`、`mobx` `^6.16.1`、`mobx-react` `^9.2.2` 的 peer 依赖范围。
>
> 详细迁移指南见仓库内：`BREAKING-CHANGES-SUMMARY.md`（mobx-react 9 迁移示例）、`components-pro/rich-text/index.zh-CN.md`（Quill 2 迁移）、`CHANGELOG-TEMP.zh-CN.md`（完整变更日志）。

---

## 一、Peer Dependencies 破坏（必须处理）

| 依赖 | master | 本分支 | 影响 |
| --- | --- | --- | --- |
| `react` | `>=16.8.6` | `^19.3.1` | **不再支持 React 16/17/18**；应用需使用 19.3.1 或更高的 React 19 版本 |
| `react-dom` | `>=16.8.6` | `^19.3.1` | 使用与 `react` 相同的版本 |
| `mobx` | `>4.5.0 <4.8.0 >=4.15.7` | `^6.16.1` | **不再支持 MobX 4.x/5.x**；应用需使用满足该范围的 MobX 6 |
| `mobx-react` | `>=5.1.0 <6.2.0` | `^9.2.2` | 应用需使用 9.2.2 或更高的 9.x 版本 |
| `@babel/runtime` | `^7.17.2` | `^7.29.10` | 提高版本下限；锁定旧版本的应用需同步升级 |

**应用侧必做的配套升级**：

1. React 16 → 19：`ReactDOM.render` 改为 `createRoot`/`hydrateRoot`（React 19 移除了旧挂载 API）；字符串 ref、`findDOMNode`、函数组件 `defaultProps`、旧 Context 等已被 React 19 移除的特性需同步排查。
2. MobX 4/5 → 6：装饰器初始化方式变更（`makeObservable`/`makeAutoObservable`），`observable.map` 等行为对齐。
3. **mobx-react 9 行为破坏（BC-001，影响面最广）**：不再将 `observer` 类组件的 `props`/`state`/`context` 转为 observable。若应用在 `observer` 类组件中，把 `this.props`/`this.state` 的**回调**传给其他组件（在下游 MobX derivation 中执行），开发环境会报错：`[mobx-react] Cannot read "Component.props" in a reactive context`。典型场景：`Select.optionsFilter`、`Dropdown.overlay` 传工厂函数。迁移方法见 `BREAKING-CHANGES-SUMMARY.md` 的示例 A（渲染时取值显式传参）与示例 B（在自身渲染中构造节点）。

---

## 二、直接依赖变更（含包替换及受影响组件）

| 依赖 | master | 本分支 | 受影响组件 / 说明 |
| --- | --- | --- | --- |
| `react-beautiful-dnd` → `@hello-pangea/dnd` | 13.0.0 | 18.0.1 | **拖拽底层库整包替换**（原包停止维护、不兼容 React 19）。受影响：Pro Table、PerformanceTable、Board、Attachment、Upload、Tabs 的拖拽。对外入口统一为从 `choerodon-ui` 导入 `DragDropContext`（本次新增导出），保留 `customDragDropContenxt` 与回调签名。应用若直接依赖 react-beautiful-dnd 并与表格拖拽联动，需同步替换 |
| `react-quill` → `react-quill-new` + `quill` 2 | ^1.3.5（Quill 1） | `react-quill-new@^3.8.3` + `quill@~2.0.3` + `quill-delta@^5.1.0` | **RichText（富文本）Quill 1 → 2 行为破坏**，详见 3.3 |
| `react-image-lightbox` → `yet-another-react-lightbox` | ^4.6.0 | ^3.33.1 | RichText 图片预览灯箱替换，无新增业务属性 |
| `react-lazy-load` | ^3.0.13 | **移除** | Transfer 懒加载改为内部实现（基于 `react-intersection-observer`），`lazy` 属性契约（`offset`/`threshold` 等）不变 |
| `react-intersection-observer` | ^8.31.1 | ^11.0.1 | Picture、Transfer；改用具名 `InView` 导入 |
| `react-is` | ^16.12.0 | ^19.3.1 | 与 React 19 对齐 |
| `qrcode.react` | ^1.0.1 | ^4.2.0 | **QRCode 组件**（见 3.2）：类型有调整，未指定的 logo 尺寸仍按二维码尺寸的 10% 推断 |
| `react-codemirror2` | 5.1.0 | 9.0.1 | **CodeArea**：类型 `IInstance` → codemirror 的 `Editor`，显式引用旧类型需改 |
| `react-slick` | ~0.25.2 | ~0.31.0 | Carousel，修复断点/onSwipe/onLazyLoad 行为 |
| `react-virtualized` | ~9.18.5 | ~9.22.6 | Board 列（改 `elementRef`，不再用 findDOMNode） |
| `mini-store` | ^2.0.0 | ^3.0.6 | Menu 改 forwardRef，**`getWrappedInstance()` 不再需要/可能失效** |
| `rc-motion` → `@rc-component/motion` | ^2.4.1 | `@rc-component/motion@1.4.0` | Tree 动画依赖迁移，组件公开属性不变 |
| `rc-virtual-list` → `@rc-component/virtual-list` | ^3.2.6 | `@rc-component/virtual-list@1.2.0` | Tree/Menu 虚拟列表依赖迁移，组件公开属性不变 |
| `axios`（peer） | ^0.32.0 | ^0.32.0 | 不变 |

**其他新增的直接依赖**：`mobx-react-lite@4.1.1`、`hoist-non-react-statics@^3.3.2`、`prop-types@^15.8.1`、`xss@^1.0.15`（RichText 内容过滤）。

**从 `devDependencies` 移至 `dependencies` 的类型包**：`@types/codemirror`（`0.0.72` → `5.60.15`）、`@types/lodash`（`4.14.182` → `4.17.28`）、`@types/prettier`（仍为 `1.16.1`），供应用侧检查发布包的类型声明。

**移除**：`react-redux@7.2.0`（源码中本就无引用，清理项，无影响）。

---

## 三、组件 / API 级破坏与行为变更

### 3.1 全库通用行为变化

| # | 变更 | 影响与排查建议 |
| --- | --- | --- |
| 1 | **mobx-react 9 响应式限制（BC-001）** | 见第一节说明。所有 `observer` 类组件跨组件回调读取 `props`/`state`/`context` 的写法需按迁移指南调整 |
| 2 | **移除 `findDOMNode` 依赖** | React 19 已删除 `findDOMNode`。ResizeObserver 共享逻辑、PerformanceTable 列宽拖柄、Board 列、iframe 上传、Calendar/Dropdown/Cascader/TimePicker/Rate/Steps 等均改为真实 DOM ref。**应用代码若对库内组件用 `ReactDOM.findDOMNode` 获取节点，需改为 ref** |
| 3 | **ref 语义微调** | RC Trigger/Popup/Align/Animate/表格行、Typography、AutoComplete、Pro 字段、Menu 的 ref 处理重构：保留原有实例 ref 和聚焦能力，但回调 ref 支持 React 19 清理函数、对象 ref 在替换/卸载时置空。若有代码假设 ref 永不置空需注意 |
| 4 | **Modal/弹层关闭时序重构** | Pro Modal 容器 `render` → `createRoot`；基础 `Modal.confirm` 每个弹窗独立 React root；打开后立即 `destroy()` 不再触发取消回调；退出动画结束才卸载（`data-dialog-leaving`/`data-mask-leaving`）。依赖旧关闭时序或对关闭时机做断言的代码需回归 |
| 5 | **JSX 产物切换** | ES 与 CommonJS 产物均使用 `react/jsx-runtime`（React 19 自动 JSX 转换），发布包不内置第二份 React。应用无需改动，但 Webpack 4 老工程需确认能解析 `react/jsx-runtime` |
| 6 | **公开类型收紧（TS 5.9）** | 自定义 Select 重写 `renderInputPrompt` 需返回 React 节点或 `null`；`List.Item.renderCheckBox.element` 需返回 React 节点而非原生 DOM；基础 List 不再引用 React 19 已移除的 `ReactText` 类型 |

#### LocaleProvider 升级影响

| 变更 | 影响与迁移建议 |
| --- | --- |
| **LocaleProvider 的语言切换改为提交后生效** | `locale` 不再在 `componentWillMount` / `componentWillReceiveProps` 阶段更新，而是在挂载完成或 props 更新完成后注册。应用不应依赖渲染生命周期中的旧 Moment 语言切换时机；需要在 Provider 外部读取日期语言时，应在提交后的渲染流程中读取。 |
| **LocaleReceiver 增加 React 19 外部 store 订阅** | `LocaleReceiver` 使用 `useSyncExternalStore` 订阅运行时语言变化。通过 `changeRuntimeLocale()` 修改语言时，已挂载的组件会重新渲染；应用如果在回调中缓存 locale 文案，需改为在渲染时读取。 |
| **`changeRuntimeLocale()` 的合并和重置语义调整** | 传入 locale 时仍会合并语言包，但切换到不同 `locale` 时会从默认语言重新合并，避免把上一种语言的组件文案带入下一种语言；不传参数会恢复默认语言。依赖旧的“跨语言保留未覆盖字段”行为的代码需要补齐目标语言包。 |
| **多个 LocaleProvider 的全局回退规则变化** | Provider 语言不再直接覆盖其他 React 树的上下文；Provider 会在提交后注册，Provider 卸载时移除。没有显式上下文的组件和命令式入口（如 `Modal.confirm`）使用当前运行时/最后注册的 Provider 语言。应用不应依赖多个 Provider 之间的隐式覆盖顺序，建议为每棵 React 树显式提供完整 locale。 |
| **locale 类型增加 `PerformanceTable` 组件语言包入口** | 这是新增类型和语言包入口，不影响已有字段。使用自定义 `Locale` 类型或自行实现语言包类型的项目，需要允许 `PerformanceTable` 字段。 |
| **语言包完整性要求提高** | `zh_CN`、`en_GB`、`ja_JP` 需要提供与默认语言结构对应的组件字段；缺少字段可能导致组件回退到默认文案。升级时应按简中语言包补齐自定义语言包，尤其是 `Select`、`Upload`、`PerformanceTable`、`imageCrop` 等字段。 |

这些变化主要是 React 19 下避免在未提交生命周期中更新全局状态，并让命令式语言切换能够通知已挂载的 `LocaleReceiver`。应用通常无需修改 JSX 用法，但应避免依赖旧的全局 Moment 状态、多个 Provider 的隐式覆盖顺序，以及不完整语言包的旧回退行为。

### 3.3 具体组件变更

| 组件 | 变更 | 类型 |
| --- | --- | --- |
| **RichText（pro）** | Quill 1 → 2（详见 3.3） | **破坏** |
| **QRCode** | `qrcode.react` 1 → 4：重写 `QRBarCodeProps`（不再继承 `BaseQRCodeProps`）；**logo 未显式给尺寸时按 QR size 的 10% 推断**（v1 同为 10% 已兼容）；开启 `exactOptionalPropertyTypes` 的项目显式传 `size={undefined}` 不再过类型检查 | 类型/行为 |
| **CodeArea（pro）** | `editorDidMount(editor, value, cb)` 三参保留，但 `editor` 类型从 `IInstance` 改为 codemirror `Editor`；移除 `findDOMNode` 回退，卸载后延迟失焦不再触发 onChange | 类型 |
| **Pro Dropdown / DropdownButton** | `defaultProps` 静态赋值改为参数默认值（React 19 适配）。默认值核对：`placement` 仍为 `bottomLeft`（DropdownButton 为 `bottomRight`）、`trigger` 仍为 `[hover, focus]`、`suffixCls`/`defaultHidden` 保留——**默认值无实际变化**，仅实现方式变更 | 无破坏 |
| **Transfer** | 移除 `react-lazy-load` 改内部懒加载：默认仍提前 500px 预载、保留滚动后勾选状态；自定义防抖不再延迟首屏 | 行为微调 |
| **Tree** | 节点动画改用 `@rc-component/motion`，虚拟列表改用 `@rc-component/virtual-list`；公开属性不因包替换而改变 | 底层依赖迁移 |
| **Menu** | `mini-store` 3 + forwardRef：不再有 `getWrappedInstance()` 包裹层；虚拟列表改用 `@rc-component/virtual-list` | 行为 / 底层依赖迁移 |
| **Carousel** | react-slick 0.31：修复窄屏首次挂载断点、嵌套轮播悬停切页、`asNavFor` 目标 `unslick` 后恢复；`onSwipe`/`onLazyLoad` 回调保留 | 修复 |
| **Board（pro）** | react-virtualized 9.22：`Column`/`KanbanColumn` 用 `elementRef` 传递滚动节点；修复拖拽回调旧数据、卡片测高未转发 `cardProps.onHeightChange` | 行为 |
| **Modal（pro，新增能力）** | ModalProvider 新增 `location` 属性（配合 React Router 6 `useLocation()`）；Modal 新增 `closeOnLocationChange`（默认 `true`）——**一旦传入 `location`，pathname 变化将自动关闭默认配置的弹窗**。不传 `location` 行为与旧版一致 | 新增（注意默认行为） |
| **components/index 导出** | 新增 `export { DragDropContext } from './drag-drop-context'`；其余导出无删除/改名（components-pro 入口无变化） | 新增 |
| **删除的文件** | 仅 `components-pro/rich-text/quill.d.ts`（内部类型文件，由 `quill.ts` 替代），不影响公开 API | 无破坏 |

### 3.3 RichText（Quill 1 → Quill 2）专项

引用：`components-pro/rich-text/index.zh-CN.md`「从 Quill 1 迁移」。

1. **`options.onChange` 签名变更**：旧版实际只接收全文 `ops[]`；现在接收 `(html, delta, source, editor)`，第二参 `delta` 仅为本次增量。保存字段请用顶层 `RichText.onChange` 的第一参（全文 `ops[]`，清空为 `null`）；在编辑器回调里读全文请用 `editor.getContents().ops`，**不要保存增量 delta**。
2. **移除的 options**：`scrollingContainer`（Quill 2 自动识别滚动祖先，改在容器上设 CSS `overflow`）、`strict`、`modules.clipboard.matchVisual`（粘贴按语义解析空白，不再补视觉空行）。
3. **剪贴板 API 改名**：`clipboard.convert(html)` → `clipboard.convert({ html })`；`pasteHTML` → `clipboard.dangerouslyPasteHTML`。
4. **图片粘贴/拖放**：一次操作只插入第一张支持的图片；可用 `options.modules.imageDropAndPaste: false` 禁用。
5. **数据兼容**：DataSet 仍保存全文 `ops[]`，清空保存 `null`，历史图文无需迁移。
6. **Webpack 4 项目的构建要求**：
   - `react-quill-new`、`quill`、`parchment` 必须纳入 Babel 转译（含类字段、可选链语法）；
   - 为 `yet-another-react-lightbox` 三个入口（主入口、`/plugins/zoom`、`/styles.css`）分别设置精确 `resolve.alias`（Webpack 4 不支持 `exports` 映射），完整示例见 `site/bisheng.config.js`。

### 3.4 主题与样式

- **主题变量零变更**：`components/style/themes`、`components-pro/style/themes` 全部主题 less 变量无删除/改名，覆盖 `@xxx` 变量的定制方式不受影响。
- dist 产物仍包含 `choerodon-ui(.min)?.css`、`choerodon-ui-pro(.min)?.css`、`choerodon-ui(.pro)?.variables(.min)?.css`，主题只有 CSS 无 JS（`.variables*.js` 已移除，原 `remove-files-webpack-plugin` 方式改为 webpack 插件）。
- **sideEffects 声明扩充**：新增 `configure` 模块、`components/**/style/*`、`**/*.css` 等——防止打包器 tree-shake 误删全局配置与样式。使用方无需改动，但意味着**按需引入时 Configure 全局配置不会被摇树删除**。

---

## 四、构建 / 工程环境变更

| 项 | master | 本分支 | 对项目方影响 |
| --- | --- | --- | --- |
| **浏览器支持** | `ie >= 9` 等 | `> 0.5% / last 2 versions / Firefox ESR / not dead` | **正式放弃 IE**。仍需支持 IE 的项目无法使用本版本 |
| Webpack / Gulp（组件库构建） | `^4.39.3` / `^4.0.2` | `^5.94.0` / `^5.0.1` | 应用无需同步升级构建工具；使用 Webpack 4 的 RichText 项目仍需按 3.3 配置转译与 alias |
| Node / OpenSSL | Node 17+ 构建依赖 legacy provider 包装 | 已移除该包装；根清单未声明 `engines.node` | 不再通过脚本开启 OpenSSL legacy provider；Node 版本需满足构建依赖各自的要求 |
| 入口字段 | `main/module/main-pro/module-pro/typings/files` | **完全一致** | 包目录结构对使用方透明，升级无需改 import 路径 |
| `@babel/core` / TypeScript / ESLint | `^7.17.5` / `^4.9.5` / `^7.32.0` | `^7.29.7` / `^5.9.3` / `^8.57.1` | 库开发工具升级，不要求应用使用相同版本 |
| React 类型包 | `@types/react@^16.14.25` / `@types/react-dom@^16.9.15` / `@types/react-is@^16.7.1` | 三者均为 `^19.3.0` | TypeScript 应用应将 React/ReactDOM 类型包同步升级到 19.x |
| 测试工具 | Enzyme + React 16 adapter | 移除 Enzyme；新增 `@testing-library/react@16.3.3` 和 `@testing-library/dom@10.4.2`，Jest 声明不变 | 仅影响库内测试 |
| 文档站 | bisheng（`site/`） | dumi `^2.4.57`（`site-new/`） | `npm start` 和 `npm run site` 仍可用，首次需运行 `npm run install:site-new` |

---

## 五、其他依赖升级与迁移速查

| 依赖 | master | 本分支 | 说明 |
| --- | --- | --- | --- |
| `@babel/runtime`（peer + 直接依赖） | ^7.17.2 | ^7.29.10 | 提高 peer 下限，见第一节 |
| `rc-motion` → `@rc-component/motion` | ^2.4.1 | `1.4.0` | 旧包不再是直接依赖；Tree 动画的组件属性不变 |
| `rc-virtual-list` → `@rc-component/virtual-list` | ^3.2.6 | `1.2.0` | 旧包不再是直接依赖；Tree/Menu 虚拟列表的组件属性不变 |
| `mini-store` | ^2.0.0 | ^3.0.6 | 如依赖 Menu 的 `getWrappedInstance()`，见 3.2 |
| `react-slick` | ~0.25.2 | ~0.31.0 | Carousel 修复，API 不变 |
| `react-virtualized` | ~9.18.5 | ~9.22.6 | Board 内部适配，API 不变 |
| `@better-scroll/core`、`@ctrl/tinycolor`、`async-validator`、`bignumber.js`、`classnames`、`jsbarcode`、`moment`、`prettier(~1.18)` 等 | — | 基本不变或仅 patch | 无感知 |

（完整依赖声明差异可用 `git diff 370f10cf6d -- package.json` 查看，该命令包含工作树中尚未提交的修改。）

---

## 六、项目升级 checklist（按优先级）

1. **升级应用运行时**：按第一节的 peer 依赖范围升级 React、ReactDOM、MobX 和 mobx-react；将 `ReactDOM.render` 替换为 `createRoot`，服务端渲染场景改用 `hydrateRoot`。
2. **排查 BC-001**：全库搜索 `observer` 类组件中传给其他组件的回调（`optionsFilter`、`overlay`、工厂函数类 props），按 `BREAKING-CHANGES-SUMMARY.md` 示例 A/B 改造。
3. **排查 `findDOMNode`**：应用代码中对组件库组件使用 `ReactDOM.findDOMNode` 的地方改为 ref。
4. **RichText 项目**：按 3.3 逐条迁移（`options.onChange`、移除的 options、clipboard API）；Webpack 4 工程补转译与 alias。
5. **直接依赖 react-beautiful-dnd 的项目**：与 `DragDropContext` 联动的地方同步替换为 `@hello-pangea/dnd`（回调签名不变）。
6. **IE 依赖项目**：本版本不支持 IE，需评估。
7. **回归重点场景**：Modal/弹窗关闭时序与动画、Tree 展开/收起动画及虚拟滚动、Menu 嵌套/虚拟滚动/键盘导航、Carousel 断点、Transfer 懒加载勾选、Board 拖拽、QRCode logo 尺寸、CodeArea 失焦行为、Table 拖拽列/行。
8. **类型检查**：TS 5.9 下跑一次 `tsc`，重点看 3.1#6 的类型收紧项与 `exactOptionalPropertyTypes` 项目的可选属性传 `undefined`。

---

*文档基于源码 diff（基点 `370f10cf6d3c`）与仓库内 `BREAKING-CHANGES-SUMMARY.md`、`CHANGELOG-TEMP.zh-CN.md` 交叉验证生成。*
