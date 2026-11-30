# React 19 专线升级计划

**根项目在 C0 切到 React 19，不等 D1。** `master` 维护 16；`react-19-feature` 不做双版本 shim，不发布 React 18 过渡版。顺序：A 固定基线 → B 在 16 根工程逐包升级 → P 准备严格安装所必需的替换 → C0 一次切根 → C 在根 19 上逐组件验收 → D 验发布物。正式源码始终改原目录，不复制到测试工程。

## 背景与目的

本项目为 React 组件库，改造前使用的是 React 16.x，最终要升级 React 19。
此文是升级的计划，需要逐步完成。

## 执行规则与本次证据

- 每次领取一个编号；表中明确分批的项，每个子项单独执行。交付记录：**改了哪些文件 / 实际命令 / 结果 / 未覆盖项**。前置未过则停在该项；不把跳过、mock 包装器或 `npm install` 成功记作交互通过。
- 组件测试放 `tests-react19/cases/<源码目录>/<组件>/`。在根运行 `npm --prefix tests-react19 test -- cases/components/avatar/`（目录），或 `npm --prefix tests-react19 test -- --runTestsByPath cases/components/avatar/image.test.tsx`（文件）。表中的新场景是**要新增的测试**。宽高、真实滚动、指针拖拽须在浏览器测，jsdom 不提供真实布局。
- **已验证（2026-11-20，Node 20.19.6 / npm 10.8.2）：** A2 已建，本次重跑 2 个文件、3 条均通过。下列目标已查 npm 精确版本；B 阶段目标包组合在临时 16.14.0、19.3.1 环境严格安装通过，19 环境加上 P 阶段替代包、RTL 和类型也通过。**不是整库运行认证。**
- **根清单预演：** 原 16 清单带原锁严格解析通过。临时副本换成 19 候选、沿用原锁时出现 `ERESOLVE`（旧 16.14.0 与新 DnD peer）；无锁重算虽通过，但 `react-document-title → react-side-effect` 又带入 16。隔离该站点链后得到单 React/DOM 19 的候选锁。实验只跑 `--package-lock-only --strict-peer-deps --ignore-scripts`；根正式 `ci`、构建、交互仍待执行。

## A｜在现有分支固定参照，不升级根 React

| 步骤 | 动作 | 完成条件 |
|---|---|---|
| A1 基线 | 记录 Node/npm、根 lock 和 `npm ls`；跑 `npm run tsc -- --noEmit`、`npm run test:mobx-source`、`npm run compile` 及本批组件旧用例。 | 按命令留存通过或既有失败；后续用同一条命令比较。裸 `npm run tsc` 可能生成文件。 |
| A2 已完成 | 复用 [独立 Jest](../tests-react19/jest.config.cjs)：React/DOM 19.3.1、RTL 16.3.3、DOM Testing Library 10.4.2。不要重建或加载根 Enzyme setup。 | `npm --prefix tests-react19 test`；runtime 和 Avatar 通过，只证明这两组。 |
| A3 测试入口 | 盘点根普通 Jest 与 MobX setup、serializer、adapter；标记每个套件的替代用例或留在 master 的理由。先迁一条 DataSet 元素判断和一条 observer 更新断言。 | 这两条真实行为在 19 入口可单跑；清单可追踪，不以整批 skip 代替迁移。 |
| A4 安装边界 | 将站点工具安装从根 postinstall 隔离：当前 `site/legacy-build/install.js` 显式使用 `ci --legacy-peer-deps`。同步调整 `tools/tests/install.test.js`；梳理站点专属 dev 依赖的真实引入方。 | `node tools/tests/install.test.js` 通过；能分别安装/报告根与站点，不将站点的宽松安装称为根全链严格。 |

### A5 浏览器手测入口（已实现，A2 后即可使用）

- **启动：** 根项目与 `tests-react19` 均安装依赖后，在仓库根运行 `npm --prefix tests-react19 run preview`，打开 <http://localhost:4191/>。保存源码后等待终端编译完成，刷新浏览器。仅检查编译可运行 `npm --prefix tests-react19 run preview:build`。
- **Avatar 验收：** [示例入口](../tests-react19/preview/main.tsx) 渲染真实 Avatar → Icon，点击按钮切换圆形/方形。React 19.3.1 下实测头像为 64×64，圆角从 50% 变为 2px，人像字体仍显示；不能只看按钮文字变化。
- **增加组件：** 按 AvatarDemo 的形式在入口挂载目标组件和对应样式；示例增多时可按组件拆文件。继承组件直接渲染真实子类，按需传入 Provider、DataSet、父容器等，并执行能触发基类行为的操作（如 focus/blur）。跨组件引用走真实源码，不 mock、不复制父类或从全库总入口批量导入；未迁移依赖导致的报错按实际链路记录。
- **解析边界：** [预览配置](../tests-react19/preview.cjs) 先加载组件库默认配置，再加载手测入口；基础、Pro、DataSet、Shared 映射到源码，React/DOM 及子入口统一到独立 19 实例，编译检查是否混入第二份。P 阶段新包如只装在子工程，其预览解析也要明确指向候选版本；C0c 同步将预览与 Jest 切到根 React，再重跑本例。

## B｜可跨版本的改动：在根加依赖，每次只动一个调用面

**此阶段根仍是 React 16.14.0。** 下列包在根升级并更新 lock，不在测试目录复制一份。每项先用 16 验等价行为；在 19 下能独立运行的再跑同一场景。若整组件被尚未迁移的共享路径阻塞，本项只验注明的局部契约，最终组合测试在指明的后续步骤关闭。

| 步骤 | 改动（当前锁版 → 目标） | 本项验收 |
|---|---|---|
| B1a 移除源码对 `rc-util` 的直接导入 | Avatar.Group 复用仓内 `Children/toArray`；Typography 和 Base 共用 `useMergedRef`，保留 `setContentRef` 和内部测量 ref。不新增或升级 `rc-util`，不改其他包的传递依赖。 | Avatar 验证空项占位、Fragment 计数和折叠结果；Typography 在 React 16/19 下验证 ref 挂载和解绑、19 的 callback cleanup，以及省略测量。以源码无直接导入为准，不要求 `npm ls rc-util` 为空。 |
| B1b 其他直接依赖 | Form 显式声明 `hoist-non-react-statics@3.3.2`；Calendar 声明 `prop-types@15.8.1`；PerformanceTable 若保留 polyfill 则声明 `react-lifecycles-compat@3.0.4`。 | 每项验证实际调用方的导入和行为。不强行覆盖其他包的 `react-is`。（暂不执行，后续其他包升级后验证） |
| B2 公共 DOM ref | 按序各一项：基础 Trigger → Pro TriggerField/ViewComponent → vendored MenuItem/DOMWrap。显式传递真实节点并组合已有 ref，不随意新增 wrapper。 | 依次验首次挂载/外部点击；Lov/Select 无 wrapper 的聚焦；菜单滚入与容器测量。真实尺寸在浏览器验。 |
| B3 Menu store（已完成） | 根 `mini-store` 2.0.0 → 3.0.6。仅 `SubPopupMenu` 的 `connect` 开启 `forwardRef`；根 Menu 的四个实例方法直接委派，不改公开属性。 | [同一交互用例](../tests-react19/cases/components/menu/connectedMenu.test.jsx) 在 16.14.0 / 19.3.1 验证嵌套选中、上下键、实例方法及滚动目标。19 的[真实菜单预览](../tests-react19/preview/components/menu/index.tsx) 实测 `scrollTop` 为 0 → 522 → 0 px；横向收窄后显示“更多”，展开恢复五项。 |
| B4 Tree 动画（已完成） | 根 `rc-motion` 2.4.1 → 2.9.5；沿用动画 `div` 的 ref。NodeList 按当前方向和上次展开数据渲染动画行，不改 Tree 属性。 | [共享用例](../tests-react19/cases/components/tree/motion.test.jsx) 在 React 16.14.0 / 19.3.1 均通过：正常展开、受控展开中反向收起；子节点冒泡不提前结束，容器 `transitionend` 只结算一次，最终节点正确。jsdom 验事件，不验视觉和布局；虚拟列表留 B5。 |
| B5 虚拟列表（已完成） | 根 `rc-virtual-list` 3.2.6 → 3.19.2，传递 `rc-resize-observer` 1.0.0 → 1.4.3，无 overrides。Tree 保留虚拟和非虚拟滚动接口；Menu 用稳定 key 和原有 li 测量，不改变公开 ref 或增加 DOM 包装。 | [真实浏览器验收](../tests-react19/preview-b5.cjs)：16.14.0 / 19.3.1 的视口由 120 增至 240 px，Tree 挂载行 6 → 10（子行 28 px），Menu 5 → 8（40 px）；两者第 200 项整行可见，返回首行后 scrollTop 均为 0。禁用波纹时两版均可选中菜单 200；19 默认波纹问题留 B10。 |
| B6 Carousel（已完成） | 根 `react-slick` 0.25.2 → 0.31.0；[Carousel](../components/carousel/index.tsx) 在挂载时选择最小匹配断点，避免上游查询在最大断点重叠；沿用 Slick 的渲染与实例方法。 | [Edge 同场景验收](../tests-react19/preview-b6.cjs)：React 16.14.0 / 19.3.1 下，390px 首帧为 1 × 358px，1280px 为 2 × 304px；从 767px 或 769px 进入 768px 均为 1 × 608px。箭头、圆点悬停及 `prev/next/goTo` 的回调顺序、最终索引一致。 |
| B7 Board 测量（已完成） | 根 `react-virtualized` 保留 `~`，锁定 9.22.6。Column、KanbanColumn 均通过 List 的 `elementRef` 将真实滚动节点交给 DnD；前者保持固定尺寸，后者保留 AutoSizer 和原行高刷新时机，不改公开属性。 | [Edge 验收脚本](../tests-react19/preview-b7.cjs)：React 16.14.0 下，空列和 100 条记录的列均从 400×240 缩至 320×240；非空列滚动 0 → 7596 → 0 px，首尾卡片正确，键盘投放回调目标为固定 332×500 的 Column 空列。完整 React 19 键盘及指针拖拽留 C7。 |
| B8 二维码（已完成） | 根 `qrcode.react` 保留 `^`，锁定 4.2.0，移除 `@types/qrcode.react`。使用具名 Canvas/SVG 导出；保留 `renderAs`、原纠错级别和嵌图可选尺寸。 | [共享用例](../tests-react19/cases/components/bar-code/qr.test.tsx) 在 React 16.14.0 / 19.3.1 各通过 4/4：默认 canvas 绘制、显式 SVG 属性与边距、仅传 src 的嵌图和 BAR 分流。根 `npm run tsc -- --noEmit`、旧属性 TS 样例、变更文件 ESLint 通过；jsdom 不验证真实扫码。 |
| B9 CodeArea（已完成） | 根 `react-codemirror2` 5.1.0 → 9.0.1，保留 `codemirror@5.58.2`。`@types/codemirror` 0.0.72 → 5.60.15，随公开 `Editor` 类型发布；`editorDidMount(editor, value, cb)` 不变。失焦只使用已有 wrapper，不回退到 `findDOMNode`。 | [真实编辑器交互](../tests-react19/cases/components-pro/code-area/editor.test.jsx)；[公开属性类型样例](../tests-react19/cases/components-pro/code-area/public-props.types.ts)。React 19 整体在 C3b 后复跑。 |
| B10 剩余本地旧写法 | 按目录单做：TimePicker 字符串 ref；Result 函数组件默认值；RC Trigger/TableRow/Form；Align/Animate、上传与列宽拖柄。类组件 `defaultProps` 和 `declare context` 不需机械改写。 | 每批至少触发一次旧路径：focus、默认值、行节点、滚到错误项、动画结束或实际列宽变化，分别记录。 |

### B5 复核记录

- **已验证：** React 16/19 下，Tree 和 Menu 虚拟列表随视口调整挂载行数，可滚到第 200 项并返回首行。默认菜单波纹与选中行为已在 B10 验证。
- **兼容边界：** React 16 保留虚拟 MenuItem 的字符串 `attribute.ref`，但它不能与行测量回调合并。需要测量时应使用回调或对象 ref。
- **切根后待验：** C0e 验证调用方 ref 与测量回调收到同一 `li`，再移除字符串 ref 分支；React 19 全库类型检查留 C6。

### B9 复核记录

- **已验证：** CodeArea 在 React 16/19 下均通过 5 项真实编辑器用例，覆盖挂载回调、受控输入、失焦提交、快捷键和卸载。公开属性类型检查通过；React 16 下新旧包装器的渲染输出一致。
- **兼容边界：** 只处理当前编辑器实例的 `blur`，避免卸载后的延迟事件触发提交。现有用例不覆盖浏览器布局、滚动或输入法组合输入（IME）。
- **切根后待验：** C3b 完成 Pro Tooltip 改造后，在根 React 19 上复验 CodeArea 与 Tooltip 的组合交互。

### B10 复核记录

- **已验证：** React 19.3.1 专项 22/22 通过，根工程类型检查和变更文件 ESLint 通过。B5 遗留的默认菜单波纹与选中行为已在 React 16/19 验证。
- **兼容边界：** React 19 不能从组件实例反查 DOM。自定义触发器、表格行和需滚动定位的表单字段须暴露真实节点；iframe 上传标签若要精确覆盖外层，须转发外层 DOM ref，否则按 CSS 定位包含块布局。公开实例 ref 和回调清理语义不变。
- **切根后待验：** C0d 修复共享尺寸监听后复验基础 Trigger 首次打开及外部点击；C7 验证完整 PerformanceTable 拖宽，独立拖柄通过不算整表通过。按 C0e 验证函数组件转发 ref、实例 ref 和卸载清理后，再移除 React 16 的 `findDOMNode` 回退和旧 ref 读取方式。

## P｜在 C0 之前解除 peer 冲突，不让根切换变成一次业务重写

**为什么需要 P：** 新 DnD 和 InView 11 不能装进 16 根；旧 DnD、懒加载、编辑器等又不能留在 19 根做严格安装。两边都不接受的依赖不能靠调整 `npm install` 顺序解决。以下是少数需要提前验证的例外。能双端运行的直接在根完成；不能的在同一分支准备可单独验证的改动，先不合入要求 16 可安装的基线，C0 一起落正式声明。无需长期分支。

| 步骤 | 准备什么 | 如何关闭本项 |
|---|---|---|
| P1 可见性组件（已完成） | 根 16 保留 `react-intersection-observer` `^8.31.1`（锁 8.34.0），独立 19 精确锁 11.0.1。Picture、站点 Demo 用具名 `InView`；Pro Table 虚拟行、单元格、表头用 `observe` 保留首次不可见通知；基础 Transfer 替换 `react-lazy-load`，移除旧依赖及本地声明。 | C0b 将 observer 11 写入根；C0c 删除 Jest、预览及 TS 的候选映射。切根后复验搜索清空、移回左栏及 500px 边界；C7 验整表滚动时外部 ref 与测量 ref 均指向实际单元格。 |
| P2 拖拽 | 在独立 19 工程装 `@hello-pangea/dnd@18.0.1` 替换 `react-beautiful-dnd@13.0.0`。默认单表用法不变；跨表从 `choerodon-ui` 导入 `DragDropContext`，保留 `customDragDropContenxt`、回调签名和自定义 clone。 | [Pro Table](../components-pro/table/demo/multi-table-drag.md) 和 [PerformanceTable](../components-pro/performance-table/demo/multi-table-drag.md) 单表排序、跨表移动后数据顺序正确，取消后两侧数据不变。 |
| P3 图片预览 | `react-image-lightbox` 4.6.0 → `yet-another-react-lightbox@3.33.1`。在 Editor/Viewer 内部将图片列表、点击索引映射到 `slides/index`，设 `carousel.finite`，接入 Zoom、CSS；在已有 DOM 容器处理点击，替换两处 `findDOMNode`。不新增业务 props。 | 先验本库 ES/CJS 发布入口及浏览器样式，再验两个入口从中间图打开、首尾不循环、缩放、Esc 关闭回焦。覆盖重复/相对 URL、预览模式不打开两层。若仅 16 工具链不通，在独立 19 预验；若发布的 CJS 仍不能消费，不以 Jest 映射放行。 |
| P4 富文本入口 | `react-quill` 1.3.5 → `react-quill-new@3.8.3`：验证其 Quill `~2.0.3`（锁 2.0.3）及必需 peer `quill-delta@5.1.0`。把编辑器加载限制在浏览器，Viewer 不加载 Quill。保留 `options`、toolbar hook、ref 和 `RichText.Quill` 注册能力；发布类型不能引用旧 `react-quill/lib` 或 Parchment 私有路径。 | 此前无 DOM 直接加载包装器报 `document is not defined`。验**本库产物** ES/CJS 服务端导入、Viewer 输出正文、浏览器接管后 Snow CSS/插件可用。用现有业务写法在首个编辑器挂载前注册模块，验证实例能使用；若只能改为异步注册，列为公开破坏项，不得默认为兼容。 |
| P5 富文本行为 | 保持 DataSet 的完整 `ops[]` 或 `null`，不改存 HTML，不要求业务传 Delta 实例。适配 Quill 2 的剪贴板和插件接口；列明已移除的旧 options（如 `scrollingContainer`）及影响。 | 历史记录（含图片、格式）及仓内无末尾换行样例：加载 → 局部编辑 → 保存 → 重载 → Viewer；核对完整 ops 而非本次增量，清空为 `null`。另验外部赋值、选区、双编辑器工具栏、粘图/拖图一次只插一张、插件禁用。数据丢失不进 C0。 |

P 阶段使用测试工程的候选包时，**从正式源码导入它**，在 Jest 为该包（包括用到的导出子路径）显式解析到子工程安装位置，断言实际解析路径和版本；测试文件能直接 import 不算。依赖样式可在 jsdom 隔离，但必须另验真实构建。C0 删除临时候选映射。对已经在根完成的项，不再重复安装。

## C0｜正式切根：只验依赖和测试入口，不夹带 Modal 改造

| 步骤 | 操作 | 完成条件 |
|---|---|---|
| C0a 候选锁预检 | 临时复制当前根清单/锁；应用 B/P 已验版本及下行运行时。迁出旧 Enzyme16 adapter、旧 renderer；逐项隔离站点专用 `react-copy-to-clipboard`、`react-infinite-scroller`、`react-intl`、`react-document-title`，查实际消费者再移，不能只删声明。同步检查站点仍能取得这些工具。 | `npm install --package-lock-only --strict-peer-deps --ignore-scripts`。比较保留旧锁与无锁解析；列出所有 React/DOM 安装路径。如需重算，审查无关漂移并缩小差异，不能盲交新锁。失败不进入 C0b。 |
| **C0b 根升级** | 合入准备好的 P 改动；根 dev React/DOM 与根 `react-is` 锁 **19.3.1**，`@types/react`、`@types/react-dom` **19.3.0**；React/DOM 保持消费者 peer，先限 `^19.3.1`。正式依赖写根。根安装 `@hello-pangea/dnd@18.0.1`，[拖拽统一入口](../components/drag-drop-context/index.tsx)改为从 `@hello-pangea/dnd` 导出，保留现有导出和导入路径。根清单移除 `react-beautiful-dnd`、`@types/react-beautiful-dnd` 和无引用的 `react-redux@7.2.0`（新 DnD 自带类型，使用 Redux 5 和 React Redux 9）。 | 从干净工作树执行根 `npm ci --strict-peer-deps`（含生命周期）；`npm ls react react-dom react-is mobx mobx-react mobx-react-lite --all`。React/DOM 各一个实例，嵌套 react-is 可不同。若失败在本步解决，不用 force/全树 overrides。 |
| C0c 测试改用根实例 | 保留 `tests-react19/cases`，将 Jest 的 React/DOM 及 JSX/client 子入口统一映射到**根**，替代包也从根解析。移除独立工程 Jest、浏览器预览和 TypeScript 中将 `react-beautiful-dnd` 指向 `@hello-pangea/dnd` 的临时别名，并更新 runtime 断言，确认公开 `DragDropContext` 与内部 `Draggable`、`Droppable` 共用根安装的同一份 DnD 模块。启用 A3 迁好的普通/MobX 入口。 | 从组件、RTL、ReactDOM 的测试运行环境证明使用同一根 React；重跑 runtime、Avatar、DataSet element/Fragment、observer 更新以及 P 的定向用例。不要求所有组件此时已兼容。 |

## C｜此后直接改根源码与依赖；每行验完即可关闭

| 步骤 | 只改什么 | 单独验收 |
|---|---|---|
| C0d 共享尺寸监听（关闭 B2 弹层阻塞） | C0c 后将 [ReactResizeObserver](../components/_util/resizeObserver.tsx) 的 `findDOMNode(this)` 改为观察显式传入的真实 DOM 节点，不新增 wrapper。React 16 的 B2 定向用例已通过；React 19 在 `PopupInner` 挂载时抛错，尚未执行外点断言。 | 验证 `immediately` 首次测量、尺寸变化回调、禁用及卸载时断开监听。重跑 [Trigger 首次可见用例](../tests-react19/cases/components/trigger/host.test.tsx)：弹层成功挂载，点击触发器或弹层不关闭，点击外部才关闭。 |
| C0e Trigger 宿主 ref 收尾（C0d 后） | 核对 Tooltip 等真实调用方：能透传 DOM 的子项组合原 ref；返回组件实例的子项显式提供宿主，不改变公开 ref 或新增 wrapper。仅在宿主契约验证后删除 B2 的 `LegacyHost`、旧 `element.ref` 读取和自定义 highlight 的 `findDOMNode` 回退；停止支持旧 React 后直接读 `props.ref`，删除 `mergeRefs` 的版本判断、Typography 专用的旧版 cleanup 参数和 MenuItem 的字符串 ref 分支，保留回调 cleanup 与对象 ref 清空行为。 | 用 Typography 复制按钮（TransButton）、Pro Button 和自定义 highlight 验证首次定位、内外点击、原 ref 值与替换/卸载 cleanup；外部组件不暴露宿主的限制须明确，不以回退到空节点作为通过。切根后同步清理 `SubPopupMenu` 对 `child.ref` 的读取：以直接传给 `Menu.Item` 的 callback/object ref 验证实例值、替换和卸载，不触发 React 19 的 `element.ref` 告警；与 `attribute.ref` 指向行 DOM 的契约分别验证：针对 B5 的字符串 ref 限制，切根后用回调/对象 `attribute.ref` 验证虚拟行测量同时收到同一 `li`，不再兼容字符串。 |
| C1 基础静态 Modal | [confirm](../components/modal/confirm.tsx) 按容器保存 root，关闭动画后卸载。公开句柄只有 destroy，不新增 update。 | 打开→取消；同轮打开即 destroy；再打开。验回调次数、动画后节点清理。 |
| C2 Notification / Message | 实例通过 ref 异步交付；处理待定 Promise，旧 ref 不得回写已销毁缓存。 | 同键 open→destroy→open，中间不等待首次提交；只留下新实例。Message 连发、立即关闭单验。 |
| C3a Pro Modal | 无 Provider 冷启动共享待创建的 root；保留 Provider portal。 | 同轮两次 open、立即 update/close，只建一个 root；已有 Provider 不建额外容器。 |
| C3b Pro Tooltip | 改 `components-pro/tooltip/singleton.tsx` 的旧 render callback、首次创建及延迟任务。 | 首次 show 即 hide、连续 show、无 DOM 不悬挂；重跑 B9 CodeArea。 |
| C4 文本提取 | `getReactNodeText` **已返回 Promise**；在提交完成后读 DOM，再卸载。保留已有值语义。 | await 字符串、0（现为 `''`）、非零数、复合节点、无 DOM；用 Tabs 或 TableStore 验一个真实调用且无节点残留。 |
| C5 JSX 编译 | 根 TS 5.9.3 已足够；分别处理 gulp TSX 与 Babel vendored JSX、Jest 和 webpack externals，不能只改 TS。 | 每条编译链各取样例，检查 ES/CJS 的 JSX runtime 解析；更新并跑 `node tools/tests/webpack5.test.js`，不把 React 私有副本打包。 |
| C6 类型 | 使用根 19 声明，逐族处理 `React.JSX`、useRef 初值、ref 返回值、unknown props；Picture 公开类型直接引用 `csstype` 时在发布声明补齐。19 类型声明支持 TS ≥5.6，根满足；站点 TS 4.9.5 单独处理。 | 每族记录 `npm run tsc -- --noEmit` 对应诊断归零；最后全量零错。独立消费者编译 Table/CodeArea/QRCode/Picture，不用 SWC 或 any 代替。 |
| C7 自建与业务集成 | 分目录复验 B/P 需组合的真实路径；扫 vendored rc 和 Pro 的旧 Context、字符串 ref、`element.ref`、被移除 ReactDOM API。 | **Pro Table：**回调否决时顺序不变，改写时按返回结果排序；虚拟行自定义 clone 使用完整 `TableRow`，拖动前后及拖动中列宽、单元格均对齐。树节点合并或移回根后父子关系和顺序正确，原位释放或 Esc 取消不改变两者；覆盖 `childrenField` 嵌套输入和无业务 ID 的新根节点。<br>**PerformanceTable：**起拖占位、切换单表/跨表及改宽后布局稳定；默认单表有效落行时，顺序随拖拽清理同步更新，不回跳；有异步前置回调时须等其放行。覆盖拖动中虚拟源行滚出窗口后的落行与清理。<br>**Board 与列表：**用键盘和指针拖动 Board 虚拟行，验证跨列结果及工厂回调；无未分组聚合记录时也能首次拖入空列再拖回，业务分组值不得使用保留标识 `_empty`。验证 Upload、Tabs、Attachment 拖后顺序，Tabs 保存后顺序不变。<br>Board、Transfer、编辑器分别有浏览器证据；每个执行路径有用例，StrictMode 重挂载不重复监听；历史文本不当作可执行命中。 |

**C7 富文本集成（P3–P5）：** 用根 React 19.x 的 `StrictMode` 复验模块注册和 ref 的挂载、清理，确认工具栏和图片监听器不重复。用内容相同的两条真实 DataSet 记录切行，确认未完成的粘图、拖图和撤销历史不会进入下一条，且新记录内仍可撤销。只有在保留首次挂载前同步 `RichText.Quill.register(...)` 的前提下，才考虑简化编辑器加载边界。

## D｜根已是 19；这里只有验收，没有第二次切换

| 步骤 | 操作及完成条件 |
|---|---|
| D1 整库 | 新环境重新根严格 ci，跑 C0c 入口和组件用例；记录单实例、根类型检查及 A3 套件覆盖。不要用只装锁或 `--ignore-scripts` 替代。 |
| D2 发布产物 | 依次 `npm run compile`、`npm run dist`；跑 `node tools/tests/webpack5.test.js` 和 `node tools/tests/dist-contract.test.js`。先改后者的 React 16 UMD/旧 render 宿主，用本轮产物测 ESM/CJS、SSR 及真实浏览器挂载；React 19 不发布 UMD，不等于本库要删 UMD。<br>**P3–P5 富文本：** 用真实 ES/CJS 产物在无 DOM 环境渲染，再用 `hydrateRoot` 接管；独立 Viewer 和 HTML 只读预览应有正文且不执行编辑器包装器。 |
| D3 站点 | 先让 `npm run site` 的 SSR 组件页含正文；再修 BiSheng 生成的客户端入口（旧 render）、Router/Intl 与 Layout Context，锁定可复现的模板/工具改动，不手改 node_modules。浏览器接管后无 hydration 错误、demo 可点、页面仅一份根 React。 |
| D4 外部消费者 | `npm pack` 后在仓库外严格安装 tarball，验证基础/Pro/DataSet/Shared、字体 CSS、公开类型、真实 MobX observer。无 alias、无手补依赖。若声明 `^19.0.0`，须另加配对的 React/DOM 19.0.0 消费者通过；否则不扩范围。 |
| D4a JSX 转换终验 | 复用 C5 的 TSX、vendored JSX 样例，核对 D4 实际安装包的 ESM/CJS 对应代码均使用 `react/jsx-runtime`；`tsc --noEmit` 通过不算产物证据。若仍是经典转换，回到 C5 修正实际生成 JS 的环节（TS 用 `react-jsx`，Babel 用 `runtime: "automatic"`）。配置对齐后仅清理确实未使用的 React 导入，复跑 TS、ESLint 和受影响的发布验收。 |
| D5 发布决策 | 对照 A3 关闭剩余行为回归；列出未测/失败和消费者迁移点（拖拽 Context、富文本、类型）。所有发布门槛通过再声明兼容，master 不接收新锁。 |

## 版本依据与复核入口

用 `npm view <包名>@<目标版本> version peerDependencies dependencies engines --json --registry=https://registry.npmjs.org` 复查固定版本，不用 latest 代替。关键边界：[React 19 升级指南](https://react.dev/blog/2024/04/25/react-19-upgrade-guide)、[ReactDOM 19.3.1](https://registry.npmjs.org/react-dom/19.3.1)、[React 类型](https://registry.npmjs.org/@types%2freact/19.3.0)、[CodeMirror 包装器](https://registry.npmjs.org/react-codemirror2/9.0.1)、[InView](https://registry.npmjs.org/react-intersection-observer/11.0.1)、[DnD](https://registry.npmjs.org/@hello-pangea%2fdnd/18.0.1)、[Lightbox](https://registry.npmjs.org/yet-another-react-lightbox/3.33.1)、[Quill 包装器](https://registry.npmjs.org/react-quill-new/3.8.3)、[Quill 2 迁移指南](https://quilljs.com/docs/upgrading-to-2-0)。

保持不动：`mobx@6.16.1`、`mobx-react@9.2.2`、`mobx-react-lite@4.1.1`（绑定 peer 含 19）；沿用[项目 MobX 自查](MOBX6-MAINTENANCE.md)。`react-easy-crop@3.3.2`、`rmc-feedback@1.0.4`、`dom-lib@1.3.1`、`create-react-class@15.6.3` 分别验裁剪导出、长按、尺寸和 Calendar/Form；不因 19 顺带升级 `async-validator@1.12.2` 等无关包。
