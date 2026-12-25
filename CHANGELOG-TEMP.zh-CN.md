## 2026-12-25

- 修复基础 Table 首次强制挂载弹层时，表格外层 ref 尚未就绪导致找不到挂载容器的问题。先从触发节点查找所属表格容器，找不到时回退到所在文档的 `body`。
- 修复 Pro Lov 在打开弹窗、失焦同步和自动选中唯一结果时，后台查询失败可能产生未处理的 Promise 拒绝的问题。保留 DataSet 的失败反馈，继续抛出其他异常。【master 同样存在】
- 修复纯 Node 环境加载 Pro 入口时直接读取富文本 CSS 的问题。Quill 编辑器和图片预览的样式仅在存在 DOM 时加载，浏览器版 Pro CSS 仍保留这两套样式。【master 同样存在】
- 将 React 19 单测统一到 Jest 30 和 React Testing Library，退役 Enzyme 和 React 16 测试链路。将可复用的 `tests-react19` 用例迁入组件 `__tests__` 和正式 `tests/`，按用途整理公共测试和辅助文件，暂时保留原临时目录并移出正式检查范围。
- 统一 `npm test` 入口，支持按组件、组件包和测试目标执行，支持一次运行 DOM 和 Node 测试，并保留独立的 MobX 源码检查。新增全量 JSON 测试报告和 HTML、LCOV、JSON 覆盖率报告，同步更新 CircleCI、Travis 和站点测试入口，清理已入库的旧 MobX 生成报告。
- 修复 `lib`、`es` 测试可能绕过编译产物的问题。被测模块从对应构建目录加载，缺失时直接报错，测试夹具和 demo 仍从源码目录读取。【master 同样存在】
- 将 `npm run tsc` 分为四个组件包的源码编译和正式测试的类型检查，测试类型检查不生成同名 JS。新增只做类型检查的 `npm run typecheck`，避免仓库级默认扫描将测试纳入编译。【master 同样存在】
- 更新 ESLint 的 React 版本检测和正式测试、测试工具的校验范围，同步 Git 忽略规则，保留 Pro 和 Dataset 部分旧 JS 测试的历史忽略设置。
- 修复发布构建可能编入测试文件的问题，统一排除测试、mock、快照和 demo。【master 同样存在】
- 增加同名产物冲突检测，限定 Dataset 只复制三个 Axios JS 辅助模块，并将 npm 发布清单中的 Pro 范围限定为构建目录和公开入口。
- 将带语言包的基础库和 Pro UMD 入口限定为扫描语言目录直属的语言文件，防止嵌套测试和测试依赖进入 bundle。
- 按固定顺序同步生成发布用的 Less 和 Pro 入口，保留默认主题 `defaultVars`。
- 修复 `es` 版本入口仍读取 `package.json`、`lib` 版本入口重写后仍引用原 Source Map 的问题。`lib` 和 `es` 均内联版本值并移除对应的失效 Source Map。【master 同样存在】
- 统一 `test-all` 和 `test-all-skip` 的构建步骤，增加对 UMD 加载、Less、纯 Node CommonJS 入口和 npm 文件清单的核验。`test-all-skip` 保留构建和产物校验，跳过 lint、类型检查、MobX 源码检查和 Jest。
- 补充单测维护指南、迁移状态和逐套件记录，更新中英文 README 及 React 19、MobX 维护文档，移除旧的站点启动内存排查笔记。

## 2026-12-23

- 修复基础 Modal 在退场动画期间重新打开时重复计算滚动锁，导致最终关闭或卸载后页面仍无法滚动的问题；按 Dialog 实例管理滚动锁，移除旧的 `componentWillMount` 初始化，并补充关闭和卸载回归用例。【master 同样存在】
- 修复 Gulp 发布构建中同名 RC JSX 或手写声明覆盖 TypeScript 产物、以及测试代码被编入发布目录的问题；优先保留 TypeScript 实现及声明，保留纯 JSX 组件的手写声明，排除 `__tests__`。【master 同样存在】
- 扩展 lib/es、Pro 和 dist 产物检查，验证 RC 入口及声明、各版 UMD 的 Dialog 退场标记和 Source Map，确保产物使用基于 DOM ref 的 TypeScript 实现。
- 优化新文档站开发模式下的文档监听：改用 Chokidar 监听目标 Markdown 的新增和删除，合并变更后更新文档索引，并在退出时清理监听。
- 移除新文档站误提交的性能表示例 Mock 生成文件，并将对应 JavaScript 文件加入 Git 和 ESLint 忽略规则。

## 2026-12-23

- 修复 LocaleProvider 运行时语言切换未通知已挂载组件的问题：LocaleReceiver、命令式 Modal.confirm 和 Notification 改用可订阅的运行时 locale，Provider 在提交后注册并在卸载时移除，切换语言时重新基于默认语言合并，避免多 Provider 和旧语言字段互相污染。
- 修复 Calendar、DatePicker 渲染时原地修改调用方 Moment 实例的问题，改为克隆后设置 locale；修复 ImageCrop、AvatarUpload 等组件缓存模块级语言导致的多实例和运行时切换文案不一致问题。【master 同样存在】
- 补齐 LocaleProvider 的语言包字段和类型：新增 PerformanceTable 语言入口，补齐 en_GB、ja_JP 的 Cascader、Select、Upload、ImageCrop 及日文 Calendar 文案，要求自定义语言包与默认结构保持完整。【master 同样存在】
- 修正 Pro Modal 注入、ModalManager、Attachment、Lov、Upload、Select、Transfer、Tree 等公开类型，支持 Transfer 函数式 children，补充 `ref`、泛型和事件节点类型，避免 React 19 类型检查下的 `any`、错误透传和类型不一致。
- 移除 TableRow 对 `findDOMNode` 的回退，改用显式 DOM ref；清理旧 ContainerRender 工具，并更新 Tree、Menu 的 ref、事件节点和虚拟列表类型，适配 React 19。
- 将 RC 组件依赖从 `rc-motion`、`rc-virtual-list` 迁移到 `@rc-component/motion`、`@rc-component/virtual-list`；RC 编译仅处理 JSX，排除由 TypeScript 编译的 Dialog、Tree，并将 steps、switch、table、time-picker、tooltip、tree-select、menu、upload 的手写声明纳入 lib/es 产物，避免旧 JS/JSX 覆盖编译结果。【master 同样存在】
- 调整 Webpack 扩展名解析顺序：同名 `.jsx` 和 `.js` 并存时优先解析 `.jsx`，避免源码目录中残留的 `.js` 被误打入 dist。【master 同样存在】
- 将包版本更新为 `2.0.0-alpha.1`，同步锁文件；`npm run tsc` 恢复默认输出行为，仅检查类型时可运行 `npm run tsc -- --noEmit`。
- 补充 Pro Lov 后台查询失败路径、Transfer 自定义 children 与 Option children 的回归覆盖；修正 Lov 注入属性透传并完善相关公开类型，同时补充发布类型、RC 编译、ReactDOM 旧 API、Dialog 退场标记和 Source Map 的构建契约检查。
- 补充 React 19 独立测试工程的 DOM polyfill、公开 API 类型检查、locale/provider、LOV 失败路径和 Transfer children 回归用例；更新 MobX source gate 报告，components 套件由 58 项扩展至 88 项并通过。
- 新增新文档站 DemoEnvironment、DemoPreview、Documentation、Iframe 及 Button smoke 页面，补充基础库/Pro Provider、语言切换、Demo 预览和跨层弹窗验证；性能表示例 Mock 仅做格式整理。

## 2026-12-18

- 修复 React 19 下 Pro Table 浮层编辑器首次点击单元格未聚焦的问题。等待目标编辑器挂载后再聚焦，补充首次进入及 Enter、Shift+Enter 切行时复用和重建编辑器的回归用例。
- 补齐 Pro Dropdown 按需引入时缺失的基础 Button 样式依赖，修复 Dropdown.Button 的按钮组样式缺失问题。【master 同样存在】
- 修复 Pro PerformanceTable 可拖拽行与表格视口宽度不一致的问题。按视口宽度布局拖拽行，保留单元格组原宽和横向滚动范围，并避免 RTL 下重复偏移。【master 同样存在】
- 修复 Pro PerformanceTable 拖拽副本丢失换行、行高、边框及悬停样式的问题。【master 同样存在】
- 修复 Pro PerformanceTable 虚拟列表拖拽时重复补偿源行位移的问题，仅普通列表保留源行抬起后的布局补偿；补充普通和虚拟列表的拖拽布局、宽度及副本样式回归用例。
- 修复新文档站连续刷新示例时工具栏跳动、Tooltip 错位的问题。刷新时复用已加载的模块，仅重新挂载示例；补充连续刷新及英文组件页导航和重载检查。
- 修复 Windows 下盘符大小写不一致导致新文档站文档索引匹配失败的问题，统一 loader、Babel 排除规则和编译日志的路径判断。

## 2026-12-17

- 修复 React 19 自动批处理下 Collapse 绑定 DataSet 校验时多个面板展开状态互相覆盖的问题。将校验触发展开改为幂等操作并维护同步活动面板镜像，兼容受控、非受控及 accordion 模式；补充重复校验、禁用面板和受控场景回归用例。
- 修复 ImageCrop 非上传模式关闭后再次打开同一图片时裁剪源图未重新准备的问题。为图片加载副作用增加弹窗可见状态约束，并在隐藏弹窗时清理未完成的加载；补充确认、取消、重复打开及上传图片回归用例。
- 补齐 Avatar、ImageCrop 和 Upload 按需引入时缺失的 Popover、NumberField 和 Trigger 样式依赖，修复头像省略浮层、裁剪比例输入和上传文件浮层样式异常的问题。【master 同样存在】
- 收窄 Badge、Carousel、Slider 和 Switch 示例的共享样式作用域，使用组件路径限定 Demo 容器，避免组件页多个示例之间的样式污染，并在站点 README 补充约定。
- 重构新文档站 Demo 样式编译与加载：组件页按普通示例顺序集中加载样式，独立预览复用相同顺序，显式 iframe/across 示例保持样式隔离，并同步调整 Demo loader、类型声明和跨语言路径解析。
- 扩展新文档站静态验收，覆盖共享样式继承与顺序、普通预览和显式 iframe 隔离、Upload 浮层定位、Avatar 省略浮层交互及 Carousel 样式来源；修复静态检查脚本的顺序依赖和 ESLint 问题。

## 2026-12-17

- 修复 `mobx-react` 9 下 Pro Table 动态筛选条选定字段后打开比较符下拉时报错的问题。将高级筛选 DataSet 显式传给比较符过滤回调，保留原有比较符规则和行级动态字段解析，并补充回归用例。
- 修复 `mobx-react` 9 下 Pro Table 和 Pro PerformanceTable 的列筛选菜单打开时报错的问题。菜单在列筛选组件自身的渲染中构造，保留首次打开时才创建的行为；补充普通表、性能表 `columns` 配置及 JSX 分组列的显隐回归用例。
- 提取 Pro Table 和 Pro PerformanceTable 共用的下拉菜单样式，补齐单独按需引入 Pro PerformanceTable 时的列筛选菜单样式。【master 同样存在】
- 恢复新文档站示例的 Tooltip 主题配置，与旧站一致：表格单元格、输出字段、标签和按钮使用深色主题，选择项、校验和帮助提示等使用浅色主题。
- 新增破坏性变更迁移指南，记录 `mobx-react` 9 的类组件响应式读取限制，并提供显式传参与在组件自身渲染中构造菜单的迁移示例，供组件库维护者和应用开发者参考。

## 2026-12-16

- 修复 React 19 下 Pro TextField 多值标签在退场动画结束时短暂闪现的问题。Animate 在 CSS 退场结束时同步移除节点，补充 DataSet 绑定和非受控多值字段的回归用例。
- 修复 Pro Radio、CheckBox 的透明输入层遮挡自定义标签内容、导致标签内交互元素无法正常接收鼠标事件的问题。【master 同样存在】
- 补齐 Pro SelectBox 的 TextField 样式依赖及 Pro IntlField 的 Form 样式依赖，修复按需引入时搜索框和多语言编辑表单缺少样式的问题。【master 同样存在】
- 新站示例样式保留原始选择器，恢复 Portal 弹层的自定义样式；收窄 Card、Carousel、Collapse 等示例的样式范围，调整弹层示例布局和 CodeArea 跨 iframe 示例高度，并补充样式编译检查。
- 优化新站示例双列布局、API 表格及代码高亮，统一 iframe 示例的浏览器外框。本页目录按正文顺序排列，随滚动高亮并自动保持当前项可见；单页栏目不再显示空的上下篇导航。
- Breadcrumb 路由示例统一使用 React Router 6，更新 Pro Table 示例的路由导入及中英文路由推荐，移除新站旧版路由别名依赖。更新 Modal、ModalProvider 文档，说明通过 `useLocation` 传入位置后按 `pathname` 变化关闭弹窗的行为。
- 修复新站 Markdown 中带中文书名号标题的链接显示，补充 Icon 设计规范、Pro Table 拖拽渲染源码及渐进式展现案例链接。
- 优化新站开发缓存和监听：启用有界内存缓存，恢复文档及示例 loader 缓存，按文件追踪 Markdown 依赖并按变更刷新解析模块，减少重复目录扫描；开发环境关闭 source map，生成的文档索引跳过 Babel 转译。
- 新增新站开发进程、内存及编译事件日志和堆溢出识别，支持按需开启堆采样与文件监听追踪，补充排查说明，并修复相关脚本及样式的 lint 问题。

## 2026-12-14

- 修复 React 19 下悬停 Button 时 Dropdown 菜单不显示的问题，恢复 Input、Avatar、Progress、Slider 和折叠 Menu 菜单项的 Tooltip 定位。
- 修复 DatePicker、MonthPicker 和 WeekPicker 的日历面板定位问题。Tooltip 包裹 Popconfirm 或 Popover 时，外层提示对齐到实际触发元素。
- 补充 12 项弹层回归用例，覆盖悬停开关、聚焦提示、触发节点切换、嵌套弹层定位，以及原有 `ref` 和事件回调的保留。

## 2026-12-11

- 优化新站 Icon 图标目录的响应式排列和主题色悬停效果，移除列表圆点；恢复 Grid 栅格示例的背景和间距，修正 Select、Pro Tooltip 示例样式的作用范围及 Markdown 内嵌样式的收集。
- 新站正文恢复为窗口滚动，两侧目录仍可独立滚动。修复 Affix 示例滚动时不固定的问题，并补充 BackTop 回顶和 Anchor 跳转的浏览器回归检查。
- 跨 iframe 示例在挂载前向外层页面预加载组件样式和显式导入的 CSS/Less，修复 Pro Modal 弹窗内 Pro Table 缺少样式的问题。补充文档页、独立示例页及 Pro CodeArea 主题的浏览器回归检查。
- 修复 React 19 下 Pro Modal、抽屉及遮罩在 CSS 退场动画结束时短暂闪现的问题。动画类移除时同步提交隐藏状态，补充关闭、退场期间重开和自定义动画回调的回归用例。
- 新站开发服务默认关闭页面错误遮罩，错误仍输出到浏览器控制台；CI 构建前增加站点配置和文档检查，并校验 dumi 安装版本与锁文件一致。

## 2026-12-10

- 在仓库根目录运行 `npm install` 安装根依赖，再运行 `npm run install:site-new` 安装文档站依赖。dumi 和站点直接依赖改用 `^` 版本范围，站点继续维护独立锁文件。CI 使用同一个站点安装入口，旧站目录暂时保留。
- 将组件 Markdown 示例的挂载入口统一迁移到 React 的 `createRoot`，同步适配新站预览、Jest 和旧站解析，并修正部分示例的 ref、生命周期及弹窗挂载。
- 修复示例样式收集和双语说明链接，恢复图标目录及点击复制，补充文档编辑入口和上下篇导航。首页 `/` 默认显示英文，中文首页使用 `/index-cn`，保留 `/index-en` 兼容入口。

## 2026-12-08

- 新增基于 dumi 2.4.57 的中英文文档站，复用根项目的 React 19 和组件源码。兼容现有 API 文档、站内链接和 Markdown 示例，保留独立 iframe、跨层弹窗及 Mock 演示，无需搬迁组件文档或逐个改写旧示例。
- 根目录的 `npm start` 和 `npm run site` 默认使用新站。开发或构建前按文档站 README 安装根目录和站点依赖。静态产物及部署目录为 `_site-new`，CI 文档站任务指向新站。旧站 `site/` 暂时保留，待新站稳定后删除。
- 修复 PerformanceTable 在固定列状态未变化时重复更新、导致页面无响应的问题。iframe 上传移除 `findDOMNode` 回退，无可用宿主节点时沿用百分比尺寸；Pro Tooltip、配置、Grid 和内部 Tree 的纯类型改用显式类型导出，保留原有运行时导出。
- 补充文档链接、静态站点和开发自动刷新检查。开发服务在组件源码、样式、API 或 demo Markdown 变更后重新编译，编译成功后浏览器自动整页刷新。

## 2026-12-04

- 修复 Pro Modal 打开时因展开的属性中包含 `key` 而触发 React 19 警告的问题，保留弹窗标识及确定、取消回调行为。
- 补充 Select、Cascader 异步选项和 MobX 订阅清理的回归测试，验证切换记录、组件卸载或新请求取代旧请求后，过期结果不会写入选项。公开导出测试按名称比较，不再将导出顺序变化误报为接口变更。
- 在干净环境验证 React 19 下的 CommonJS、ES 和 UMD 发布产物。新增富文本只读预览的浏览器回归：CommonJS 和 ES 产物均可在服务端输出正文，浏览器通过 `hydrateRoot` 复用原节点，图片预览可正常开关，全程不执行编辑器包装器。

## 2026-12-04

- 修复 Pro Table 虚拟单元格的外部 ref 与测量回调不能同时生效、拖拽副本列边界与原行错位，以及树节点移回根层时误挂到无业务 ID 记录下的问题。
- 修复 PerformanceTable 虚拟行拖出可视区后副本消失、跨表拖到末尾时缺少占位空间的问题；拖入空表或取消拖动不会留下占位。Board 的未分组列不再与业务分组值 `_empty` 冲突。
- 在 React 19 下，Calendar、Dropdown、Cascader、TimePicker、Rate、Steps 等组件改用实际 DOM 节点处理定位、测量和滚动；Select 和 TreeSelect 卸载时不再调用旧 React DOM 接口。
- 修复 Slider 在拖动中卸载后仍保留文档监听、InputNumber 触屏长按松手后额外步进的问题。ImageCrop 非上传模式下，同一图片稍后传入 `onOk` 即可打开裁剪窗，导出后父组件重新渲染不会再次开窗。
- 修复基础 List 的公开类型引用 React 19 已移除的 `ReactText`，行键仍为 `string | number`。修复 `Form.Item` 包裹 `ItemGroup` 时默认标签帮助图标缺失的问题，保留普通字段的 `showHelp` 覆盖顺序。
- 补充 React 19 回归用例和浏览器示例，覆盖虚拟表格拖拽、Transfer 懒加载后的选中状态，以及富文本切换记录后的撤销历史和异步粘图隔离。中英文 README 和入门文档的挂载示例改用 `createRoot`。

## 2026-12-03

- 将 TSX 和库内 JSX 切换到 React 19 的自动 JSX 转换，同步调整 Jest 和 webpack 配置。ES 与 CommonJS 产物均使用 `react/jsx-runtime`，基础库和 Pro 的发布包不内置第二份 React 或 React DOM。
- 完成根工程的 React 19 类型适配，保留业务组件继承 `FormField`、`TriggerField<MyProps>` 的写法及 `Select` 实例的 `instanceof TriggerField` 判断。类型兼容提示：自定义 Select 重写 `renderInputPrompt` 时应返回 React 节点或 `null`；基础 `List.Item.renderCheckBox.element` 应返回 React 节点，而非原生 DOM。
- 修复 Pro Table、Board 和 PerformanceTable 通过 JSX 声明列时默认属性失效的问题，保留显式传入的 `false` 和 `0`。修复 PerformanceTable 隐藏或恢复分组列时修改只读 props、隐藏组内末列后表头合并报错的问题。
- 恢复 Timeline 节点的默认蓝色、Tabs 的默认计数配置、Collapse 面板箭头和 Steps 图标前缀；修复 Menu 将分隔线选为首个活动项、Pro Dropdown 的 `defaultVisible` 不生效，以及 AutoComplete 使用 `Set` 选项或打开菜单时异常的问题。
- 新增 React 19 的 Checkbox 交互示例及 Table、CodeArea、二维码和 Picture 组合示例。验证实际 npm 包的 ES、CommonJS 和 UMD 入口，并在独立 TypeScript 项目中验证上述组件的公开声明。

## 2026-12-02

- Pro Modal 在无 Provider 时为同时打开的弹窗复用一个 React root，有 Provider 时仍使用指定的 portal。修复首次打开后立即关闭非顶层或无遮罩弹窗时漏调 `afterClose`、数字 key 关闭失效，以及旧关闭计时器误关同 key 重开弹窗的问题。
- Pro Tooltip 单例等待首次挂载完成后按调用顺序处理显示和隐藏，保留可取消的延迟任务；修复鼠标快速进出浮层后提示不消失的问题。无 DOM 时调用 `show()`、`hide()` 均正常返回。
- `getReactNodeText` 在 React 提交后读取复合节点文本，成功或渲染失败时均清理临时容器。保留 `Promise<string>` 接口、`0` 返回空字符串及无 DOM 回退行为；Tabs 的 `onTabsChange` 仍返回完整页签标题。
- 在独立 React 19 工程中补充 Pro Modal、CodeArea 与 Tooltip 联动、Tabs 文本提取的回归用例和交互示例，将 C3a、C3b、C4 归入已完成工作。预览入口统一加载基础库和 Pro 样式，修复 Tabs、CodeArea 等示例缺少样式的问题，不改变使用方的样式引入方式。

## 2026-12-02

- 在 React 19 下，ResizeObserver 直接测量宿主节点，保留首次测量、尺寸变化通知及禁用或卸载时断开监听的行为，不新增 DOM 包装。Trigger 首次打开弹层后，点击触发器或弹层内部保持打开，点击外部才关闭。
- 调整 Typography、AutoComplete、Pro 字段和 Menu 的 ref 处理：保留原有聚焦能力和公开实例，替换或卸载时执行回调 ref 的清理函数并清空对象 ref。`Menu.Item` 的 ref 仍指向组件实例，虚拟行的 `attribute.ref` 与测量回调收到同一个 `li`。
- 基础 `Modal.confirm` 为每个弹窗创建独立的 React root。打开后立即调用 `destroy()` 不触发取消回调；已显示的弹窗在退出动画结束后卸载，修复关闭时闪现和退场期间重复点击触发回调的问题。
- Notification 和 Message 销毁后可立即重新打开，旧实例的延迟回调不会覆盖新实例；修复单条通知关闭时缺少退场动画的问题，保留 Message 返回的关闭函数及其 `.then` 和 `.promise` 接口。
- 在独立 React 19 工程中新增上述场景的回归用例和交互示例，并将 C0d、C0e、C1、C2 归入迁移计划的已完成工作。

## 2026-12-01

- 根工程从 React 16.14.0 切换到 React 和 React DOM 19.3.1，两者的 peer 依赖范围调整为 `^19.3.1`。同步升级根 `react-is` 至 19.3.1、React 和 React DOM 类型至 19.3.0；依赖旧 Enzyme 渲染器的测试保留在 React 16 环境中。
- 根工程将 `react-beautiful-dnd` 替换为 `@hello-pangea/dnd@18.0.1`，并将 `react-intersection-observer` 升级至 11.0.1。跨表拖拽继续使用 `choerodon-ui` 导出的 `DragDropContext`，保留 `customDragDropContenxt`、原有回调和自定义拖拽副本。
- 独立 React 19 工程的测试、类型检查和浏览器预览统一从根工程解析 React，移除临时依赖别名。新增跨表拖拽示例，覆盖取消与落行；CI 增加独立工程测试和预览构建，检查预览未打入第二份 React。全库类型适配和发布包验收仍按后续计划执行。

## 2026-12-01

- 在独立 React 19 工程中补充 DataSet Record 和 MobX `observer` 的回归用例及交互示例：元素和 Fragment 写入 Record 后保留原引用，不被转为 observable；普通嵌套数据仍可观察，修改后页面文字随之更新。
- 为独立工程的 DataSet 测试和预览指定 `react-is@19.3.1`，并同步 `@types/react-is@19.3.0`；根工程继续使用 React 16.14.0，不改变组件公共 API。
- 根依赖安装不再自动安装文档站工具。开发、构建或部署站点前需显式运行 `npm run install:legacy`；站点直接声明复制、无限滚动、国际化和文档标题依赖，客户端与服务端渲染不再依赖根目录中的副本。

## 2026-12-01

- 为 Animate 显式声明 `children` 类型，修复 Transfer 在 React 19 类型检查下传入列表项时报错的问题，不改变渲染或懒加载行为。
- 修复 Attachment 在 CommonJS 发布包中找不到内部 `warning` 模块的问题；重新编译后验证 Pro Table、PerformanceTable 和附件生命周期用例均可正常运行。
- 在独立 React 19 工程中补充富文本编辑态示例，直接验证 ES 和 CommonJS 发布入口：灯箱按点击位置打开重复图片，Esc 关闭后焦点返回编辑区；首次挂载前可同步注册 Quill 模块，服务端渲染 Viewer 可输出正文且不加载编辑器。
- 补充 React 16 和 19 的富文本数据回归：对无末尾换行的历史图文做局部编辑后，逐项核对 DataSet 保存和重载的全文 `ops[]`，并验证 Viewer 保留标题格式、换行和嵌图属性，清空后字段值为 `null`。

## 2026-11-30

- 将 Form 使用的 `hoist-non-react-statics@3.3.2` 和 Calendar 使用的 `prop-types@15.8.1` 声明为根包运行时依赖，不再依赖间接安装。修复内部 YearCalendar 的 `KeyCode` 导入路径，验证选择新年份时 `onSelect` 仅触发一次并返回所选年份对应的 Moment 对象。
- 移除 PerformanceTable 表头复选框不需要的生命周期兼容调用，保留全选、取消全选，以及外部更新 `selectedRowKeys` 时表头与各行的选中状态同步。
- 新增独立 React 19 交互示例和 React 16.14.0、19.3.1 共享回归用例，验证 Form 包装后的静态属性、Avatar.Group 折叠时空项和 Fragment 各占一个名额，以及 Typography 的 ref 替换与卸载清理。浏览器验证了容器收窄时文本省略、放宽后恢复全文。

## 2026-11-30

- RichText 编辑器和只读预览改用 `yet-another-react-lightbox@3.33.1`，不新增业务属性。重复或相对 URL 的图片按实际点击位置打开，保留缩放、首尾不循环和 Esc 关闭回焦，修复预览模式重复打开灯箱的问题。
- 将富文本编辑器升级至 `react-quill-new@3.8.3`、`quill@2.0.3` 和 `quill-delta@5.1.0`。仅在浏览器加载编辑器，保留首次挂载前同步调用 `RichText.Quill.register(...)` 的能力；独立 Viewer 和 HTML 只读预览可在服务端输出正文，无需加载 Quill。
- DataSet 继续保存全文 `ops[]`，清空时保存 `null`，历史图文无需迁移。修复同时更换记录与编辑配置时旧正文覆盖新值的问题；切换记录或字段时隔离撤销历史，并取消未完成的粘图、拖图，避免写入下一条记录。
- 回调兼容提示：旧版 `options.onChange` 实际只接收全文 `ops[]`，现接收 `(html, delta, source, editor)`，其中 `delta` 仅为本次增量。保存全文请使用顶层 `RichText.onChange` 的字段值，或读取 `editor.getContents().ops`。修复非受控编辑器通过 API 改回初值时漏发回调的问题。
- 根包的 React 和 ReactDOM 最低支持版本由 16.9.0 提高至 16.14.0；Webpack 4 使用方需按富文本文档配置转译和入口别名。新增独立 React 19 图文编辑、保存、重载与预览综合示例，并在 React 16.14.0 和 19.3.1 下补充回归测试。

## 2026-11-27

- 统一表格、Board、Tabs、Upload 和 Attachment 的拖拽入口。跨表拖拽可从 `choerodon-ui` 导入 `DragDropContext`，保留 `customDragDropContenxt` 和现有回调签名。独立 React 19 工程锁定 `@hello-pangea/dnd@18.0.1`；根项目仍使用 React 16.14.0 和 `react-beautiful-dnd@13.0.0`。
- 共享 ResizeObserver 改为直接监听真实 DOM 节点，移除 `findDOMNode`，不新增包裹元素；保留首次测量、尺寸变化通知及禁用或卸载时的清理行为。
- 修复 Pro Table 行拖拽时占位丢失、树形子节点移回根层后排序不准的问题；虚拟行自定义拖拽副本示例复用表格行，保留各列宽度和对齐方式。
- 修复 PerformanceTable 宽度未变化时重复更新、起拖时相邻行跳位及落行闪动的问题。跨表拖动期间源数据刷新后，副本仍按拖拽标识匹配记录；无业务键的虚拟行按实际行索引测量。
- 修复 Board 刷新后拖拽回调使用旧数据或配置、卡片测高未转发 `cardProps.onHeightChange` 的问题；看板示例支持首次将卡片拖入未分组列并拖回。
- 补充拖拽中英文 API 文档、示例及浏览器回归，在 React 16.14.0 和 19.3.1 下验证表格排序、跨表移动与取消、Board 跨列及 Tabs、Upload、Attachment 排序。

## 2026-11-26

- 在独立 React 19 工程中锁定 `react-intersection-observer@11.0.1`；根项目仍使用 React 16.14.0 和 `react-intersection-observer@8.34.0`。Picture 和文档站 Demo 改用具名 `InView`，保留首次进入视口时才加载的行为。
- Pro Table 虚拟行、单元格和表头保留首次不可见通知，以正确计算占位高度和列可见状态；修复无 `IntersectionObserver` 且配置 `defaultFallbackInView(true)` 时虚拟行挂载报错的问题。
- 基础 Transfer 移除 `react-lazy-load`，保留整行占位、默认提前 500px 加载及滚动后的勾选状态。修复可视行空白、清空搜索或将条目移回后内容不显示的问题。自定义防抖不再延迟首屏；不能提供 DOM ref 的自定义包装组件直接显示内容。

## 2026-11-26

- 将 TimePicker 面板输入框的字符串 ref 改为对象 ref，保留打开时的聚焦和全选行为。Result 改用参数默认值，省略 `status` 时仍显示 `info` 样式和图标。
- 将 RC Trigger、Popup、Align、Animate 和表格行的定位、动画及测量改为优先使用真实 DOM ref，支持 `forwardRef` 和 `memo(forwardRef)`，保留原有实例 ref 和动画回调。修复 React 19 下默认菜单波纹触发旧 DOM API 的问题。
- 保留 RC Form 校验失败时滚动到首个可见错误字段的行为，修复仅更换字段 ref 就可能影响其他字段值的问题。iframe 上传优先测量外层节点，PerformanceTable 列宽拖柄复用已有 DOM ref。
- 补充 React 16/19 回归用例和浏览器验收脚本。根项目仍使用 React 16.14.0，基础 Trigger 首次打开与完整 PerformanceTable 拖宽留待切根后在 React 19 下验收。

## 2026-11-25

- 将 CodeArea 的 `react-codemirror2` 从 5.1.0 升级至 9.0.1，保留 `codemirror@5.58.2`。将 `@types/codemirror` 从 0.0.72 升级至 5.60.15，并移至 `dependencies`，确保使用方能解析公开声明。
- 保留 `editorDidMount(editor, value, cb)` 的三个参数；显式引用旧 `IInstance` 的调用方需改用 `codemirror` 导出的 `Editor` 类型。
- 移除 CodeArea 失焦处理中的 `findDOMNode` 回退，修复卸载后延迟失焦仍触发 `onChange` 的问题。补充公开类型检查和真实编辑器回归用例，在 React 16.14.0 和 19.3.1 下验证输入、受控回写、快捷键与卸载行为。

## 2026-11-25

- 将二维码依赖 `qrcode.react` 从 1.0.1 升级至 4.2.0，沿用 `^` 版本范围，移除旧类型包 `@types/qrcode.react`。默认仍渲染 Canvas，`renderAs="svg"` 仍渲染 SVG；保留原有纠错级别和嵌图默认尺寸。
- 类型兼容提示：开启 `exactOptionalPropertyTypes` 时，仍可省略 `size` 等可选属性，但显式传入 `undefined`（如 `size={undefined}`）不再通过类型检查。

## 2026-11-25

- 将 Board 的 `react-virtualized` 从 9.18.5 升级至 9.22.6。`Column` 和 `KanbanColumn` 通过 `elementRef` 将滚动节点传给拖拽组件，不再使用 `findDOMNode`；保留原有公开属性、列尺寸和动态行高刷新行为。
- 新增 Board 浏览器回归用例，在 React 16.14.0 下验证空列与非空列的尺寸、100 条记录的首尾滚动，以及键盘跨列投放到空列。
- 为 `mini-store`、`rc-motion`、`rc-virtual-list` 恢复 `^` 版本范围，为 `react-slick`、`@types/react-slick` 恢复 `~`；`react-virtualized` 沿用 `~`。重新安装后，各包仍使用已验证的锁定版本。

## 2026-11-25

- 将 Carousel 的 `react-slick` 从 0.25.2 升级至 0.31.0，`@types/react-slick` 升级至 0.23.12，并重新生成文档站锁文件；根项目仍使用 React 16.14.0。
- 修复 Carousel 窄屏首次挂载未应用断点、从不同方向进入同一断点时显示张数不一致的问题；使用自定义圆点类名时保留默认样式，嵌套轮播的悬停切页互不干扰。
- 保留顶层和断点配置中的 `onSwipe`、`onLazyLoad` 回调；修复 `asNavFor` 联动目标进入 `'unslick'` 后源轮播切页报错的问题，目标恢复后可继续同步切页。

## 2026-11-24

- 将 `rc-virtual-list` 从 3.2.6 升级至 3.19.2，传递依赖 `rc-resize-observer` 从 1.0.0 升级至 1.4.3，保持 Tree 和 Menu 的公开属性不变。
- 修复非虚拟 Tree 按节点 key 或索引滚动时定位不准的问题，缩放容器内也能正确对齐并保留指定偏移。
- 虚拟 Menu 直接测量菜单项 DOM，保留原有实例 ref；将菜单行构造从 O(n²) 降为 O(n)，并修复横向菜单折叠指示项、测量占位项与业务项的 key 冲突。

## 2026-11-24

- 将 `rc-motion` 从 2.4.1 升级至 2.9.5，保持 Tree 公开属性不变。修复受控展开与收起快速切换时动画方向不正确，以及动画中替换树数据后旧节点重新出现的问题。
- 修复 React 19 `StrictMode` 下 Tree 动画提前结束的问题；仅焦点状态变化时，非虚拟列表不再重复渲染各行。

## 2026-11-24

- 将 `mini-store` 从 2.0.0 升级至 3.0.6，Menu 通过 `forwardRef` 获取子菜单实例，不再依赖 `getWrappedInstance()`，保持公开属性和实例方法不变。
- 补充 Menu 在 React 16 和 19 下的嵌套选中、键盘导航及 `scrollToKey` 回归测试；预览改用真实 Menu，验证 React 19 下的列表滚动和横向菜单溢出，并更新迁移计划中的 B3 验收结果。

## 2026-11-24

- 调整 Trigger 的 DOM ref，区分触发区域、弹层节点和对齐目标，保留子组件原有 ref，并修复重复定位时自定义样式被覆盖的问题。
- 调整 Pro 字段的焦点与对齐节点，保留 Lov 按钮模式的聚焦、失焦行为；复用共享 ref 合并逻辑，保留 Typography 在 React 16 下的清理行为，并支持 React 19 的回调 ref 清理。
- 区分 Menu 的滚动容器、测量节点和虚拟列表滚动句柄，保留菜单项原有 ref，并修复横向虚拟菜单误隐藏可见末项的问题。
- 补充 Trigger、Pro 字段和 Menu 的回归测试及菜单预览；在升级计划中明确 React 19 下的尺寸监听修复、旧版 ref 兼容代码清理及发布包 JSX 转换检查。

## 2026-11-23

- 代码中去除对 `rc-util` 的直接导入，并优化相关代码。

## 2026-11-20

- 补充 React 19 分阶段迁移计划，明确依赖升级顺序、根项目切换时机及各步骤的验收条件。
- 新增独立的 React 19.3.1 测试工程，支持全量、按组件目录或按文件运行用例，并配置 TypeScript 和 ESLint 检查；根项目仍使用 React 16.14.0。
- 新增按组件访问的浏览器预览页，可独立查看和操作 Avatar、Icon，验证真实组件、样式及字体资源。

## 2026-11-06

- 升级 MobX 至 6.16.1、mobx-react 至 9.2.2，新增 mobx-react-lite 依赖，同步依赖声明、锁文件及文档站解析配置。
- 完成 DataSet、Store 及 Pro 组件的 MobX 6 响应式初始化与 action/computed 适配，兼容继承、方法绑定及 React props/context 更新。
- 修复配置引用身份与 useDataSet 重建问题，完善表格异步配置、附件计数缓存及组件卸载清理，并避免排序修改原始数据。
- 补齐 Pro 入口默认配置初始化及 sideEffects 声明，防止打包优化移除必要配置。
- 补充 MobX 迁移、配置更新、缓存和生命周期等回归测试，增强行为断言、源码测试门禁与构建产物检查，并接入 CI。

## 2026-10-28

- 升级 TypeScript 至 `^5.9.3`、ESLint 至 8.57.1、typescript-eslint 至 8.x、Airbnb 配置至 19.x，并匹配 Jest、React Hooks lint 插件及依赖锁文件。
- 适配新版 TypeScript 的类型检查，修复上传、弹窗、数字输入、查询过滤、图片裁剪及按钮回调等类型报错，保持现有运行逻辑与公开 API。
- 调整 ESLint 配置以兼容新版解析器和装饰器字段，恢复 Promise 执行器返回值、静态正则及构造器返回值检查，仅为 Yallist 构造器保留文件级例外。
- 恢复未使用 catch 参数检查，移除 29 处未使用的异常参数绑定；等价调整 Promise 执行器与静态正则写法，保留原有异常处理和执行行为。

## 2026-10-27

- 升级 Babel 至 7.29.7、Gulp 至 5.0.1 及相关构建依赖，React/ReactDOM 更新至 16.14.0，为后续 React 19 迁移做准备；本次不升级 React 19。
- 调整 Babel 浏览器目标为现代浏览器并明确不再支持 Internet Explorer；保留经典 JSX runtime，并为 Webpack 4 文档站配置独立语法目标。
- 重构 Gulp 编译流的完成、错误传播、提前关闭与取消清理逻辑，改进 TypeScript、Less 和二进制资源处理，并增加发布入口完整性检查。
- 修复文档站构建错误未可靠返回失败状态的问题，区分 `start` 与 `build` 错误策略；统一启动/构建时颜色文件生成，并按 Node 14–24 大版本处理 OpenSSL 参数。
- 收紧项目依赖兜底解析，仅对顶层模块缺失执行回退，保留嵌套依赖及模块执行异常。
- 补充 AJV 8 开发依赖，修复新版 schema 校验工具错误解析到旧版 AJV 的依赖冲突，并同步根项目与文档站锁文件。
- 修复 Tabs 初始化时 Ink Bar 回调的暂时性死区异常，补充启用计数场景的回归测试。
- 重命名 shared 全局对象的模块内变量，避免 Jest 25 包装参数冲突，对外默认导出保持不变。
- 补充 Gulp、依赖解析、站点构建与启动脚本的回归检查；更新构建语法、产物及 React 16.14 相关验证。

## 2026-10-26

- 将根目录发布构建升级至 Webpack 5，并更新相关 loader、CSS 提取与压缩配置。
- 将 BiSheng 文档站及 Webpack 4 依赖迁移到`site/legacy-build` 独立工具树，保留站点启动与 SSR 构建入口。
- 增加 Less 串行渲染队列，降低并发构建下 CSS 类名偶发丢失的风险，并保留 source map。
- 调整样式`sideEffects` 声明，避免打包时误删组件样式。
- 增加构建产物、安装流程与 legacy 依赖解析的回归检查。
- 兼容 Node 至 24.x，并优化 package.json 中 mobx react 依赖版本。
- 将 CircleCI Node 环境切换至 Node 18，并隔离旧 Node 版本依赖缓存。
