# React 19 单元测试框架升级与测试收拢计划

> 适用分支为 `react-19-feature`
> 目标框架为 Jest + React Testing Library（RTL）
> React 19 测试迁移已完成。对照代码复核的进度见第 10 节。
> 最后评估日期为 2026-12-24

## 1. 目标与边界

### 1.1 目标

- 让仓库的组件单元测试在 React 19.x 下由统一的 Jest + RTL 运行。
- 将组件级测试放在对应组件的 `__tests__` 目录，将跨组件、运行时、发布产物和公共契约测试放在根目录 `tests`。
- 把 `tests-react19` 中仍有价值的回归测试迁移到对应组件或 `tests`。迁移和稳定观察期间保留该目录，不再由 CI 或正式测试入口运行，稳定后由仓库维护者手动删除整个目录。
- 用用户可观察的 DOM、可访问性角色、文本和事件结果表达测试意图，移除对 Enzyme wrapper、实例、生命周期和内部组件树的依赖。
- 保留现有功能覆盖、快照价值和 React 16 基线信息，避免“迁移后全绿但覆盖下降”。
- 让每一批迁移都可以单独运行、验收、提交和恢复。

### 1.2 本次执行边界

- 测试实现和工具链变更已按阶段记录在下文。`tests-react19` 仍由维护者在稳定观察期结束后删除，本次没有删除该目录，也没有迁移其中非单测文件。
- 不因为迁移方便而改变组件公开 API、业务行为或产品构建产物。
- 不把文档 demo 快照、Node 合同测试、发布产物检查和浏览器预览构建混成同一种测试。它们共用 Jest 生态，但运行环境和验收标准不同。

### 1.3 已确认的执行范围

- 已授权直接升级测试工具版本。根 Jest、babel-jest 和 jest-environment-jsdom 已升级至 30.5.2，RTL 为 16.3.3，`jest-dom` 为 6.9.1，`user-event` 为 14.6.15。
- React 16 基线和 `test-react16` 链路已在迁移到位、React 19 回归覆盖验证通过后退役。
- `tests-react19` 中的有效单测迁入正式目录后，临时目录继续保留一段稳定观察期。AI 不负责删除该目录，也不迁移或归档其中其他文件。
- 稳定观察期内，CI、正式测试脚本和 Jest 配置不再运行或依赖 `tests-react19`。维护者确认稳定后自行删除整个目录。计划中的验收不以该目录已删除为条件。

## 2. 迁移前状态评估与最终状态索引

本节的数量、工具链和依赖关系描述的是迁移开始时的仓库基线。当前状态见第 9、10 节及[逐套件状态矩阵](../tests/test-migration-status.json)。矩阵记录 240 个曾隔离的 React 16 套件和 51 个 `tests-react19` 套件，291 条均为 `verified`。第 10 节另外核对矩阵外的旧测试入口。

### 2.1 仓库结构和运行入口

| 区域 | 当前作用 | 当前运行方式 | 迁移去向 |
| --- | --- | --- | --- |
| `components/**/__tests__` | 基础组件和 demo 测试 | 根 Jest `.jest.js`，`*.test.js` | 保留目录，逐个改为 RTL |
| `components-pro/**/__tests__` | Pro 组件测试 | 根 Jest，部分由 MobX 源码脚本分批执行 | 保留目录，逐个改为 RTL |
| `components-dataset/**/__tests__` | DataSet、Record 等数据层测试 | 根 Jest、MobX 源码门禁 | 保留目录，DOM 测试用 RTL，纯数据测试保持 Jest |
| `components-shared/**` | 共享运行时和工具 | 根 Jest 或被组件测试引用 | 纯逻辑测试留在原处，渲染测试归 `tests` 或所属组件 |
| `tests` | 跨组件、入口、运行时、Node、公共辅助和 mock | 根 Jest `.jest.js`、`.jest.node.js`、`.jest.mobx*.js` | 保留，公共 RTL render/helper 集中在这里 |
| `tests-react19/cases` | React 19 临时回归测试 | 独立 Jest 29 + SWC | 按组件迁入 `components/**/__tests__`，跨组件/runtime 迁入 `tests` |
| `tests-react19/shared/rich-text` | 临时 rich-text 测试 | 独立 Jest 配置 | 迁入 `components-pro/rich-text/__tests__` 或 `tests` |
| `tests-react19` 中非单测文件 | 临时预览、构建和辅助文件 | 仅临时目录内部使用 | 不迁移、不归档、不修改；稳定后随整个目录由维护者删除 |

### 2.2 数量和配置基线

以下数字来自迁移开始时的工作区扫描，用作历史基线。

- 根目录 Jest 入口是 `npm test`，配置为 `.jest.js`，默认 `roots` 包含 `components`、`components-pro`、`components-dataset`、`components-shared`、`tests`，明确忽略 `tests-react19`。
- 根配置使用 Jest 25 系列（实际安装版本为 25.5.4），Babel/Jest 预处理器为 `tools/jest/codePreprocessor`，默认环境为 jsdom。
- 根配置已有 `@testing-library/react` 16.3.3 和 `@testing-library/dom` 10.4.2，但没有把 RTL 作为完整的统一测试基座。当前未发现根 `package.json` 中的 `@testing-library/jest-dom`、`@testing-library/user-event`，需在实施阶段决定并锁定版本。
- `react`、`react-dom` 的 peer 版本和开发依赖均为 19.3.1 附近，当前分支目标是 React 19.x。
- `components`、`components-pro`、`components-dataset`、`components-shared`、`tests` 中共扫描到 290 个 `*.test.*` 测试源文件，其中基础组件 131 个、Pro 组件 129 个、Dataset 22 个、根目录 `tests` 8 个，`components-shared` 当前没有匹配文件。组件测试分布在约 58 个基础组件 `__tests__` 目录、42 个 Pro `__tests__` 目录和 6 个 Dataset `__tests__` 目录。
- 当前根目录已有约 240 个测试套件登记在 `tests/legacy-renderer.json`，其中 153 个归入 `enzyme`，86 个使用 `sharedEnzymeHelper`，1 个标记为 `removedReactDOM`。该清单被 Jest 配置和 React 16/MobX 门禁脚本直接读取。
- 根目录直接使用 RTL 的测试目前很少，主要是 `components/image-crop`、`components/steps`、`components/dropdown`、`components/collapse`、`tests/component-props-compat` 等，说明迁移应先沉淀公共写法再批量推进。
- `tests-react19/cases` 和 `tests-react19/shared/rich-text` 有 50 个被独立 Jest 配置收集的测试文件，`tests-react19/legacy/rich-text/editor.test.jsx` 另有 1 个未包含在该配置 roots 中的历史套件。目录自己的 `package.json` 使用 Jest 29.7、`@swc/jest` 0.2.39 和 `jest-environment-jsdom` 29.7，配置使用 React automatic runtime 和自定义 `shared/render.ts`。类型 fixture、预览、构建和其他辅助文件不属于本次单测迁移范围，保持原样留在临时目录。
- `tests-react19/jest.config.cjs` 的根只包含 `cases` 和 `shared/rich-text`，它不是根 Jest 的附加测试目录。临时测试要迁入根 Jest 的匹配、setup、transform、mock 和 coverage 规则，临时配置之后不再由 CI 调用。

### 2.3 迁移前关键依赖关系

1. `.jest.js` 通过 `legacy-renderer` 生成 `testPathIgnorePatterns`，默认根测试会排除 240 个 React 16 基线套件。迁移中的单个套件须通过迁移专用 Jest 配置或路径运行入口覆盖该排除规则，确认测试确实在 React 19 下执行。
2. `scripts/test-react16.js` 通过固定提交 `8c8edfc0ad1d40c66fb253df06bd2f5d91fc5dc5` 和独立 worktree 运行这些套件，不能在迁移初期直接删掉。
3. `scripts/test-mobx-source.js` 使用 `tests/mobx-source-manifest.json` 和 `legacy-renderer`，按 aliases、dataset、components、cold stages 运行源码门禁。
4. `scripts/travis-script.sh` 的 `test:dom` 当前会独立安装并运行 `tests-react19` 测试及 preview build。迁移后要移除这些临时目录执行步骤，让正式根测试命令覆盖迁入的测试，并确认 CI 仍运行相应门禁。
5. `tests/setup.js` 与 `tests-react19/setup-dom.cjs` 都负责 configure、ResizeObserver、动画帧、canvas 和浏览器 API。迁移时应合并能力，避免两个 setup 的顺序造成隐式差异。
6. `tests/shared/demoTest.js`、`focusTest.js`、`mountTest.js`、`triggerPopTest.js` 依赖 Enzyme。它们是迁移公共基础设施的优先对象，不能只批量替换 import。

### 2.4 迁移前主要问题和风险

- Enzyme API 与 React 19 渲染模型不兼容。`mount`、`shallow`、`render`、`.find()`、`.at()`、`.simulate()`、`.instance()`、`.setProps()`、`.state()`、`.update()` 和 wrapper 快照都需要按测试意图重写。
- 旧测试大量依赖内部实现。直接把 wrapper 查询改成 DOM 查询容易造成脆弱测试，应先确定用户行为、公共 props、回调和最终 DOM 契约。
- 旧快照可能捕捉 Enzyme 的组件树或静态 HTML。快照必须逐个判定保留、缩小为关键 DOM 断言，或删除无价值快照，不能用一次 `-u` 批量覆盖差异。
- React 19 对 `act`、异步更新、createRoot、ref、portal、StrictMode、事件委托和 effect 时序的要求不同。应统一由 RTL 的 `render`、`act`、`waitFor`、`findBy*` 和 `userEvent` 驱动，避免手动同步 React 更新。
- `tests-react19` 中的有效单测包含组件、Node 和跨包测试。只迁移测试套件，非测试文件保持原样留在临时目录。
- 根测试目前使用 Jest 25，临时目录使用 Jest 29。已确认执行时直接升级根测试工具链，选择兼容 React 19、RTL、当前 Babel/TypeScript 代码和 CI Node 版本的稳定版本。先用 smoke suite 验证配置，再开始批量迁移，不保留业务测试中的 React 16/19 双运行时分支。
- 现有 `tests/legacy-renderer.json` 的 React 16 基线功能可能与“只支持 React 19”目标冲突。必须等所有迁移批次完成且 React 19 全量回归、覆盖比较和 CI 验收通过后，才退役该链路，并在删除前留存历史基线说明。

## 3. 目标架构

### 3.1 目录约定

```text
components/<component>/__tests__/*.test.{js,jsx,ts,tsx}       # 组件公开行为、交互、DOM 和组件专属回归
components-pro/<component>/__tests__/*.test.{js,jsx,ts,tsx}   # Pro 组件专属行为
components-dataset/<module>/__tests__/*.test.{js,ts}          # 纯数据逻辑或组件专属数据行为
tests/{integration,runtime,mobx,published}/                   # 跨组件、运行时、MobX 和发布合同
tests/helpers/                                               # RTL、demo、日期和请求工具
tests/setup/                                                 # jsdom 与 Jest matcher 初始化
```

归属规则如下。

- 测试直接验证一个组件的 props、交互、可访问性、DOM 或组件专属回归时放到该组件的 `__tests__`。
- 测试同时验证两个以上包的公开入口、React/MobX 集成、别名、发布产物或构建合同，放到 `tests`。
- 纯函数、DataSet/Record 等不需要 DOM 的测试继续使用 Jest，放到所属包，不能为了“统一 RTL”强行渲染。
- demo 渲染测试仍可放在组件 `__tests__`。公共 runner 默认用 React 静态渲染和 DOM 快照保留原有文档示例契约，需要 portal 的示例明确使用 RTL 挂载。交互、回调和副作用由 RTL 行为测试覆盖。
- `tests-react19` 中的非测试文件和预览工具不归类为单元测试，本次迁移不修改它们。稳定观察期结束后由维护者统一删除临时目录。

### 3.2 统一测试基座

组件 DOM 测试共用 `tests/helpers/test-utils` 入口。以下约定适用于编写和审核用例。

- 从 `@testing-library/react` 导出 `render`，按需要包裹 `ConfigProvider`、Dataset configure、MobX provider 和 portal 容器。
- 导出 `screen`、`within`、`waitFor`、`fireEvent`，引入 `@testing-library/user-event` 后按异步交互优先使用 user-event。
- 在 setup 中引入 `@testing-library/jest-dom`，统一 ResizeObserver、requestAnimationFrame、scrollTo、matchMedia、canvas、IntersectionObserver、MutationObserver、`getBoundingClientRect` 和 portal 清理策略。
- 所有异步断言使用 `await`，定时器测试明确区分 fake timers 和真实 timers，并在每个测试结束恢复 timers、DOM、mock、日期和全局对象。
- 测试默认使用语义查询优先级，依次考虑角色和名称、标签、文本、显示值、测试 id。只有第三方库、几何布局或重复无语义节点才使用稳定 class 或 `data-testid`，并记录原因。
- 不再依赖组件实例、私有 state、Enzyme wrapper 树和 `ReactDOM.render`。需要验证 ref 时通过真实 DOM ref 或公开 imperative API 验证，需要验证内部纯函数时直接测试纯函数。

### 3.3 统一运行入口

当前正式入口和脚本如下。

```text
npm test                                  # React 19 根 Jest，覆盖组件和 tests
npm test -- --target=node                 # Node 环境合同
npm test -- --target=mobx                 # MobX Jest 合同
npm run test:mobx-source                  # MobX 源码分阶段门禁
npm test -- --scope=components/button     # 精确运行组件用例
npm test -- --coverage                    # 根 Jest coverage
npm run test-all                          # scripts/test-all.sh 完整门禁
```

可通过 `--scope` 运行 `components`、`components-pro`、`components-dataset`、`components-shared`，或指定其中一个组件目录。`--target=lib|es|dist` 验证构建产物，完整示例见[单元测试维护指南](../tests/README.md)。

根 Jest 当前通过 `testMatch` 收集 `*.test.js`、`*.test.jsx`、`*.test.ts` 和 `*.test.tsx`，Node 合同由 `.jest.node.js` 独立配置运行 `*.node.test.js`。

## 4. 分阶段执行计划

每个阶段都必须先更新本文件的状态表，执行后记录提交号、命令、结果和阻塞项。`[x]` 只表示该项已验收，不表示仅写过代码。

### Phase 0 建立可重复基线

当前状态为 `[x]`，主要测试命令、历史失败和 coverage 基线已记录。

- [x] 记录 Node/npm、React/react-dom、根 Jest、jsdom、RTL 和 Testing Library DOM 版本。最终 TypeScript 检查结果记录在 Phase 7。
- [x] 扫描根组件、Pro、Dataset、`tests`、`tests-react19` 和非测试文件数量，初始计数保存在本节。
- [x] 运行根 Jest、Node Jest 和 MobX source gate，记录通过、失败、跳过和未发现套件。
- [x] 使用固定提交的独立检出和依赖执行 240 个 React 16 基线路径。
- [x] 单独运行 `npm --prefix tests-react19 test -- --runInBand`，记录 49/50 suites、259/263 tests 通过，以及 trigger-field 4 条 rejection 失败。
- [x] 检查 `tests-react19/legacy/rich-text/editor.test.jsx` 中仍适用于 React 19 的合同并加入迁移矩阵。
- [x] 保存 coverage 数值和逐套件结果，留待 Phase 7 对齐源码范围比较。

完成门槛：基线命令和失败清单可由另一位执行者复现，所有后续差异都能归因。

执行记录（2026-12-23）

- 环境为 Node `20.19.6`、npm `10.8.2`、React/ReactDOM `19.3.1`、根 Jest `25.5.4`、jsdom `16.7.0`、RTL `16.3.3` 和 Testing Library DOM `10.4.2`。
- `npm test -- --runInBand --ci` 通过，46 suites、680 tests、5 snapshots。Jest 输出 React 旧生命周期和 DataSet validation 警告。
- `npm run test-node -- --runInBand --ci` 通过，1 suite、1 test。
- `npm run test:mobx-source` 通过，aliases 16/16、dataset 479/479、components 88/88。两个冷启动 stage 各仅运行 1 条指定测试，其余测试被 `testNamePattern` 有意跳过。
- `npm --prefix tests-react19 test -- --runInBand` 失败，49/50 suites、259/263 tests 通过。`cases/components/trigger-field/fields.test.jsx` 中 4 个后台 LOV 请求错误传播用例抛出未处理的 `fixture-rows` rejection。其他 console warning 主要为旧生命周期、quill 和 act 警告，记录在基线输出中。
- 固定提交 `8c8edfc0ad1d40c66fb253df06bd2f5d91fc5dc5` 的独立归档以 React 16.14.0 和 Jest 25.5.4 执行 240 个旧路径。118 套件通过、121 套件失败、1 套件跳过，1,090 条通过、676 条失败、3 条跳过。565 个快照失败，已见到的其他历史失败包括缺少 `IntersectionObserver`、计时器循环和业务断言差异。
- 历史 coverage 为语句 47.77%、分支 38.29%、函数 49.51%、行 48.54%。该数据来自有失败的历史运行，最终验收逐套件核对行为，并在共同源码范围内比较覆盖。逐套件结果保存在 `../tests/test-migration-status.json`，本地原始结果及按文件统计分别在 `.jest-cache/react16-baseline/baseline-results.json` 和 `.jest-cache/react16-baseline/coverage-migration-baseline/coverage-summary.json`。
- 本地 npm registry 的默认缓存目录报 EPERM。后续包元数据查询已改用项目内 `.npm-cache` 和 npmjs registry。

### Phase 1 锁定工具链和测试约定

当前状态为 `[x]`

- [x] 升级根 Jest、babel-jest、jest-environment-jsdom、Jest 类型和 ESLint Jest 插件，更新根 `package.json` 和 lockfile。
- [x] 用 smoke suite 验证 React StrictMode、portal、异步用户事件、fake timers、TypeScript/JSX、CSS module mock 和 unmount cleanup。
- [x] 锁定 `@testing-library/jest-dom` 和 `@testing-library/user-event` 并更新 lockfile。
- [x] 新建 `tests/setup/jest-dom.js` 和 `tests/helpers/test-utils.js`。`jest-dom` 放在 `setupFilesAfterEnv`，Node 环境显式关闭该 setup。
- [x] 在本计划第 5 节确立 RTL 查询、事件、异步、timer、portal、快照和清理规范。
- [x] 根 Jest、MobX Jest、Node Jest 和 smoke suite 均在升级后的基座运行通过。现有 React 19 组件/portal/MobX suite 通过回归。

执行记录（2026-12-23）

- 根 Jest、babel-jest、jest-environment-jsdom 为 `30.5.2`，`@types/jest` 为 `30.0.0`，RTL 为 `16.3.3`，`@testing-library/jest-dom` 为 `6.9.1`，`@testing-library/user-event` 为 `14.6.15`。
- `.jest.js` 改用 Jest 30 支持的 `testMatch`，显式设置 jsdom URL。`tools/jest/codePreprocessor.js` 兼容 Jest 30 cache key 参数。Node 配置不加载 DOM matchers。
- 升级过程中的首次完整根 Jest 回归通过 52 suites、709 tests、27 snapshots，已包含迁移 smoke suite 以及 Avatar、Badge、Alert 迁移套件。Phase 9 删除临时 smoke suite 后的最终结果见下方复核记录。
- MobX Jest 通过 2 suites、15 tests。MobX source gate 的 aliases、dataset、components 和两个 cold stage 均通过，cold stage 按设计各验证 1 个目标测试。
- Jest 30 更新了 137 个 snapshot header。5 个序列化快照反映 Jest 30 对数组和对象的格式更新。notification placement 的空 computed style 在 Jest 30 jsdom 下为 `auto`，相应预期已调整。
- smoke suite、Avatar 和 Badge 单独回归通过，共 3 suites、7 tests。随后 demo helper 批次通过 6 suites、29 tests、22 snapshots。
- Jest 30 的 Markdown transformer 兼容由 demo suite 首次暴露，`tools/jest/demoPreprocessor.js` 已适配并验证。

完成门槛：新基座可独立运行，根测试不依赖 `tests-react19` 的 setup 或 `node_modules`。

### Phase 2 迁移公共辅助和低风险基础组件

当前状态为 `[x]`，共享辅助已完成，低风险组件按批次验收。

- [x] `tests/shared/demoTest.js` 默认以 `renderToStaticMarkup` 转为 DOM fragment 快照，延续原 Enzyme 静态渲染契约。Pro Modal 的 `embedded` 和 ModalProvider 的 `basic` 显式使用 RTL 挂载并截取 portal。首批十个基础组件 demo 保留 RTL 挂载方式，以保留已验收的样式和挂载状态。请求在每条示例中离线模拟，仓库已有 fixture 优先，未命中使用空列表响应，测试结束还原 XMLHttpRequest。
- [x] `mountTest.js`、`focusTest.js`、`triggerPopTest.js` 统一使用 RTL，分别覆盖重渲染及卸载、经公开 ref 调用 focus/blur，以及实际 DOM 触发弹层的行为。
- [x] 迁移低耦合基础组件及其行为、demo 测试。最终旧套件状态见迁移矩阵。
- [x] 迁移测试不再依赖 Enzyme，快照和 DOM 断言按行为逐批检查，并通过定向及全量 Jest 回归。
- [x] 在 `../tests/test-migration-status.json` 登记旧套件和临时套件的迁移目标、验证状态和可获得的 React 16 / React 19 断言计数。

执行记录（批次 `phase-2A-avatar-badge-alert-demo-mountTest`）

- [x] `components/avatar/__tests__/Avatar.test.js` 改为 RTL，保留文本渲染、图片错误 fallback 和 `onError` 自定义处理场景。移除 instance、state 和 wrapper 操作。
- [x] `components/badge/__tests__/index.test.js` 改为 RTL，保留 dot/overflow 和 zero 隐藏场景。
- [x] `components/alert`、`components/avatar`、`components/badge` 的 demo suites 转入 React 19 根 Jest。22 个快照反映 Fragment 边界、运行时 context 属性和动画初始类，审查差异后更新。
- [x] `components-pro/modal-container/__tests__/index.test.js` 验证 RTL 版 mount helper，通过 1 suite、1 test。
- [x] `components/card/__tests__/index.test.js` 改为 RTL，保留 loading padding、标题/extra/body、tab change 和非数组 actions 场景，并通过 `tabsProps.tabBarExtraContent` 验证公开配置，补回 mount/unmount 合同。
- [x] 相关文件从 active React 19 隔离列表移出并登记到 `react19Migrated`。`tests/legacy-renderer.js` 同时保留 `baselineFiles`，最终退役前仍可在固定 React 16 checkout 运行已迁移路径。
- [x] `components-pro/modal-container/__tests__/index.test.js` 的 mount helper 独立回归通过 1 suite、1 test。
- [x] 低风险 demo 批次包括 breadcrumb、divider、grid、layout、spin、steps、tag，目标回归通过 7 suites、49 tests、2 skipped、49 snapshots。
- [x] `../tests/test-migration-status.json` 已生成，包含 240 个旧链路 suite 和 51 个临时 suite。当前旧链路中 15 个 verified、225 个 todo。
- [x] 两批合并回归通过 14 suites、79 tests、2 skipped、71 snapshots。
- [x] 新增 `MediaQueryListEvent` jsdom setup shim，以支持 Layout responsive demo。该浏览器事件构造器此前在 root jsdom 环境不可用。
- [x] 完整根 Jest 通过 60 suites、759 tests、2 skipped、76 snapshots。
- [x] `npm run tsc -- --noEmit --pretty false` 通过。smoke 用例增加 CSS module 类型声明，并显式导入 jest-dom matcher 类型。
- [x] 当前迁移测试和核心 helper 文件通过定向 ESLint。
- [x] Card、BackTop 行为迁移已回归通过，合并 helper smoke 3 suites、8 tests。
- [x] Node Jest 1 suite、1 test，MobX Jest 2 suites、15 tests，TypeScript 检查均通过。
- [x] `components/card/__tests__/index.test.js` 的旧 props introspection 测试发现 `tabProps` 不属于 Card API。迁移保留用户可见 Tab 变化合同，并通过 `tabsProps.tabBarExtraContent` 验证公开配置。
- [x] `components/back-top/__tests__/index.test.js` 改为使用真实 target scrollTop 与 RTL click 事件验证向上滚动及回调，避免调用组件私有 `handleScroll`。
- [x] 完成 Phase 2 组件迁移和根测试验收。最终退役后全量结果记录在 Phase 7。

执行记录（批次 `phase-2-demo-static-and-basic-rtl`）

- [x] 解除 88 个旧套件的隔离，累计 104 / 240 个通过定向验证，剩余 136 个。51 个临时测试落点仍全部通过并独立记账。
- [x] 70 个 demo 套件通过 `--ci` 定向回归，547 个测试及 547 个快照通过，无跳过。另启用原先整套跳过的 ModalProvider demo，RTL 挂载通过 1 条快照测试。
- [x] 修正 Pro EmailField、Select、Pagination、Skeleton 的 demo 路径。Pagination、Skeleton 原先重复运行别的组件，更新后覆盖自身示例。List 滚动加载恢复执行。其文档站依赖 `react-infinite-scroller` 的 React peer 声明截至 18，Jest 仅在 List demo 中模拟其默认外层元素，以继续验证 List 的静态输出并兼容 CI 严格安装。该快照不覆盖第三方滚动行为。
- [x] 基础组件 Breadcrumb、Grid、Icon、Layout、Spin、Tag、Skeleton 和 Statistic 改为真实 DOM 断言和审查后的快照。倒计时由固定时钟推进，验证过期回调只触发一次。Button 用例后续完成定向回归并进入全量验收。
- [x] Pro CheckBox、EmailField、Password、Radio、Switch 行为回归通过 5 suites、26 tests。Password 和 Radio 原快照由字段值、可见状态和事件合同替代。MonthPicker、InputNumber、Switch、TreeSelect 的旧焦点套件沿用已改的 RTL helper，分别保留在组件目录。
- [x] 使用正式根配置运行包含迁移套件的全量回归。迁移状态矩阵中已无 `todo` 项。

执行记录（批次 `phase-2-basic-and-portal-contracts`）

- [x] 追加验证 Button、List、Carousel、Progress、WeekPicker、Transfer Search、TimePicker、Input Search、Checkbox、Radio、Popover、Pro IntlList、Pro 入口、`useComputed` 及 ModalProvider 的 16 个旧套件，已解除隔离。Popover 删除重复的同一张快照。ModalProvider 验证实际 portal、取消和确认链路。
- [x] Node 测试通过 3 suites、4 tests，`npm run tsc -- --noEmit --pretty false` 通过。按 Travis 的 `--strict-peer-deps` 重新解析 lockfile，补齐所需的 `acorn`，严格 `npm ci --dry-run` 通过。
- [x] 根合并回归定位到 7 个首批 demo 套件共 31 个快照差异。原因是首批已验收的快照覆盖 RTL 挂载状态。修正为显式 RTL，保留之前的快照契约。其余 188 个套件在该次回归通过。

完成门槛：公共 helper 不再引入 Enzyme，首批组件在 React 19 下通过，失败不依赖全仓库状态。

### Phase 3 迁移交互和异步复杂度较高的基础组件

当前状态为 `[x]`

执行记录（批次 `phase-3-base-interaction-contracts`）

- [x] 继续启用 Slider、Rate、Form、AutoComplete、Table 排序不可变性和 Pro Progress，旧套件累计 126 个通过定向验证，114 个待验收。表格通过渲染后的行键验证三层排序，并保留冻结输入与引用断言。
- [x] Form 用 React 19 的函数 ref 转发和卸载回调替换旧版本的警告断言。Rate 保留已有的显式 focus 和 autoFocus 用例。另行试验发现 Rate 的底层 `blur()` 仍调用 `focus()`，在本批未改动该生产逻辑。
- [x] 基础 DatePicker 的 other 套件、DropdownButton、Pro Tree、Pagination、Board CardCommand、Currency、Field 和两个 Dataset 套件通过定向回归，累计 137 个旧套件解除隔离。
- [x] 追加验证基础 Modal 及 Pro Button、Skeleton、TextArea、Modal、CodeArea、Dropdown，累计 144 个旧套件解除隔离，96 个待验收。用独立 portal 容器验证 Modal 的内容归属。Pro Button 分别验证默认标签、显式开启两汉字间距以及有图标时的原标签。
- [x] 包含上述 144 个旧套件的根 Jest 回归通过，235 套件、1,867 条通过、2 条原有跳过、679 张快照通过，未重现上次的 worker 退出警告。
- [x] Pro 日期选择器家族 8 套件，以及 NumberField、SelectBox、Checkbox.Group 和 Radio.Group 通过定向回归，累计 156 个旧套件解除隔离。日期测试验证键盘高亮、提交和弹层关闭，保留零尺寸与脱离 DOM 的可见性监控合同。NumberField 的旧 wrapper 快照由格式、步进、限值、键盘和 DataSet 断言替代。后续根全量回归通过，过程中的异步 `act` 警告已按测试结果处理。
- [x] ColorPicker 的 9 个旧套件通过定向回归，累计 165 个旧套件解除隔离。保留 Alpha/HEX 草稿、渐变、真实 portal 焦点、拖拽和取消监听的覆盖。预设断言按当前色板校准，重复颜色在两个内置色板均可显示选中，最近使用色板仍不显示选中。删除由颜色及回调断言替代的旧 wrapper 快照，4 张渐变面板顺序快照仅更新数组格式。
- [x] 包含上述 165 个旧套件的根 Jest 回归通过，256 套件、2,138 条通过、2 条原有跳过、683 张快照通过。
- [x] 后续启用 Affix、Anchor、Popconfirm、Pro Form、TextArea、CodeArea、共享 MobX 合同及 Pro Table 的分组、编辑器、查询订阅和虚拟滚动套件，累计 182 个旧套件解除隔离，58 个待验收。Affix 通过真实滚动和最终固定样式验证，Table 通过真实滚动、DOM 行窗口及卸载后的订阅状态验证。
- [x] 基础 Input 套件通过 12 条。用输入长度、禁用状态、自动高度和表单重置替代旧 wrapper 快照。自动高度测试只模拟 jsdom 缺失的滚动高度测量，验证重渲染后的实际样式。
- [x] Tabs 和 Calendar 共 4 套件、23 条通过，累计 211 个旧套件解除隔离，29 个待验收。新增和删除标签均从实际导航触发，Calendar 通过实际控件检查日期、可选月份和模式切换。保留 Tabs 校验 Map 的独立条目及卸载后的监听器清理合同。

迁移按以下波次推进，并在每波后执行回归。

| 波次 | 组件族 | 重点风险 |
| --- | --- | --- |
| 3A | input、input-number、select、checkbox、radio、switch、rate、slider | 受控值、键盘、focus/blur、表单事件、异步回调 |
| 3B | dropdown、popover、popconfirm、tooltip、trigger、menu、tree、tree-select | portal、定位、mouseenter/click、ref、动画和 outside click |
| 3C | date-picker、time-picker、calendar、locale-provider | fake timers、日期、国际化、弹层和键盘导航 |
| 3D | form、list、tabs、collapse、transfer、upload | DataSet 生命周期、异步加载、表单校验、拖拽/文件/iframe |
| 3E | table、pagination、carousel、modal、message、notification | 大 DOM、虚拟化、portal 生命周期、动画和并发更新 |

每个波次都要执行以下步骤。

- [x] 按原测试文件梳理旧测试并围绕公开行为迁移。
- [x] 使用 RTL 用户路径重写 DOM 交互测试，纯逻辑测试继续使用 Jest。
- [x] 为异步更新使用异步查询、等待和受控 timer，并在定向及全量回归中验证。
- [x] 覆盖 open/close、unmount、portal 和全局事件清理等适用场景。
- [x] 运行组件、共享 helper、MobX 门禁和正式根 Jest 回归。
- [x] 逐批检查快照差异，删除或替换表达内部实现的旧快照。

完成门槛：该波次所有测试不再依赖 Enzyme，且功能断言覆盖原有关键场景。

### Phase 4 迁移 Pro、Dataset 和跨包测试

当前状态为 `[x]`

- [x] PerformanceTable 的列、选择、查询栏存储、保存防抖、定制配置、渲染提交和拖拽套件通过定向验证。后面三套件共 30 条通过，累计 189 个旧套件解除隔离，51 个待验收。拖拽测试等待异步提交，再核对接受和取消时的数据顺序与回调次数。
- [x] Attachment 三套件共 86 条通过，保留批量计数、请求归属、错误诊断、卸载后的请求处理及排序不改动源数组的合同。排序改为验证 DOM 文件名顺序。Pro Cascader 三套件共 6 条通过，覆盖绑定路径显示、选择回写和选项缓存，内部缓存身份仍通过 React ref 读取。本批后累计 196 个旧套件解除隔离，44 个待验收。
- [x] 基础 Cascader 和 LOV 的 6 个旧套件共 27 条通过，累计 202 个旧套件解除隔离，38 个待验收。Cascader 使用真实弹层验证逐级选择及 Backspace 编辑。LOV 用可访问按钮、焦点和记录序列化替代旧 wrapper 快照，保留 MobX action、请求与缓存生命周期合同。
- [x] ConfigProvider、useDataSet、List、Pro Select 和 Pro AutoComplete 共 5 套件、27 条通过，累计 207 个旧套件解除隔离，33 个待验收。保留 DataSet 身份、配置更新、监听器转移及卸载清理，并通过真实菜单验证过滤、动态选项和选择回写。
- [x] 早期根回归中 Rich Text 图片预览曾超时。为该用例和弹窗等待设置独立时限后，定向用例通过；后续正式根全量回归通过，见 Phase 7。
- [x] Board、ModalContainer 和 Upload/Table 生命周期共 3 套件、16 条通过，累计 214 个旧套件解除隔离，26 个待验收。抽屉用 DOM margin 与容器归属验证堆叠，保留 Board 回调更新和 Upload 表单注册、Table 创建监听器的边界测试。
- [x] Pro Table 列套件和基础 Table 的主体、SelectionBox 共 17 条通过，累计 217 个旧套件解除隔离，23 个待验收。列宽、列头、聚合展开、查询栏及延时加载均改用 DOM 检查。Pro Table 列渲染使用本地数据，去掉和列宽断言无关的自动请求。
- [x] 基础 Table 排序、分页、空状态及 Pro IntlField 两套件共 34 条通过，累计 222 个旧套件解除隔离，18 个待验收。IntlField 用 RTL 管理弹窗宿主，覆盖键盘、只读、校验失败、确定、取消和卸载。
- [x] 基础 Table 的筛选回归在实际挂载时发现强制预渲染的弹层可能早于父表格 ref 提交。`Table.getPopupContainer` 已补充利用触发器查找表格容器的回退路径，13 条筛选用例通过。Pro Range、基础 Select 和 DatePicker 的 `showTime` 共 15 条通过。本批后累计 226 个旧套件解除隔离，14 个待验收。
- [x] 基础 Transfer 两套件共 19 条通过。随后基础 DatePicker、RangePicker、Menu 和 Tooltip 共 41 条通过，Pro IconPicker、Transfer、Upload 及基础 Upload 的首轮定向结果已登记。累计 238 个旧套件通过，LocaleProvider 与基础 Table 行选择仍待归档结果。
- [x] 收尾复查补齐 Transfer、IconPicker、LocaleProvider 的行为断言及 Upload 列表边界场景，定向验证通过。
- [x] 基础 Table 行选择 18 条通过。回调事件单独比较类型及 DOM 目标，避免递归遍历 React 内部的循环引用。Pro Transfer 四条渲染回归和基础 Upload 九条列表回归均通过。LocaleProvider 的 39 条用例与 Pro IconPicker 的 20 条用例也通过。累计 240 个旧套件已完成定向验证。

- [x] 完成 `components-pro`、Dataset 和基础组件相关套件迁移，定向结果和最终全量结果记录在本节与 Phase 7。
- [x] 纯 DataSet/Record、validator 和 promise-merger 等逻辑用例继续由 Jest 验证，涉及 DOM 的用例使用 RTL。
- [x] MobX observer、source alias、public entry、render-props、lifecycle 和 migration regression 等跨包合同均纳入正式测试入口并通过相应门禁。
- [x] MobX 源码门禁覆盖迁移后的组件和 Dataset TypeScript 路径。组件清单沿用现有路径，新增 Dataset 用例由文件匹配发现。
- [x] 逐批验证已迁移套件，并核对根 Jest 完整发现清单。240 个旧套件全部由 React 19 正式入口执行。
- [x] React 19 正式入口覆盖旧 React 16 套件路径并与历史基线逐套件对照。历史内部实现断言由公开行为合同替代，迁移记录保存在状态矩阵和各套件中。

完成门槛：迁入测试在 React 19 下有独立、可见的通过结果，MobX 源码门禁同时覆盖迁移后的路径。React 16 基线清单和运行脚本继续保留，直到 Phase 7 的退役门槛满足。

### Phase 5 逐文件收拢 `tests-react19`

当前状态为 `[x]`，51 个文件均已归并并记录实际去处，其中 2 个临时套件只转引已有正式套件。

逐文件状态、归属和去重理由记录在 [test-migration-status.json](../tests/test-migration-status.json)。组件回归放在所属组件，Node 合同由独立 Node Jest 配置运行，跨组件和运行时合同放在根 `tests`。

- 第一批组件、DataSet 和公共 helper 定向回归通过 16 suites、59 tests。
- Node 定向回归通过 3 suites、4 tests。修正根 Jest 将文件名中普通 `node` 字样误排除的问题。
- 最后一批 QR、rc Trigger、RichText、LOV、基础 Table/Form 和两个 IntersectionObserver 正式套件通过 9 suites、67 tests。RichText 的真实编辑器 fixture 在测试内构造，保留文档往返、工具栏、记录切换、文件异步和清理断言。Jest 独立编译动态导入及 ESM 依赖，生产 Babel 配置保持原样。
- 临时基线里的 4 条 LOV 失败原因为组件后台查询没有接收 DataSet 已反馈的请求拒绝。在 LOV 的发起边界处理 `DataSetRequestError`，保留反馈、只读查询状态清理和意外错误传播，用原 4 条合同验证修复。
- 将新增 `*.test.jsx` 从组件生成文件的 Git 和 ESLint 忽略规则中排除。根 Jest 通过 `roots` 限定范围，Travis DOM 入口已改为直接运行根 Jest。

#### React 19 临时测试实际落点

| 状态 | 原文件（相对于 `tests-react19`） | 正式落点 | 处置 |
| --- | --- | --- | --- |
| `[x]` | `cases/components-dataset/record.test.tsx` | `components-dataset/data-set/__tests__/record-react19.test.tsx` | 组件 |
| `[x]` | `cases/components-pro/_util/getReactNodeText.node.test.jsx` | `components-pro/_util/__tests__/getReactNodeText.node.test.jsx` | Node |
| `[x]` | `cases/components-pro/_util/getReactNodeText.test.jsx` | `components-pro/_util/__tests__/getReactNodeText.test.jsx` | 组件 |
| `[x]` | `cases/components-pro/code-area/editor.test.jsx` | `components-pro/code-area/__tests__/editor.test.jsx` | 组件 |
| `[x]` | `cases/components-pro/modal/root.test.jsx` | `components-pro/modal/__tests__/root.test.jsx` | 组件 |
| `[x]` | `cases/components-pro/performance-table/column-filter.test.jsx` | `components-pro/performance-table/__tests__/column-filter.test.jsx` | 组件 |
| `[x]` | `cases/components-pro/performance-table/resize.test.jsx` | `components-pro/performance-table/__tests__/resize.test.jsx` | 组件 |
| `[x]` | `cases/components-pro/performance-table/selection.test.jsx` | `components-pro/performance-table/__tests__/selection.test.jsx` | 组件 |
| `[x]` | `cases/components-pro/picture/intersection.test.jsx` | `components-pro/picture/__tests__/intersection.test.js` | 复用已有套件 |
| `[x]` | `cases/components-pro/rich-text/preview.test.jsx` | `components-pro/rich-text/__tests__/preview.test.jsx` | 组件 |
| `[x]` | `cases/components-pro/table/advanced-filter.test.jsx` | `components-pro/table/__tests__/advanced-filter.test.jsx` | 组件 |
| `[x]` | `cases/components-pro/table/editor-focus.test.jsx` | `components-pro/table/__tests__/editor-focus.test.jsx` | 组件 |
| `[x]` | `cases/components-pro/table/intersection.test.jsx` | `components-pro/table/__tests__/intersection.test.js` | 复用已有套件 |
| `[x]` | `cases/components-pro/text-field/multiple.test.jsx` | `components-pro/text-field/__tests__/multiple.test.jsx` | 组件 |
| `[x]` | `cases/components-pro/tooltip/singleton.node.test.js` | `components-pro/tooltip/__tests__/singleton.node.test.js` | Node |
| `[x]` | `cases/components-pro/tooltip/singleton.test.jsx` | `components-pro/tooltip/__tests__/singleton.test.jsx` | 组件 |
| `[x]` | `cases/components/auto-complete/refs.test.tsx` | `components/auto-complete/__tests__/refs.test.tsx` | 组件 |
| `[x]` | `cases/components/avatar/group.test.tsx` | `components/avatar/__tests__/group.test.tsx` | 组件 |
| `[x]` | `cases/components/avatar/image.test.tsx` | `components/avatar/__tests__/Avatar.test.js` | 合入已有套件 |
| `[x]` | `cases/components/bar-code/qr.test.tsx` | `components/bar-code/__tests__/qr.test.tsx` | 组件 |
| `[x]` | `cases/components/c7f/legacy-api.test.jsx` | `tests/integration/c7f-legacy-api.test.jsx` | 跨组件或运行时 |
| `[x]` | `cases/components/calendar/year.test.jsx` | `components/calendar/__tests__/year.test.jsx` | 组件 |
| `[x]` | `cases/components/carousel/interaction.test.tsx` | `components/carousel/__tests__/interaction.test.tsx` | 组件 |
| `[x]` | `cases/components/carousel/slick-contract.test.tsx` | `components/carousel/__tests__/slick-contract.test.tsx` | 组件 |
| `[x]` | `cases/components/form/statics.test.jsx` | `components/form/__tests__/statics.test.jsx` | 组件 |
| `[x]` | `cases/components/locale-provider/runtimeLocale.test.tsx` | `components/locale-provider/__tests__/runtimeLocale.test.tsx` | 组件 |
| `[x]` | `cases/components/menu/connectedMenu.test.jsx` | `components/menu/__tests__/connectedMenu.test.jsx` | 组件 |
| `[x]` | `cases/components/menu/domRefs.test.tsx` | `components/menu/__tests__/domRefs.test.tsx` | 组件 |
| `[x]` | `cases/components/message/lifecycle.test.jsx` | `components/message/__tests__/lifecycle.test.jsx` | 组件 |
| `[x]` | `cases/components/modal/confirm.test.jsx` | `components/modal/__tests__/confirm.test.jsx` | 组件 |
| `[x]` | `cases/components/notification/lifecycle.test.jsx` | `components/notification/__tests__/lifecycle.test.jsx` | 组件 |
| `[x]` | `cases/components/resize-observer.test.jsx` | `components/_util/__tests__/resizeObserver.test.js` | 合入已有套件 |
| `[x]` | `cases/components/result/status.test.jsx` | `components/result/__tests__/status.test.jsx` | 组件 |
| `[x]` | `cases/components/shared-helper-contracts.test.jsx` | `tests/integration/shared-helper-contracts.test.jsx` | 跨组件或运行时 |
| `[x]` | `cases/components/table-form/b10.test.jsx` | `tests/integration/table-form-regression.test.jsx` | 跨组件或运行时 |
| `[x]` | `cases/components/tabs/node-text.test.jsx` | `components/tabs/__tests__/node-text.test.jsx` | 组件 |
| `[x]` | `cases/components/time-picker/focus.test.jsx` | `components/time-picker/__tests__/focus.test.jsx` | 组件 |
| `[x]` | `cases/components/transfer/lazy.test.jsx` | `components/transfer/__tests__/lazy.test.jsx` | 组件 |
| `[x]` | `cases/components/tree/motion.test.jsx` | `components/tree/__tests__/motion.test.jsx` | 组件 |
| `[x]` | `cases/components/trigger-field/fields.test.jsx` | `components-pro/trigger-field/__tests__/fields.test.jsx` | 组件 |
| `[x]` | `cases/components/trigger-field/group.test.tsx` | `components-pro/text-field/__tests__/group.test.tsx` | 组件 |
| `[x]` | `cases/components/trigger/host.test.tsx` | `components/trigger/__tests__/host.test.tsx` | 组件 |
| `[x]` | `cases/components/trigger/rc-popup.test.jsx` | `components/trigger/__tests__/rc-popup.test.jsx` | 组件 |
| `[x]` | `cases/components/trigger/refs.test.tsx` | `components/trigger/__tests__/refs.test.tsx` | 组件 |
| `[x]` | `cases/components/typography/refs.test.tsx` | `components-pro/typography/__tests__/refs.test.tsx` | 组件 |
| `[x]` | `cases/components/upload/iframe.test.jsx` | `components/upload/__tests__/iframe.test.jsx` | 组件 |
| `[x]` | `cases/runtime/dnd-resolution.test.ts` | `tests/runtime/dnd-resolution.test.ts` | 跨组件或运行时 |
| `[x]` | `cases/runtime/mobx-observer.test.tsx` | `tests/mobx/mobx-observer.test.js` | 合入已有套件 |
| `[x]` | `cases/runtime/runtime.test.tsx` | `tests/runtime/runtime.test.tsx` | 跨组件或运行时 |
| `[x]` | `legacy/rich-text/editor.test.jsx` | `components-pro/rich-text/__tests__/editor.test.jsx` | 组件 |
| `[x]` | `shared/rich-text/document.test.jsx` | `components-pro/rich-text/__tests__/document.test.jsx` | 组件 |

`cases/published-api.tsx`、`cases/components-pro/code-area/public-props.types.ts`、preview、构建产物、临时配置和其他非单测文件均不在本次迁移范围内，保持原位置和内容不变。整个 `tests-react19` 目录由维护者在单测迁移完成并稳定后统一手动删除。

### Phase 6 清理 Enzyme 并退役旧运行链路

当前状态为 `[x]`

- [x] 检查生产源码、测试、公共 helper 和 lockfile，正式入口已无 Enzyme 依赖。
- [x] 移除 `.jest.js` 对 `tests-react19` 的模块排除配置。Jest 以正式目录的 `roots` 限定发现范围。
- [x] 对比固定 React 16 基线并留存逐套件结果。发布入口通过后，已移除 React 16 runner、隔离清单及候选 Jest 配置。
- [x] 删除不再使用的 Enzyme 共享 helper 实现，并移除 React 16 历史隔离清单。
- [x] 移除 Travis DOM 阶段对临时 Jest、独立安装和 preview build 的调用。根 package 与 lockfile 无独立临时入口。保留 `tests-react19` 目录内容供维护者稳定观察期使用。
- [x] 扫描 CI、正式脚本和 Jest 配置，确认正式入口中无临时项目引用。稳定观察结束后由维护者手动删除目录。

完成门槛：Enzyme 引用和依赖已清理，所有迁移套件已被 React 19 测试入口明确发现，CI 和正式脚本不再依赖临时目录。React 16 基线的历史结果保存在本计划与迁移矩阵中。

### Phase 7 全量验收和覆盖防回退

当前状态为 `[x]`

- [x] 运行组件、Pro、Dataset、跨包、Node、MobX 和发布产物合同的独立命令。
- [x] 运行 `npm run lint:script`、`npm run tsc`、demo/markdown lint 和完整发布链路。
- [x] 分别验证 source、lib、es、dist 入口，确认模块解析和编译产物测试没有被迁移破坏。
- [x] 完成源码覆盖率与 Phase 0 的对齐比较，并定向补齐 PromiseQueue 和 PerformanceTable 列宽两处局部覆盖。
- [x] CI 配置和正式脚本扫描通过，正式入口不安装、不发现、不运行 `tests-react19`。
- [x] 记录最终测试清单、快照差异、worker 退出提示和剩余风险。
- [x] 更新中英文 README，说明测试归属、RTL 约定和运行命令，并提供现有组件测试作为示例。
- [x] 使用 React 19 全量配置完成回归和覆盖比较，确认 240 个旧套件均已迁移，随后移除 `legacy-renderer`、React 16 worktree 脚本和专用清单。
- [x] 退役后正式入口仍发现 334 个 DOM 套件，迁移矩阵目标全部出现，临时目录零发现。根 Jest、MobX、Node、lib、es 和 dist 均通过。

- [x] React 19 根入口的中间验收发现 332 个 DOM 套件，覆盖全部 240 个旧套件路径。其后新增的两个覆盖套件纳入最终 334 套件全量回归。Node 入口发现 3 个套件，4 条通过。正式入口均未收集临时目录。
- [x] TypeScript、依赖锁严格 peer 试装、源码表格定向校验、dist 构建及其 3 条 Jest 合同、compile 和产物目录合同、prepub 已通过。
- [x] 补迁原名为 label.test 的基础 Form 标签测试。新文件由根入口发现，6 条通过。同轮基础 Table 筛选 13 条、富文本预览 4 条、Pro Transfer 的 MobX 定向回归 4 条通过。
- [x] 根源码全量 332 套件通过，2,699 条通过，2 条原有跳过，683 张快照通过。MobX 源码门禁 5 个阶段均通过，节点和构建合同结果见上。全量结果已回填旧套件断言数。
- [x] 对齐 998 个共同源码文件，相比 React 16 历史基线，语句 47.77% → 56.03%，分支 38.29% → 45.76%，函数 49.51% → 58.60%，行 48.54% → 56.77%。基础组件、Pro、Dataset 与 Shared 各目录的四项覆盖指标均提升。
- [x] 排除 TypeScript 声明后，332 个源码套件的覆盖复验通过，覆盖报告无声明转换错误。另有新增 PromiseQueue 和列宽两套件的 5 条定向覆盖用例通过。并行运行偶有 Jest worker 退出警告，本轮测试结果均已返回。
- [x] 补充 PromiseQueue 的运行顺序、暂停、中止用例，以及 PerformanceTable 单列与嵌套列宽计算。两套件 5 条通过。PromiseQueue 语句和分支定向覆盖达到 70.45% 和 53.19%，PerformanceTable 列宽分支达到 89.65%，均已超过对应历史基线。
- [x] lib 和 es 首轮全量发现混用源码路径和编译入口的问题。修正 resolver 后，lib 与 es 的最终全量各 334 套件、2,704 条通过、2 条跳过和 683 张快照通过。
- [x] lib 与 es 的定向复验确认 ColorPicker 的未赋值字段、Select 和 Cascader 的共享测试辅助文件可正确运行。ES 构建有意剔除整包导入提醒，发布入口合同分别验证源码和 lib 会发出提醒，es 不发出提醒。
- [x] lib 和 es 最终全量各 334 套件、2,704 条和 683 张快照通过，2 条沿用旧跳过。
- [x] MobX 源码门禁已纳入 Dataset 的 TypeScript 套件，包含由临时目录迁入的 Record 回归和新增 PromiseQueue 合同。五阶段通过，Dataset 24 套件、573 条通过，组件阶段 54 套件、387 条通过。

完成门槛已满足。React 16 测试链路已退役，迁移状态表全部完成。`tests-react19` 目录按约定保留，由维护者在稳定观察期结束后自行删除。

## 5. 迁移规则和代码审查清单

### 5.1 Enzyme 到 RTL 的意图映射

| 旧写法 | 迁移原则 |
| --- | --- |
| `mount(<C />)` | `render(<C />)`，通过 DOM 和公开回调验证结果 |
| `shallow(<C />)` | 若验证公开行为则真实 render，若验证纯逻辑则直接测函数 |
| `wrapper.find(selector)` | 优先 `screen.getByRole/getByLabelText/getByText`，必要时 `within` |
| `.simulate('click')` | `userEvent.click` 或 `fireEvent`，根据真实事件语义选择 |
| `.instance().focus()` | 通过 ref 的公开 API或真实 DOM `focus()`，断言 activeElement/回调 |
| `.setProps()` | `rerender`，断言用户可见状态变化 |
| `.state()`、`.setState()` | 通过 prop、事件和 DOM 结果验证，不测私有状态 |
| `.find(...).at(0)` | 使用角色、名称、label 或稳定语义定位，避免位置耦合 |
| `render` 快照 | 评估快照是否表达公开合同，必要时改成关键断言 |
| `wrapper.unmount()` | 使用 RTL 返回的 `unmount`，并验证副作用清理 |

### 5.2 每个迁移 PR 必须回答

- 原测试覆盖的公开行为是什么，迁移后对应哪条用户路径或合同？
- 是否有 Enzyme 内部实现断言被删除？如果有，为什么不属于公开行为？
- 是否保留了所有关键正常、边界、异步、错误和清理场景？
- 是否使用了不必要的 `data-testid`、class 或 snapshot？
- portal、timer、observer、网络 mock、日期和全局对象是否在测试结束清理？
- 该测试在根 Jest 下能否按路径独立运行？
- 测试计数、coverage、快照和 CI 结果是否与基线比较过？

## 6. 可断点续做的状态管理

状态矩阵已建立并更新至完成状态。后续若在稳定观察期间发现回归，按该矩阵恢复。

```text
status: completed
current_phase: 10
last_completed_batch: phase-10-code-audit
last_commit: 本次工作未创建提交
baseline_commands:
  - npm test -- --ci --maxWorkers=4
  - npm test -- --target=node --runInBand --ci
  - npm test -- --target=mobx --runInBand --ci
  - npm run test:mobx-source
  - npm test -- --scope=components/button -t renders --runInBand --ci
  - npm test -- --scope=components-shared --runInBand --ci
  - npm test -- --target=lib --ci --maxWorkers=3
  - npm test -- --target=es --ci --maxWorkers=3
  - npm test -- --target=dist --runInBand --ci
  - npm run typecheck
  - npm run lint
  - npm run compile
  - npm run dist
  - node scripts/prepub.js
  - node tools/tests/dist-contract.test.js
blocking_issues: []
```

单文件状态只允许使用这些值：

```text
todo -> in-progress -> migrated -> verified
todo -> duplicate -> verified
todo -> archived -> verified
todo -> blocked
```

恢复执行时按以下顺序。

1. 读取本文件、状态矩阵和最近提交，确认 `current_phase` 与 `last_completed_batch`。
2. 运行该批次的最小回归命令，先确认工作区没有回归，再继续 `in-progress` 文件。
3. 不重做已标记 `verified` 的文件，除非共享 test-utils、Jest 配置或组件行为发生变化。
4. 每次变更最多覆盖一个组件波次或一个明确基础设施主题，避免中断后无法定位失败原因。
5. 遇到行为差异先标记 `blocked` 并记录复现命令、错误、影响和候选方案，不用更新 snapshot 掩盖问题。

## 7. 验收标准

最终迁移完成必须同时满足以下条件。

- React 19.x 下根 Jest 能发现并运行所有有效组件、Pro、Dataset、跨包和 Node 测试。
- 所有有效 `tests-react19` 测试已迁入正式测试目录并通过根 Jest 验证。稳定观察期内临时目录仍可存在，但 CI、正式脚本和 Jest 配置不再运行或依赖它。维护者在确认稳定后手动删除整个目录。
- 生产代码、测试代码、helper、配置、CI 和 lockfile 不再依赖 Enzyme。
- `.jest.js`、MobX/source 门禁和测试脚本在最终 React 19 等价验证通过后不再依赖 React 16 legacy-renderer 排除链路。
- 组件测试位于组件目录，跨组件和公共合同位于 `tests`，目录规则没有新增例外。
- RTL 查询、异步更新、timer、portal 和 cleanup 规范得到统一执行。
- 基线关键场景继续覆盖，coverage 没有未经解释的下降，快照变更经过人工审查。
- lint、TypeScript、source/lib/es/dist 入口、Node 合同、完整测试和 CI 全部通过。
- 文档说明了新测试框架、目录归属、运行命令、helper 使用方式和断点恢复方法。

## 8. 最终结论

React 19 + Jest + RTL 的测试链路已完成升级，240 个旧套件和 51 个 `tests-react19` 临时套件均已迁入正式测试目录并通过验证。React 16 runner、隔离清单和 Enzyme helper 已退役，正式测试、CI 和 MobX 源码门禁不再依赖临时目录。`tests-react19` 保持原样，供维护者在稳定观察期结束后自行删除。Phase 9 对原有场景、目录分类、命令、文档和正式入口的复核与整理也已完成。

## 9. 迁移后复核与整理

本轮以迁移前版本、`tests-react19` 和已验收的 React 19 工作区为对照。沿用原有测试场景，允许兼容改造、恢复漏迁和去重。本轮保持整个 `tests-react19` 原样，稳定观察结束后由维护者删除。Phase 0–7 保留其验收时的结果，整理后的数量与结果记在本节。

- [x] 核对本轮边界并记录初始状态。迁移矩阵包含 240 个旧套件、51 个临时套件和 289 个不同目标，所有目标文件存在。`components-shared` 当前没有独立测试文件。PromiseQueue、PerformanceTable 列宽是上一轮额外补充的覆盖，另有 Jest/RTL 迁移期的临时 smoke 用例，清理阶段按来源核对后移除。
- [x] 复核迁移目标。整理前后均对照 Jest 发现结果和 291 条迁移记录，289 个落点均由正式入口发现。核对临时套件、旧套件计数下降和重复场景，保留 Breadcrumb 的两个原有跳过。已有 LOV 和 Table 兼容场景、Record 合并场景的定向回归通过。
- [x] 按职责整理 `tests`，迁移组件专属 Node 用例，同步 Jest、脚本、导入、快照和状态矩阵。清理失效的 Enzyme 时代辅助文件、迁移 smoke 套件和仅为提升覆盖率补加的两个套件。MobX 源码门禁报告改写入 `.jest-cache`。
- [x] 合并测试命令。通过 `--target` 选择入口，`--scope` 限定四个包或组件，透传 Jest 参数。验证 Avatar 同时发现并执行 DOM 与 Node 测试，验证 Shared 空范围提示和路径错误的退出状态。
- [x] 增加 [单测维护指南](../tests/README.md) 并由中英文根 README 链接。
- [x] 复验所有正式入口。源码、lib、es 各 330 个套件、2,696 条测试和 683 张快照通过，另有 2 条既有跳过。Node 3 套件 4 条通过，MobX 2 套件 16 条通过，MobX 源门禁五阶段通过。Dist 构建、检查与合同套件 3 条通过。TypeScript、script/demo/style lint 和发布前检查通过。逐组件 `--scope`、Node 和 Shared 空范围、无效路径及参数透传均已核验，且 `tests-react19` 无改动。

本轮复验报告保存在被 Git 忽略的 `.jest-cache/review` 和 `.jest-cache/mobx-source-gate`。全量 source 日志记录一次 worker 强制退出提示，全部套件和测试计数通过。该次运行未启用 `--detectOpenHandles`，无法据此判定有无句柄泄漏。完整 lint 报告无错误。迁移矩阵共 291 条且目标完整。仅有的两个历史跳过是 Breadcrumb demo 用例。

本轮发现及处理如下。

- 旧套件计数下降包括合并同一行为的 wrapper 检查、将静态快照替换为明确的 DOM 断言，以及修正 Pro EmailField 和 Skeleton 的 demo 入口。两个临时 IntersectionObserver 套件只是导入已有正式套件，使用原套件作为落点。
- 合并根目录 Record Fragment 套件时，保留 React 版本和外层对象仍可观察的独有断言。Table 弹层容器通过 DOM class 查找，避免将自定义前缀传入 CSS 选择器。LOV 保留既有的 `selectSingle()` 完成时机，已报告的查询失败仍由原迁移代码处理。

## 10. 对照代码复核迁移遗漏

以 Git 中的迁移前文件、Jest 实际发现结果、根配置、CI 和已生成的发布物为依据。继续沿用现有测试场景，`tests-react19` 保持原样。

- [x] 对照 Git 文件清单与正式入口。291 条迁移记录指向 289 个存在且可发现的落点，51 个临时套件全部有记录。默认入口发现 330 个套件，Node 入口发现 3 个，MobX 源码门禁另行执行源码别名套件。未发现孤立快照、被 Git 忽略的正式测试文件或正式入口收集临时目录的情况。对照临时测试与正式落点保留的断言，Avatar 图片错误回调、MobX observer 更新和富文本重复图片均由现有正式用例覆盖。React 16 专有的旧 DOM 查找行为已按 React 19 ref 合同处理。
- [x] 核对矩阵外的历史测试。原 Form `label.test` 已改为 `label.test.js`，Avatar SSR 归入 Avatar，Record Fragment 合入 Dataset，公开导出归入 `tests/published/exports.test.js`，原 Dekko 检查归入 `tests/published/*.check.js`，组件 props 和 MobX 契约分别归入 `tests/integration` 与 `tests/mobx`。
- [x] 修复带语言包的 UMD 误打包组件测试。迁入的 `runtimeLocale.test.tsx` 被旧的递归语言包扫描匹配，测试文件与 RTL 被打入基础库的 `with-locales` 产物。基础库和 Pro 改为扫描语言目录的直接文件。现有 dist 检查扫描 JavaScript source map，遇到测试模块即报错。已有 UMD 加载合同已接入 `npm run test-all`。
- [x] 移除 Picture 和 Pro Table 共享的 IntersectionObserver 测试工具里的 React 16 渲染分支。观察器模拟移至 `tests/helpers`，使用统一 RTL 入口，保留两个套件的原有场景。
- [x] 修正测试入口和 CI。CircleCI 对齐 Node 20.19.6、锁文件安装和新的 MobX 报告路径，清理六份内容相同的旧生成报告。完整本地门禁纳入独立的 MobX 源码门禁。站点的测试入口复用 `npm test`，移除 Jest 30 下缺少可选依赖会报错的 `--notify`。根 lint 跳过临时目录，TypeScript 继续显式排除该目录。
- [x] 恢复根 `tests/` 下 JavaScript 的 lint 检查，并修正三处规则报错。另对被历史规则忽略的 129 个 Pro JavaScript 套件强制运行 ESLint，36 个文件有 95 处错误。保留现有忽略边界和测试行为，此项交由后续维护逐步清理。
- [x] 核对 `tsc` 实际输出。清理旧配置生成的 14 个 `.test.js` 和一份 Form 类型夹具的同名 `.js`，撤回为旧副本新增的 Git 与 ESLint 忽略规则。`npm run tsc` 先使用根配置检查并编译源码，再使用 `tsconfig.test.json` 检查测试类型。`lint:tsc` 委托 `npm run tsc`，CI 与完整验证脚本使用不写出文件的 `npm run typecheck`。本地 `npm run tsc` 运行成功，抽查源码的同名 `.js` 确认已更新，15 个 TypeScript 测试及夹具均无同名编译产物。
- [x] 核对 CI 实际运行的入口。CircleCI 日常构建已加入完整源码和 Node 测试。`test-all` 和 `test-all-skip` 均在 `prepub` 生成发布入口后执行 UMD 加载合同。本地完整入口与 Travis lint 阶段加入源码和测试的类型检查。已在本地校验 YAML、Shell 命令顺序和参数透传，尚未触发远端 CI 或 npm 发布。
- [x] 核对单组件运行。Pro 的 DateTimePicker、MonthPicker、TimePicker、WeekPicker 和 YearPicker 原有六个套件移入对应组件，迁移矩阵和 MobX 清单保持一致。源码、lib 和 es 分别通过这六个套件的 37 条用例。包级 `--scope` 分别发现基础组件 155 个、Pro 147 个、Dataset 23 个。Shared 暂无独立用例，空范围按约定正常退出。
- [x] 比对调整后的源码覆盖率和计数变化。对齐 998 个源码文件，语句 47.77% → 56.04%，分支 38.29% → 45.77%，函数 49.51% → 58.60%，行 48.54% → 56.78%。逐项核对计数减少的套件，确认了合并覆盖或移至等价套件的情况。PromiseQueue 与 PerformanceTable 列宽的覆盖低于历史基线，前一阶段为提高覆盖率额外补写的场景按本轮范围不恢复。基础动画工具 `openAnimation.tsx` 的语句覆盖 66.67% → 52.38%，仍有 Menu、Collapse 现有回归，差异留待后续专项核对。
- [x] 更新旧 React 19 升级报告中的可复用单测链接，指向正式套件。原预览脚本和阶段命令仅保留为历史记录。
- [x] 本地复验通过。源码全量 330 个套件、2,696 条通过、2 条既有跳过、683 张快照。Node 3 个套件 4 条通过，MobX Jest 2 个套件 16 条通过，MobX 源码五阶段通过。lib 和 es 保留第 9 节的全量结果，本轮分别定向复验变更涉及的 10 个套件、52 条。`dist` 重建后检查了 14 份 JavaScript source map，3 条 Jest 合同与 UMD 加载合同均通过。完整 lint、源码和测试类型检查通过，`tests-react19` 无改动。

本轮日志与覆盖率保存在 `.jest-cache/coverage-audit`。

### 后续观察

- [ ] 在远端 CI 首次运行后确认日常任务、发布检查和报告上传。已在本地校验配置和入口，未触发发布。
- [ ] 追踪并行全量偶发的 Jest worker 强制退出提示。`--runInBand --detectOpenHandles` 已定向通过 14 套件、143 条，未报告未关闭句柄，警告来源尚未确定。
- [ ] 分批收窄 Pro JavaScript 套件的历史 lint 忽略范围，并关注上面记录的局部覆盖差异。此项保留为后续维护，本轮未新增测试场景。
- [ ] 由维护者在稳定观察期结束后删除 `tests-react19`。正式入口已经独立运行。

`master` 已在 Travis 和 `test-all` 中用 `LIB_DIR=lib`、`LIB_DIR=es` 运行产物测试，测试文件放在组件目录和根 `tests`。两个产物目录由 `compile` 生成，不保存独立测试。当前分支通过 `--target=lib`、`--target=es` 继续验证 CommonJS 和 ES 模块的入口与实际组件行为。

## 11. 测试命令、报告与发布产物复核

- [x] 核对 Jest 的实际发现结果。默认 DOM 330 套件，Node 3 套件，合并入口 333 套件。lib 与 es 的发现清单与 DOM 入口一致。MobX 快速入口 2 套件，dist 导出入口 1 套件。按包发现基础版 155、Pro 147、Dataset 23、Shared 0。Avatar 实际执行 4 套件 12 条用例，覆盖两个运行环境。未筛选的 Shared 空范围保持成功，筛选不到文件时正常失败。所有迁移阶段保留既有测试场景。
- [x] 修正命令范围。`--target` 负责选环境，父进程残留的 `LIB_DIR` 不再切换入口。lib/es 测试找不到编译后的模块会报错。`test-all` 只接受适用于完整门禁的运行参数，筛选和报告改用各自入口，避免多次 Jest 运行互相覆盖报告或意外缩小发布门禁。
- [x] 新增 `test:report`、`test:coverage` 和合并项目入口，更新 [单测 README](../tests/README.md) 与 CI 入口。`npm run test:coverage -- --maxWorkers=3` 生成 JSON、HTML、LCOV 和覆盖率明细。333 套件通过，2,700 条通过，2 条既有跳过，683 张快照通过。按新范围共统计 1,258 个文件，语句 57.12%、分支 46.79%、函数 59.33%、行 57.85%。本轮加入 JSX 和 Dataset JS helper，直接对比历史总百分比时需先对齐文件范围。
- [x] 核对 TypeScript 检查与输出。`npm run tsc` 成功，根配置明确收录四个源码目录和声明夹具，不再将站点作为根输入。文件清单包含 1,274 个源码实现文件和 15 个正式 TS/TSX 测试及类型夹具，源码生成同名 JS，15 个测试输入无同名 JS。未改变 `lint:tsc` 的委托入口。
- [x] 独立执行 MobX 快速入口、五阶段源码门禁、dist Jest 和 Gulp 构建合同，均通过。严格解析下的 lib 和 es 各 330 套件、2,696 条测试通过。富文本样式修复后，最终 lib 和 es 产物分别复跑 3 套件、26 条富文本用例，均通过。最终 dist 也复跑了 3 条导出与版本用例。源码覆盖率运行和 lib 全量仍出现既有 worker 退出提示。
- [x] `npm run lint` 通过。React 版本改用已安装版本，补回根组件导出套件和新测试入口脚本的 ESLint 检查。仍有 129 个 Pro 和 22 个 Dataset JS 套件受历史规则排除。Pro demo Markdown 额外检查仍有 439 处历史报错，正式 `lint:demo` 继续覆盖基础版 demo。额外审计结果保存在 `.jest-cache`。
- [x] 核对发布产物与实际 npm 压缩包。打包增加冲突检测、测试与 demo 资源排除及 Dataset JS helper 白名单。Pro 包根仅允许对外入口文件，lib/es 版本入口内联版本值并去掉已失效的 source map。纯 Node 加载 Pro 时原先会读取富文本 CSS。现由 `RichTextViewer` 和 `ImageLightbox` 在有 DOM 时引入样式，四份 Pro 浏览器 CSS 均保留编辑器和图片预览的样式。`npm run verify:package` 校验 9,719 个文件。本地 `npm pack --ignore-scripts` 生成实际压缩包，独立解包核对文件数量、大小、ES 入口和四个 CommonJS 入口，结果一致。未发现测试目录、报告或独立测试文件进入发布包。
- [x] 完整重跑 `npm run test-all-skip`，退出码为 0。`dist`、模块目录、UMD、Less、无 DOM 的 CommonJS 入口和 npm 文件清单均通过。最终包清单为 9,719 个文件，解包大小 206,993,024 字节。将本次产物中的全部发布文件与实际解包文件逐字节比对，无差异。

本轮构建和测试日志放在 `.jest-cache/review-*.log`，报告入口和产物复验命令见 [单测 README](../tests/README.md)。`tests-react19` 继续保持原样。以上操作不发布 npm 包。

