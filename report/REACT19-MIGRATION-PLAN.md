# React 19 升级计划

**下一步：D1，干净环境整库回归。** 在 `react-19-feature` 分支执行；`master` 继续维护 React 16。本文的“切根”指把仓库根工程的 React 和 ReactDOM 一次性升级到 19，不发布 React 18 过渡版，也不新增长期双版本兼容层。

- 每次只领取一个编号。完成即将该项移入「已完成的工作」对应小节，保留计划描述、技术要求和完成条件，待办区不留副本。修改文件、实际命令、结果和未覆盖项只在交付回复中说明，计划不留执行过程。遇到阻塞，停在该项，不用跳过测试、模拟第三方包装器或放宽 peer 约束代替修复。
- 领取待办后先定位已有用例，按该项指定的 React 版本与入口单跑。已有断言满足完成条件就不改源码；缺断言先补测试，只有行为不符才修实现。交付时给出可复跑命令、实际执行的断言和未覆盖范围；零用例、只完成编译或只看到页面均不算通过。
- 除非另有说明，命令在仓库根执行。改正式组件请改原源码；React 19 定向测试放在 `tests-react19/cases/` 对应组件目录。单文件示例：`npm --prefix tests-react19 test -- --runTestsByPath cases/components/avatar/image.test.tsx`。
- jsdom 用于值、事件和 ref 断言；尺寸、滚动、指针拖拽、样式和浏览器接管须使用真实浏览器。源码预览入口：`npm --prefix tests-react19 run preview`，打开 <http://localhost:4191/>。预览不能替代发布物验收。

## 已完成的工作（保留，不重复执行）

A、B、P 小节的 **16 / 19** 分别指根 React 16.14.0 和独立 React 19.3.1。下列结果只覆盖注明的用例；根 19、发布物和消费者验收仍按后续编号执行。

### A｜已可复用的测试与预览入口

- **A2｜独立 Jest。** [配置](../tests-react19/jest.config.cjs) 固定 React/DOM 19.3.1、RTL 16.3.3、DOM Testing Library 10.4.2，不加载根 Enzyme setup。原基线为 [runtime](../tests-react19/cases/runtime/runtime.test.tsx) 与 [Avatar](../tests-react19/cases/components/avatar/image.test.tsx) 两个文件、3 条通过，不代表整库通过。
- [x] **A3｜让普通测试和 MobX 测试脱离 React 16 adapter。** 对应 [Record](../tests-react19/cases/components-dataset/record.test.tsx)、[observer](../tests-react19/cases/runtime/mobx-observer.test.tsx) 和[交互示例](../tests-react19/preview/components/record-observer/index.jsx)。从 `.jest.js`、`.jest.mobx.js`、`tests/setup.js`、`tests/mobxSetup.js` 找出 Enzyme adapter 和快照 serializer 的使用方。列出每组旧测试对应的 19 用例，或仅留在 `master` 的理由。先迁两条：（1）参照 `components-dataset/data-set/__tests__/Record.ReactNode.test.js`，通过真实 Record 写入元素和 Fragment，读取时应为同一引用且不被转为 observable，普通嵌套数据仍可观察；（2）挂载由 `mobx-react` 包装的 observer 组件，修改其读取的 observable，断言页面文字从旧值变为新值。若第一条被旧 `react-is` 阻塞，先用独立 19 工程解析目标 `react-is@19.3.1` 并核对实际路径；不提前升级根 16 的 `react-is`，C0c 移除该临时映射。**完成条件：** 两条用例在独立 19 工程均可单跑，不加载 Enzyme setup。

**A3 旧测试去向（供 D1 按行为核对，不能用同名组件代替断言）：** 普通 `.jest.js` → `tests/setup.js`；`.jest.mobx.js` → `tests/mobxSetup.js`；两者均注册 `enzyme-to-json/serializer`。`.jest.components.js`、`.jest.mobx-source.js` 继承后者；`.jest.node.js` 另用普通 setup 和同一 serializer。切根前不拆根 16 的回归入口。

| 旧组 | 19 的对应入口 / 保留范围 |
|---|---|
| 基础 / Pro 的 Markdown demo（51 / 30 个 `demo.test.js`） | `tests/shared/demoTest.js` 的 Enzyme 渲染树快照仅作 `master` 的 16 基线；19 的预览验证交互，D2/D3 另验产物和站点 SSR，不以预览替代 SSR。 |
| 基础 / Pro 非 demo（76 / 98 个） | 仅依赖 wrapper 结构的断言留 `master`；焦点、弹层、选择、编辑、挂载和卸载等公共行为按 `tests-react19/cases/{components,components-pro}` 对照，未覆盖的旧行为保留至 D1 核对，不能批量删。共享 `mountTest`、`focusTest`、`triggerPopTest` 也计入，不只搜索直接导入。 |
| DataSet（22 个） | `Record.ReactNode` 的节点引用与嵌套观察性归 A3；其他纯逻辑、pristine/reset 等断言继续保留，不能因全局 setup 安装 adapter 就视为过时。 |
| MobX 窄入口和源码门禁（与上述组重叠） | A3 验真实 `mobx-react` observer 的 DOM 更新，不代替原 `mobx6-initialization` 或使用 `mobx-react-lite` 的 `use-computed`。按 `tests/mobx-source-manifest.json` 保留别名、冷启动和订阅生命周期断言。 |
| 导出与产物 / 工具 | `tests/index.test.js` 对导出键的数组快照不依赖 wrapper；保留导出契约，产物断言归 D2，`tools/tests` 仍走各自 Node 入口。 |

- [x] **A4｜分开安装根依赖和站点工具。** 修改根 `postinstall`、`site/legacy-build/install.js` 和 `tools/tests/install.test.js`。根安装不得隐式执行站点的 `ci --legacy-peer-deps`；为旧站点保留显式安装入口。逐项安排站点依赖：`react-copy-to-clipboard` 对应 Demo/IconSet，`react-infinite-scroller` 对应 List 的 `demo/infinite-load.md`，`react-intl` 对应 Layout，`react-document-title` 对应 Home/Content。**完成条件：** `node tools/tests/install.test.js` 通过；根和站点可分别安装；从实际站点构建入口能解析四个包，不依赖偶然提升到根的副本。
- **A5｜浏览器手测。** 根和子工程安装后运行 `npm --prefix tests-react19 run preview`，打开 <http://localhost:4191/>；改源码后等编译完成再刷新，只查编译用 `preview:build`。[Avatar 示例](../tests-react19/preview/main.tsx) 渲染真实 Avatar → Icon：点击切换圆形/方形，实测头像保持 64×64 px、圆角 50% → 2 px，人像字体仍显示。[预览配置](../tests-react19/preview.cjs) 先加载库默认配置，将基础、Pro、DataSet、Shared 指向源码，React/DOM 及子入口统一到独立实例并检查重复副本。新增示例直接挂载真实子类、样式及所需 Provider/DataSet/容器，用 focus/blur 等操作触发基类，不复制或 mock。C0c 再将 Jest 与预览一起切到根实例。

### B｜根 16 已交付的组件改动

**B1a｜移除源码对 `rc-util` 的直接导入。** Avatar.Group 复用仓内 `Children/toArray`；Typography 和 Base 共用 `useMergedRef`，保留 `setContentRef` 与内部测量 ref。不新增或升级 `rc-util`，也不要求传递依赖树为空。

- [x] **B1a｜补 Avatar.Group 与 Typography 的验收。** 给 Avatar.Group 新增一条共享用例：显式传入空项、含两个头像的 Fragment 和普通头像，设置折叠上限；空项占一个计数位置但不要求生成空 DOM，Fragment 作为一个分组项计数，断言可见头像及 `+N`。Typography 先单跑 `npm --prefix tests-react19 test -- --runTestsByPath cases/components/typography/refs.test.tsx`，复用已有断言，不重复编写；确认内容 ref 和内部测量 ref 都收到真实节点，替换或卸载时正确清理；在浏览器触发省略测量。**完成条件：** 16/19 均保留原语义，19 的 callback ref cleanup 被调用。不为通过测试重新引入 `rc-util`。
- [x] **B1b-1｜Form。** 为 `components/rc-components/form/utils.jsx` 使用的 `hoist-non-react-statics@3.3.2` 增加根运行时依赖并更新锁；用包装后的表单组件验证自定义静态属性仍可访问。
- [x] **B1b-2｜Calendar。** 为 `components/rc-components/calendar/YearCalendar.jsx` 显式声明 `prop-types@15.8.1` 并更新根锁；直接挂载导入该包的内部 `YearCalendar`，点击一个不同年份，断言 `onSelect` 被调用一次且首参的 `.year()` 等于所选年份。不要用公开 `<Calendar mode="year">` 的月份格测试代替。
- [x] **B1b-3｜PerformanceTable。** 检查 `components-pro/performance-table/SelectionCheckboxAll.tsx`。保留 `polyfill` 调用就声明 `react-lifecycles-compat@3.0.4` 并更新根锁；若移除调用，则不加依赖。两种做法都须验证全选、取消及外部选中状态变化。

根 16 与独立 19 均已验证：[Avatar.Group 共享用例](../tests-react19/cases/components/avatar/group.test.tsx) 覆盖 `maxCount=1` 和 `maxCount=2`；Typography 验证了[内容及测量 ref](../tests-react19/cases/components/typography/refs.test.tsx)，并在[浏览器用例](../tests-react19/preview-b1a.cjs)中将宽度从 560 px 收至 160 px 再恢复至 560 px，确认省略随之生效并解除。[Form 静态属性](../tests-react19/cases/components/form/statics.test.jsx)、[YearCalendar 选年](../tests-react19/cases/components/calendar/year.test.jsx)及 [PerformanceTable 选择状态](../tests-react19/cases/components-pro/performance-table/selection.test.jsx)均在两个版本通过；`SelectionCheckboxAll` 已移除 `polyfill` 调用，未新增该依赖。

**B2｜宿主 DOM。** [基础 Trigger](../tests-react19/cases/components/trigger/host.test.tsx)、[Pro TriggerField/ViewComponent](../tests-react19/cases/components/trigger-field/group.test.tsx)、[vendored MenuItem/DOMWrap](../tests-react19/cases/components/menu/domRefs.test.tsx) 显式传递节点并组合原 ref，不加 wrapper。16 定向用例已通过；契约分别是首次挂载及外点、Lov/Select 聚焦、菜单滚入与容器测量。共享 [ResizeObserver](../components/_util/resizeObserver.tsx) 已改为监听显式 DOM；**根 19 验收见 C0d/e：** [首次测量、尺寸变化、禁用及卸载断开](../tests-react19/cases/components/resize-observer.test.jsx)，首次打开后内点不关、外点才关。宿主、公开实例 ref 与清理验过再移除 `LegacyHost` 和 16 回退。

**B3｜Menu store。** `mini-store` 2.0.0 → 3.0.6；仅 `SubPopupMenu.connect` 开启 `forwardRef`，根 Menu 直接委派原四个实例方法，不改公开属性。[共享交互用例](../tests-react19/cases/components/menu/connectedMenu.test.jsx) 在 16/19 验证嵌套选中、上下键、实例方法及滚动目标；[19 菜单预览](../tests-react19/preview/components/menu/index.tsx) 的 `scrollTop` 为 0 → 522 → 0 px，横向收窄显示“更多”，放宽恢复五项。

**B4｜Tree 动画。** `rc-motion` 2.4.1 → 2.9.5；NodeList 按当前方向与上次展开数据渲染动画行，沿用动画 `div` 的 ref，不改 Tree 属性。[16/19 事件用例](../tests-react19/cases/components/tree/motion.test.jsx) 覆盖正常展开及受控展开中反向收起：子节点冒泡不提前结束，容器 `transitionend` 只结算一次，最终节点正确。jsdom 不验视觉和布局。

**B5｜Tree / Menu 虚拟列表。** `rc-virtual-list` 3.2.6 → 3.19.2，传递的 `rc-resize-observer` 1.0.0 → 1.4.3，无 overrides。Tree 保留虚拟和非虚拟滚动接口；Menu 用稳定 key 和原 `li` 测量，不加包装、不改公开 ref。[16/19 浏览器用例](../tests-react19/preview-b5.cjs)：视口 120 → 240 px，Tree 挂载 6 → 10 行（子行高 28 px），Menu 5 → 8 行（行高 40 px）；两者第 200 项整行可见，返回首行 `scrollTop` 均为 0。禁用波纹均可选中菜单第 200 项，默认波纹见 B10。16 的字符串 `attribute.ref` 不能与测量回调合并；C0e 须分别验 `Menu.Item` ref 指向实例、虚拟行回调/对象 `attribute.ref` 与测量回调收到同一 `li`，再删字符串分支。

**B6｜Carousel。** `react-slick` 0.25.2 → 0.31.0；挂载时取最小匹配断点，避免最大断点查询重叠，沿用 Slick 渲染与实例方法。[16/19 Edge 用例](../tests-react19/preview-b6.cjs)：390 px 首帧 1 张 × 358 px，1280 px 为 2 张 × 304 px；从 767 或 769 px 进入 768 px 均为 1 张 × 608 px。箭头、圆点悬停和 `prev/next/goTo` 的回调顺序、最终索引一致。

**B7｜Board 测量。** `react-virtualized` 保留 `~`，锁 9.22.6。Column 和 KanbanColumn 均用 List 的 `elementRef` 向 DnD 提供真实滚动节点；前者固定尺寸，后者保留 AutoSizer 和行高刷新时机，不改公开属性。[根 16 Edge 用例](../tests-react19/preview-b7.cjs)：空列和 100 条记录的列均从 400×240 缩至 320×240 px；非空列滚动 0 → 7596 → 0 px，首尾卡片正确；键盘投放回调指向固定 332×500 px 的 Column 空列。根 19 完整键盘与指针跨列拖拽留 C7c。

**B8｜二维码。** `qrcode.react` 保留 `^`，锁 4.2.0，移除 `@types/qrcode.react`；改具名 Canvas/SVG 导出，保留 `renderAs`、原纠错级别和嵌图可选尺寸。[共享用例](../tests-react19/cases/components/bar-code/qr.test.tsx) 在 16/19 各通过 4/4：默认 canvas 绘制、显式 SVG 属性与边距、只传 `src` 的嵌图、BAR 分流。根类型检查、旧属性 TS 样例及变更文件 ESLint 已过；jsdom 不验真实扫码，消费者声明留 C6。

**B9｜CodeArea。** `react-codemirror2` 5.1.0 → 9.0.1，保留 `codemirror@5.58.2`；`@types/codemirror` 0.0.72 → 5.60.15，随公开 `Editor` 类型发布。保留 `editorDidMount(editor, value, cb)`；失焦只认当前实例及已有 wrapper，不用 `findDOMNode`，卸载后的延迟事件不提交。[真实编辑器用例](../tests-react19/cases/components-pro/code-area/editor.test.jsx) 在 16/19 各通过 5 项：挂载回调、受控输入、失焦提交、快捷键、卸载；[公开属性类型样例](../tests-react19/cases/components-pro/code-area/public-props.types.ts) 通过，16 下新旧包装器渲染一致。不含布局、滚动及 IME；根 19 与 Pro Tooltip 的组合留 C3b。

**B10｜本地旧写法。** 已处理 [TimePicker 字符串 ref 与 focus](../tests-react19/cases/components/time-picker/focus.test.jsx)、[Result 默认值](../tests-react19/cases/components/result/status.test.jsx)、[RC Trigger、Align/Animate 弹层与动画结束](../tests-react19/cases/components/trigger/rc-popup.test.jsx)、[TableRow 行节点与 Form 滚到错误项](../tests-react19/cases/components/table-form/b10.test.jsx)、[iframe 上传](../tests-react19/cases/components/upload/iframe.test.jsx) 和[独立列宽拖柄](../tests-react19/cases/components-pro/performance-table/resize.test.jsx)。19 专项 22/22，根类型检查与变更文件 ESLint 通过；16/19 默认菜单波纹及选中均已验证。不机械改类组件 `defaultProps` 或 `declare context`。19 不能从实例反查 DOM：自定义触发器、行、需滚动定位的字段要暴露宿主；iframe 标签不转发外层 DOM ref 时按 CSS 定位包含块布局。公开实例 ref、回调清理语义不变；C0d/e 验根 19 首次弹层和 ref 清理后再删旧读取方式，独立拖柄不代替 C7b 整表拖宽。

### P｜切根前已接入的替代包

**P1｜可见性。** 根 16 保留 `react-intersection-observer@^8.31.1`（锁 8.34.0），独立 19 锁 11.0.1。[Picture](../tests-react19/cases/components-pro/picture/intersection.test.jsx) 和站点 Demo 用具名 `InView`；[Pro Table 虚拟行、单元格、表头](../tests-react19/cases/components-pro/table/intersection.test.jsx) 用 `observe` 保留首次不可见通知；[Transfer](../tests-react19/cases/components/transfer/lazy.test.jsx) 已移除 `react-lazy-load` 及本地声明。P1 的可见性适配诊断已关闭，剩余全库类型诊断归入 C6；C0b 才换根依赖，C0c 删 Jest、预览与 TS 候选映射。C7d 验搜索清空、移回左栏、滚出再滚回保留选中及 501 px 占位 / 500 px 挂载；C7a 验整表滚动时两个 ref 指向同一实际单元格。

**P2｜拖拽。** 独立 19 用 `@hello-pangea/dnd@18.0.1`，根 16 仍用 `react-beautiful-dnd@13.0.0`。[模块解析用例](../tests-react19/cases/runtime/dnd-resolution.test.ts) 对应公开 Context 与内部拖拽组件共用一个模块的契约。默认单表用法不变；跨表从 `choerodon-ui` 导入 `DragDropContext`，保留 `customDragDropContenxt` 拼写、回调签名及自定义 clone。可从 [Pro Table](../components-pro/table/demo/multi-table-drag.md) 和 [PerformanceTable](../components-pro/performance-table/demo/multi-table-drag.md) 示例检查单表排序、跨表数据顺序、Esc 取消后两侧不变。P2 根 16 旧测试入口及定向类型检查已关闭；C0b/c 换根依赖并撤别名，C7a–c 验真实拖放。

**P3｜图片预览。** 根 `react-image-lightbox` 4.6.0 → `yet-another-react-lightbox@3.33.1`。Editor/Viewer 将图片列表及点击位置映射为 `slides/index`，设置 `carousel.finite`，接入 Zoom 与 CSS；在已有容器处理点击，替换两处 `findDOMNode`，不增业务 props。[灯箱预览](../tests-react19/preview-p3.cjs) 可查中间图、重复/相对 URL、首尾不循环、缩放、Esc 关闭回焦及只读模式不叠两层。本轮 ES/CJS 产物入口及浏览器样式已验收，不用 Jest 别名替代 CJS 消费。

**P4｜富文本入口。** 根 `react-quill` 1.3.5 → `react-quill-new@3.8.3`，其 Quill `~2.0.3` 锁 2.0.3，必需 peer `quill-delta@5.1.0`。编辑器包装器限浏览器加载，Viewer 分离，保留 `options`、toolbar hook、ref 及首次挂载前同步 `RichText.Quill.register(...)`。无 DOM 直接加载旧路径会报 `document is not defined`；[源码预览](../tests-react19/preview-p4-p5.cjs) 不代替产物验收。ES/CJS 服务端 Viewer 输出正文且不执行包装器，浏览器接管后注册模块与 Snow CSS 可用；发布声明无 `react-quill/lib` 或 Parchment 私有路径。异步注册不算兼容。

**P5｜富文本数据。** 已适配 Quill 2 剪贴板及插件接口，DataSet 仍存完整 `ops[]` 或 `null`，不改存 HTML，不要求业务传 Delta 实例。[富文本用例](../tests-react19/cases/components-pro/rich-text/preview.test.jsx) 与[浏览器入口](../tests-react19/preview-p4-p5.cjs) 可复用。含图、带格式及无末尾换行的历史正文，已验从加载、局部编辑、保存到重载和 Viewer 的全文一致性，清空为 `null`；外部赋值、选区、双编辑器工具栏、单次粘图/拖图只插一张、禁用插件及 `scrollingContainer` 等移除选项的替代方式均已验收。丢数据不进 C0b；根 19 StrictMode 重挂载及同文记录切行结果见已完成的 C7e。

### P｜切根前候选包遗留问题已关闭

本阶段不要将 `react-intersection-observer@11.0.1` 或 `@hello-pangea/dnd@18.0.1` 安装进 React 16 根工程；使用 `tests-react19` 的候选包。富文本和灯箱继续使用根依赖，不在子工程再装一套。

- [x] **P1｜处理可见性组件的类型问题。** 运行 `node tests-react19/node_modules/typescript/bin/tsc -p tests-react19/tsconfig.p1.json --noEmit --incremental false`。优先检查 `components/transfer/list.tsx` 的 TS2769，以及 Picture、虚拟行、单元格和表头的诊断。**完成条件：** 本批可见性组件适配相关的诊断归零；仅属于全库 19 类型迁移的诊断逐项归入 C6。复跑 Transfer、Picture 和 Table 的 intersection 用例，保留首次不可见通知。
- [x] **P2｜恢复根 16 的表格测试入口。** 在干净工作目录运行 `npm run compile`，再运行 `node node_modules/jest/bin/jest.js --config .jest.js --runInBand --runTestsByPath components-pro/performance-table/__tests__/migration.test.js components-pro/table/__tests__/virtual-props.test.js`。若加载 `pro/lib/attachment/Attachment.js` 时找不到 `../../components/_util/warning`，检查源码导入与产物目录的对应关系；不要手改 `pro/lib`。**完成条件：** 两个套件都进入断言并通过；`node tests-react19/node_modules/typescript/bin/tsc -p tests-react19/tsconfig.dnd.json --noEmit` 通过。

**P3–P5 共用入口：** 先运行 `npm --prefix tests-react19 test -- --runTestsByPath cases/components-pro/rich-text/preview.test.jsx shared/rich-text/document.test.jsx`。源码浏览器回归用两个终端：启动上述预览后，分别运行 `node tests-react19/preview-p3.cjs http://localhost:4191`、`node tests-react19/preview-p4-p5.cjs http://localhost:4191`，必须传 URL。P3/P4 的**产物**验收另建临时消费者入口，分别直接引用本轮生成的 `pro/es/rich-text` 和 `pro/lib/rich-text`；从构建模块清单核对实际加载路径，不启用预览的源码别名。SSR 在无 `window`、`document` 的 Node 进程执行；ES 入口按消费者构建链加载，浏览器使用真实 CSS，不用 jsdom 样式代理。

- [x] **P3｜验证灯箱的真实产物。** 用本轮 `npm run compile` 生成的 ES、CJS 入口分别加载 Editor/Viewer，在浏览器确认 Zoom 与 CSS 生效。点击中间图、重复 URL 和相对 URL，确认打开的是点击位置；首尾不循环，Esc 关闭后焦点返回触发处，只读预览不打开两层。**停止条件：** 发布的 CJS 无法消费时先修发布入口，不用 Jest 别名绕过。
- [x] **P4｜验证富文本入口。** 用同批 ES/CJS 产物在无 DOM 进程导入并渲染 Viewer，断言输出包含正文，且未执行 `react-quill-new`。在浏览器首次挂载前同步调用 `RichText.Quill.register(...)`，确认编辑器能用该模块，原 `options`、toolbar hook、ref、Snow 样式可用。检查发布声明无 `react-quill/lib` 和 Parchment 私有路径。不能保留同步注册时先报告公开 API 影响，不默认为兼容。
- [x] **P5｜关闭数据兼容项。** 对照现有富文本用例补齐未覆盖情形，不重写编辑器：含图片/格式的历史数据及无末尾换行的数据，从加载、局部编辑、保存到重载和 Viewer，将预期全文（未编辑的操作、格式、嵌图属性和本次修改）与 DataSet 保存值及重载值分别做深比较，不能用 `some(...)` 抽查；未编辑直接加载时不应触发 `onChange` 或置脏，清空须为 `null`。检查外部赋值、选区、双编辑器工具栏、单次粘图/拖图只插一张及禁用插件。列出已移除的 Quill 选项（如 `scrollingContainer`）和调用方改法。**停止条件：** 全文被本次增量替换或重载丢数据，不进入 C0b。

### C0｜正式把根工程切到 React 19

**顺序：C0a 可以在临时目录提前预演；只有上一阶段的切根前事项关闭、候选锁可接受后才执行 C0b。C0b 完成后做 C0c，不在这三步顺带改 Modal 或全库类型。**

#### C0a｜在临时目录生成可用的候选锁

1. 固定 Node 20.19.6、npm 10.8.2，在三个临时目录分别准备：原根清单＋原锁、C0b 候选清单＋原锁、同一候选清单但不带锁。此步不覆盖正式根锁。
2. 候选清单采用 C0b 指定版本；按 A3 迁出依赖旧 renderer 的 Enzyme 16 adapter，核对 serializer、setup 和 `@types/enzyme`、`@types/react-is` 带入的旧 React 类型。仅在 A4 验证站点能独立解析后，才从候选根移出站点包。
3. 各目录运行 `npm install --package-lock-only --strict-peer-deps --ignore-scripts`。遇到 `ERESOLVE`，查明具体 peer 和引入链。对无锁结果与原锁按安装路径比较新增、删除、换版；优先保留兼容的原版本，缩小无关改动。不要直接采用整树重算结果，不用 `--force`、`--legacy-peer-deps` 或全树 overrides。
4. 在选定候选目录运行 `npm ci --strict-peer-deps --ignore-scripts` 和 `npm ls react react-dom @types/react @types/react-dom --all`。**完成条件：** 候选可复装，React/DOM 运行时各只有一份 19.3.1；旧类型链已移除或明确隔离，不混入公开类型；能解释保留的锁差异。这不是含生命周期的正式安装。

#### C0b｜一次修改正式根清单、DnD 入口和锁

1. 根开发依赖 `react`、`react-dom` 精确固定 `19.3.1`，消费者仍使用 `peerDependencies`，范围先限 `^19.3.1`。根运行时依赖 `react-is` 固定 `19.3.1`，根 `@types/react`、`@types/react-dom` 固定 `19.3.0`；不要强制改其他包私有的 `react-is`。
2. 根运行时依赖改用 `react-intersection-observer@11.0.1`、`@hello-pangea/dnd@18.0.1`。修改 [拖拽统一入口](../components/drag-drop-context/index.tsx) 从新包导出；保留公开 `DragDropContext`、`customDragDropContenxt` 的拼写、回调和自定义 clone。移除根旧 DnD、`@types/react-beautiful-dnd` 和无其他调用方的 `react-redux@7.2.0`。保留根锁中的 Lightbox 3.33.1、react-quill-new 3.8.3、Quill 2.0.3、quill-delta 5.1.0，不重装旧包。
3. 应用 C0a 确定的锁，在干净工作目录运行 `npm ci --strict-peer-deps`（**不加** `--ignore-scripts`），再运行 `npm ls react react-dom react-is mobx mobx-react mobx-react-lite --all`。**完成条件：** 安装及生命周期成功、根不触发站点宽松安装、React/DOM 各一份；MobX 继续使用 6.16.1、mobx-react 9.2.2、mobx-react-lite 4.1.1。

#### C0c｜让测试、类型检查、浏览器预览使用同一个根实例

1. 保留 `tests-react19/cases`。调整 `tests-react19/jest.config.cjs`、`preview.cjs`、`tsconfig*.json` 和子工程清单/锁：React、ReactDOM、JSX runtime、DOM/client 和类型统一到根；删除 observer 候选映射、A3 仅对 DataSet 生效的 Jest/webpack `react-is` 解析及旧 DnD 名到 Pangea 的别名。若 RTL 的 peer 会在子工程重新安装 React，迁移相关测试依赖，不只改版本字符串。
2. 更新 runtime 测试：断言正式组件、RTL、ReactDOM 实际使用同一根 React；Picture 使用根 observer；公开 Context 与内部 `Draggable`、`Droppable` 来自同一根 DnD。检查 TS 的实际解析路径及预览 bundle，不允许混入第二份运行时。
3. 运行 `npm --prefix tests-react19 test` 和 `npm --prefix tests-react19 run preview:build`；启用 A3 的普通/MobX 入口。**必须通过：** runtime、Avatar、DataSet element/Fragment、observer 更新、P1–P5 定向用例及浏览器 Avatar 渲染。对其他组件按下列 C 项处理，不把安装成功当作组件通过。

### C｜根 React 19 的宿主与 ref、弹层及文本提取

| 编号 | 执行内容 | 完成条件 |
|---|---|---|
| C0d｜尺寸监听与首次弹层 | 用根实例运行 `npm --prefix tests-react19 test -- --runTestsByPath cases/components/resize-observer.test.jsx cases/components/trigger/host.test.tsx`。只在失败时改尺寸监听或宿主传递，不加 DOM 包装。 | 首次立即测量、尺寸变化、禁用及卸载断开监听正确；首次打开弹层后，点击触发器或弹层不关闭，点击外部才关闭。 |
| C0e｜收尾 DOM ref | 分批验证 Typography 复制按钮、Pro Button、自定义 highlight、Lov/Select 和 Menu。能转发 DOM 就组合已有 ref；需要公开组件实例就显式提供宿主。契约验证后删除 `LegacyHost`、`findDOMNode` 回退、`element.ref`/`child.ref` 读取、字符串 ref 和 `mergeRefs` 的版本判断，改读 `props.ref`。 | 定位、聚焦和外点行为不变，不加 wrapper；ref 替换与卸载时 callback cleanup 执行、对象 ref 清空。分别验证 `Menu.Item` 的 ref 仍指向实例、虚拟行 `attribute.ref` 与测量回调收到同一个 `li`。不暴露宿主的限制须说明。 |
| C1｜基础 Modal | 修改 `components/modal/confirm.tsx`：每个容器保存自己的 root，关闭动画结束后卸载。公开句柄只保留 `destroy`。 | 打开后取消、同轮打开即销毁、再打开三种场景中回调次数正确，动画后容器清理。 |
| C2｜Notification、Message | 将同步取得实例改为通过 ref 异步交付；处理尚未完成的 Promise，已销毁实例不能写回缓存。两组件分别验收。 | 同键 open → destroy → open，中间不等待首次提交，最终仅新实例可见；Message 连发与立即关闭均无残留。 |
| C3a｜Pro Modal | 无 Provider 时共用正在创建的 root；有 Provider 时继续使用原 portal。 | 同轮两次 open 后立即 update/close 只创建一个 root；有 Provider 不创建额外容器。 |
| C3b｜Pro Tooltip | 修改 `components-pro/tooltip/singleton.tsx` 的旧 render callback、首次创建和延迟任务；重跑 CodeArea 真实编辑器用例。 | 首次 show 即 hide、连续 show、无 DOM 调用均不悬挂；CodeArea 与 Tooltip 组合时挂载、输入、失焦提交、快捷键和卸载正常。 |
| C4｜文本提取 | 保持 `getReactNodeText` 的 Promise 接口，等提交后再读 DOM 并卸载。 | await 字符串、0（保持 `''`）、非零数、复合节点和无 DOM 场景；用 Tabs 或 TableStore 验一个真实调用，无节点残留。 |

### C｜JSX 编译、React 19 类型与正式产物验收

| 编号 | 执行内容 | 完成条件 |
|---|---|---|
| C5a｜切换 JSX 编译配置 | 在 gulp 实际生成 JS 的 TSX 链启用 `react-jsx`，为 Babel 处理的 vendored JSX 启用 automatic runtime，对齐 Jest 转换和 webpack externals。 | 各构建和测试入口使用对应的 JSX 配置。 |
| C6｜类型 | 使用根 React 19 类型，修复 `React.JSX`、`useRef` 初值、ref 返回值和 unknown props 等类型问题。Picture 发布声明若引用 `csstype`，将其列为正式依赖；站点 TS 4.9.5 单独处理。 | 在 C5a 配置下，根 `npm run tsc -- --noEmit` 全库零错，不用 `any` 或 SWC 转译代替类型检查。 |
| C5b｜验收正式产物 | 从干净输出目录构建 ES/CJS，不忽略 TS 错误；从 TSX 和 vendored JSX 各选一个样例检查两种格式的输出。 | 两个样例在 ES/CJS 中均引用 `react/jsx-runtime`；`node tools/tests/webpack5.test.js` 确认未打入私有 React；独立消费者能用正式产物编译 Table、CodeArea、QRCode、Picture 的公开类型。 |

### C7｜根 19 真实业务交互

- [x] **C7a Pro Table：** 浏览器验证单表排序、跨表移动、Esc 取消；回调否决时顺序不变、改写时按返回值排序。虚拟行 clone 使用完整 `TableRow`，拖动前中后单元格对齐、列宽不变。树节点合并或提升到根后检查父子关系和顺序；覆盖原位释放、取消、`childrenField` 嵌套数据和无业务 ID 的新根节点。滚动时外部 ref 和测量 ref 必须指向同一实际单元格。

- [x] **C7b PerformanceTable：** 在整表实际拖动列宽，检查宽度确实变化。测试单表/跨表切换、起拖占位、落行、取消，以及虚拟源行滚出窗口后落行。默认排序随拖拽清理更新、不回跳；异步前置回调放行前不得变更数据。独立端口 4387 真实 Edge 的 `preview-p2-table.cjs perf` 通过：表头/正文均由 92 增至 140 px，同实例单→跨→单，虚拟行 0 落在第 23 行；pending 与否决零提交，放行一次。

- [x] **C7c Board 与列表：** 根 React 19.3.1、独立端口 4393 的真实 Edge 上，`preview-p2-list-drag.cjs` 修改前基线及扩展后六个场景均通过。键盘和指针均完成 `todo → done` 及业务 `_empty` → 初始空的未分组列 → `_empty`，逐次核对源列、目标列、工厂 DataSet 与回调标识。Upload、Attachment 排序为 B,A,C；Tabs 键盘和指针排序后保存，刷新仍为 B,A,C。

- [x] **C7d Transfer：** 当前工作区根 React 19.3.1、Edge 158.0.4370.45，使用根 observer，未加候选别名。`node tests-react19/preview-transfer.cjs http://localhost:4394`（默认入口）和 `node tests-react19/preview-p1-transfer.cjs http://localhost:4395`（`--p1-transfer` 独立入口）均通过：搜索清空恢复 120 行；行 1 右移再移回左栏，重新勾选，列表滚动 0 → 1120 → 0 后仍在左栏且选中。独立入口实测列表视口高 166 px，scrollTop 从 613 到 614 时，第 41 行距视口下沿由 501 px 空占位变为 500 px 已挂载，页面未滚动。

- [x] **C7e 富文本：** 根 React 19.3.1、Edge 158.0.4370.45 在独立端口 4396 运行 `preview-p3.cjs` 和 `preview-p4-p5.cjs` 均通过。P4/P5 使用根 StrictMode，首次同步注册的模块可用，两套工具栏独立；对同文记录分别挂起粘图和拖图，切行后完成读取，两行全文不变，旧历史不串、新编辑可撤销。`shared/rich-text/document.test.jsx` 验证 ref 挂载、清理、重挂载，以及每个活动编辑器的粘图/拖图监听器各一份、卸载后均移除。

- [x] **C7f 其余兼容路径：** 扫描正式源码（含 vendored rc、Pro）的旧 Context、字符串 ref、`element.ref`、已移除的 ReactDOM API；逐个验证可执行调用，不统计历史文本。对保留版本的 `react-easy-crop`、`rmc-feedback`、`dom-lib`、`create-react-class` 分别验证裁剪导出、长按、尺寸、Calendar/Form；不顺带升级无关包。涉及监听器的路径验证 StrictMode 重挂载不会重复订阅。`git grep` 覆盖 `components/`、`components-pro/` 已跟踪文件：已移除的 `findDOMNode`、`unmountComponentAtNode`、`unstable_renderSubtreeIntoContainer` 只剩 `table/TableRow.jsx`、`upload/IframeUploader.jsx` 的存在性判断回退和 `util/ContainerRender.jsx`、`util/getContainerRenderMixin.jsx` 两个零引用历史实现；旧 Context 只剩 `tree/contextTypes.ts` 的 `getContext` 现代实现，无 `childContextTypes`/`getChildContext`；无字符串 ref；`element.ref` 只剩 `components-pro/form/Form.tsx` 的 `getOwnPropertyDescriptor` 判断并回落 `props.ref`。改动：Dropdown、TreeSelect、TimePicker、Cascader、Rate、Slider、Steps、DOM Form 改用宿主节点或 `getRootDomNode`；Select、TreeSelect 不再调用已移除的 `unmountComponentAtNode`；ImageCrop 的图片加载移出渲染阶段；InputNumber 在 handler 上以 `{ passive: false }` 原生监听阻止默认动作，修掉 React 19 被动触摸监听引起的重复步进；Slider 卸载时无条件摘除 document 监听。`cases/components/c7f/legacy-api.test.jsx` 11/11 通过；`preview-c7f.cjs` 验 `react-easy-crop` 导出 160×160 且像素正确、`rmc-feedback` 长按单次步进与重挂载不重复订阅；`preview-c7f-calendar.cjs` 验 `dom-lib` 尺寸与 `create-react-class` 的 Calendar/Form，均在根 React 19.3.1、Edge 158.0.4370.45 通过。

**C7 复核补验：** Edge 验证默认/自定义虚拟行 clone 的各列左右边界与源列相差不超过 1 px；双虚拟 PerformanceTable 跨表拖到末尾或空表时仅临时增加一个源行高度，Esc 不改数据，投放只提交一次。非 Upload 的 ImageCrop 同一 `src` 晚传 `onOk` 可打开，导出后仅换回调身份不会重开。独立 Jest 验证同正文切行后立即 undo/redo 不串历史、Slider 拖动中卸载后 move/up 两个监听按原函数移除且重挂载仅一套。独立用例 44 套、213 项通过；根类型及 lint 检查零错误。

### D｜发布前验收

- [x] **D1｜干净环境整库回归。** 从根锁执行 `npm ci --strict-peer-deps`（含生命周期）。重跑 C0c 普通/MobX/组件测试、根类型检查和单实例检查；对照 A3 的旧套件清单确认替代用例实际执行。失败归回对应 C 项。
- [x] **D2｜发布物与 SSR。** 顺序执行 `npm run compile`、`npm run dist`。将 `tools/tests/dist-contract.test.js` 的 React 16 UMD/旧 render 测试宿主更新为 19，再运行该脚本和 `node tools/tests/webpack5.test.js`。用本轮 ES/CJS 产物在无 DOM 环境导入并服务端渲染，浏览器用 `hydrateRoot` 接管；独立 Viewer 和 HTML 只读预览应输出正文、不执行编辑器包装器。验证样式和挂载；不要因为 React 19 不发 UMD 就删本库 UMD。

## 四、D：发布前验收，不再切换 React 版本

- [ ] **D3｜站点。** 通过 A4 的显式入口安装站点工具，运行 `npm run site`。先验 SSR 组件页含正文，再修改 BiSheng 客户端入口、Router/Intl 和 Layout Context。修复写入可复现的模板或工具配置，不手改 `node_modules`。浏览器无 hydration 错误、demo 可交互、页面只有一份根 React。
- [ ] **D4｜外部消费者。** `npm pack` 后在仓库外新建消费者，使用配对的 React/DOM 19.3.1 严格安装 tarball，不加 alias、不手补依赖。验证基础、Pro、DataSet、Shared、字体 CSS、公开类型及真实 MobX observer。若要把 peer 放宽到 `^19.0.0`，先用 React/DOM 19.0.0 单独完成同样验收。
- [ ] **D4a｜验证实际安装包的 JSX。** 在 D4 消费者的 `node_modules` 检查 C5b 的两个样例，ES/CJS 均须使用 `react/jsx-runtime`。若仍是经典转换，返回 C5a 修实际生成 JS 的链路；仅清理确已无用的 React 导入，重跑 TS、ESLint 和受影响的发布验收。
- [ ] **D5｜发布决策。** 对照 A3 关闭行为回归，列出消费者需要改动的拖拽 Context、富文本配置及类型。存在未关闭的发布门槛时不声明 React 19 兼容；不把专线锁文件合入维护 React 16 的 `master`。
