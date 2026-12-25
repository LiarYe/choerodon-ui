# 单元测试

本分支在 React 19 下使用 Jest 30 和 React Testing Library。Jest 在 jsdom 中运行组件交互、demo 快照和跨包合同。SSR 等依赖 Node 环境的用例以 `.node.test.*` 命名，数据和工具逻辑直接使用 Jest 断言。MobX 源码门禁另行验证源码别名、组件和 Dataset，以及独立进程中的首次实例化。

## 运行

使用与 CI 一致的 Node 20.19.6，运行 `npm ci --strict-peer-deps` 安装依赖。默认入口运行源码 jsdom 套件。`--target=all` 在一次 Jest 运行中执行源码 jsdom 和 Node 两个项目。`npm test --` 后可附加 Jest 参数，例如 `--ci`、`--listTests` 和 `--runInBand`。通过 `--target` 选择配置。

```sh
npm test
npm test -- --target=all
npm run test-node
npm run test:mobx
npm run test:mobx-source

npm test -- --scope=components
npm test -- --scope=components-pro
npm test -- --scope=components-dataset
npm test -- --scope=components-shared
npm test -- --scope=components/avatar
npm test -- --scope=components-pro/table --listTests --runInBand
```

`--scope` 接受上述包目录或包内相对于仓库根目录的路径。仅指定 `--scope` 或配合 `--target=all` 时会同时运行范围内的 DOM 和 Node 用例。可加 `--target=source` 或 `--target=node` 只运行其中一种。`components-shared` 目前没有独立套件，未加筛选条件地运行整个包会提示没有测试并正常退出。路径筛选没有命中套件时，Jest 默认报错。Jest 的 `-t` 只过滤套件中的测试名，可能正常退出并提示用例全部跳过，应检查实际通过数。

```sh
npm test -- --runTestsByPath components/button/__tests__/index.test.js
npm test -- --scope=components/button -t "renders" --runInBand
npm test -- --scope=components/button --coverage --runInBand
npm test -- --runTestsByPath components/button/__tests__/demo.test.js --updateSnapshot
```

`--runTestsByPath` 适合指定文件，`-t` 按测试名匹配。目录有基础版和 Pro 版时，用完整路径选中所需版本。`npm run test:update` 可更新默认 jsdom 套件的快照，建议附加文件路径后审查差异。`test:mobx` 执行两个常规 MobX 套件，已包含在全量源码测试中。`test:mobx-source` 另用源码别名运行固定的五个阶段，并将每阶段日志、Jest JSON 和 `summary.json` 写入 `.jest-cache/mobx-source-gate`。

## 整体结果和覆盖率

```sh
npm run test:report -- --maxWorkers=2
npm run test:coverage -- --maxWorkers=2
```

两个命令均运行正式 DOM 和 Node 套件，并写出 [Jest JSON 结果](../.jest-cache/test-report/results.json)。其中有套件、通过、失败、跳过、快照统计和逐用例结果。两个命令使用同一个结果文件，后一次运行会覆盖它。需要自定义位置时可用 `npm test -- --target=all --ci --json --outputFile=<路径>`。用于全量验收时不要添加单组件、路径或用例名筛选。进程退出码用于判断通过或失败，报告的 `numPassedTests` 和 `numPendingTests` 用于确认实际执行数量。

`test:coverage` 还会在终端汇总语句、分支、函数和行覆盖率。

| 文件 | 用途 |
| --- | --- |
| [`coverage/index.html`](../coverage/index.html) | 用浏览器查看按模块、文件和行展开的报告 |
| [`coverage/lcov.info`](../coverage/lcov.info) | 提供给 Codecov 等平台 |
| [`coverage/coverage-summary.json`](../coverage/coverage-summary.json) | 比较总覆盖率和逐文件指标 |
| [`coverage/coverage-final.json`](../coverage/coverage-final.json) | 查询逐语句、分支和函数的执行次数 |

统计范围来自 [Jest 配置](../.jest.js) 的 `collectCoverageFrom`，包括四个组件包的 TS/TSX、基础库的 JSX 和 Dataset 的三个 JS helper。未被测试加载的匹配源码也会计入。排除声明、测试、demo 和配置中列出的样式入口等文件。新增文件或调整范围后，先对齐统计范围再比较覆盖率。当前脚本生成报告，未设置百分比门槛。独立 MobX 源码门禁、lib/es/dist 发布物测试和构建合同各自运行，不进入源码统计。报告目录不提交到 Git。

## 类型和 lint

`npm run tsc` 先按 `tsconfig.json` 检查并编译四个组件包的源码，再按 `tsconfig.test.json` 检查正式测试的 TypeScript 类型。源码的 `.js` 写到同名 `.ts` 或 `.tsx` 旁，测试配置启用 `noEmit`。站点有独立检查入口。`npm run lint:tsc` 是 `npm run tsc` 的别名。只检查类型时运行 `npm run typecheck`，CI 使用此命令。

`npm run lint` 依次检查 ESLint 脚本及代码、基础版 demo Markdown 代码块、组件和站点的 Less。JS/JSX/TS/TSX 的实际范围受 [`.eslintignore`](../.eslintignore) 限制。根 `tests/` 纳入检查，Pro 和 Dataset 的部分旧 JS 套件仍受历史忽略规则影响。类型检查和 Jest 执行请分别运行。

## 验证发布产物

```sh
npm run compile
node tests/published/lib.check.js
npm test -- --target=lib
npm test -- --target=es

npm run dist
node tests/published/dist.check.js
npm test -- --target=dist

# 生成发布入口后，验证 UMD 加载方式和 npm 包文件清单
node scripts/prepub.js
node tools/tests/dist-contract.test.js
npm run verify:package
```

`lib` 和 `es` 使用同一份 DOM 测试清单，分别从 CommonJS 和 ES 模块构建目录加载被测实现。测试夹具和 demo 保留在源码目录，缺少对应编译模块时报错。两者都支持 `--scope`。`dist` 的 Jest 套件验证 bundle 导出和版本，产物检查还会确认各版本 bundle 未打入测试文件或 Testing Library。独立 Node 脚本会用 global、CommonJS 和 AMD 三种方式加载 UMD，包括带语言包的入口。

`npm run test-all` 串行执行 lint、类型检查、MobX 源码门禁、发布构建、产物合同及 dist、es、lib 和全部源码 Jest 套件。可附加运行参数，例如 `npm run test-all -- --ci --maxWorkers=2`。完整门禁会拒绝筛选用例、生成报告或改写快照的参数。`npm run test-all-skip` 是本地发布构建入口，重新生成 `dist`、`lib`、`es`、`pro/lib`、`pro/es`、`dataset` 和 `shared`，生成入口后检查 UMD、Less 和 npm 清单。它跳过 lint、类型检查、MobX 源码门禁和 Jest，不接收 Jest 参数，也不会发布。`npm run verify:package` 复核已构建目录，使用 `npm pack --dry-run --ignore-scripts --json` 获取实际 npm 文件清单，并在无 DOM 和样式加载器的 Node 环境中检查四个 CommonJS 入口。`npm run site-with-test` 先构建站点，再生成完整单测和覆盖率报告。

## 文件放在哪里

| 位置 | 内容 |
| --- | --- |
| `components/`、`components-pro/`、`components-dataset/`、`components-shared/` 下的 `__tests__` | 所属组件或模块的行为、纯逻辑、demo 快照或 Node 合同 |
| `tests/integration` | 多组件和跨包的行为合同 |
| `tests/runtime`、`tests/mobx` | 运行时依赖身份、MobX 集成和源码门禁 |
| `tests/published` | 公开导出快照和产物目录检查 |
| `tests/setup`、`tests/helpers` | Jest 环境初始化、RTL、日期及请求 mock、共享 demo 和交互工具 |
| `tools/tests` | 构建工具和发布合同的独立 Node 脚本，按对应构建流程运行 |

`tests-react19` 是保留观察的历史目录，根 Jest、lint 和 TypeScript 会跳过该目录。逐套件迁移记录见 [test-migration-status.json](test-migration-status.json)，阶段结果和遗留事项见 [单测改造计划](../report/UNIT-TEST-MIGRATION-PLAN.md)。

## 编写与维护

1. 找到所属组件和最接近的现有用例。先写清操作、输入及预期结果，再选择正常、边界、异常和卸载场景。迁移或重构用例时核对原有行为和回调参数。合并重复用例时保留各自独有的断言。
2. DOM 用例使用 `tests/helpers/test-utils`。优先按角色、可访问名称和标签查询，通过 `userEvent.setup()` 模拟交互并等待结果。几何布局和浏览器底层事件可用 `fireEvent` 或局部 DOM 查询。纯逻辑用例可直接导入模块。
3. 对异步行为断言可观察结果。用 `findBy*` 等待元素出现，用 `waitFor` 等待回调或状态更新。使用 fake timers 时在 `act` 中推进定时器，结束后恢复 timers、日期、全局 mock 和手动插入的容器。
4. 快照适合记录稳定的 demo DOM 和公开导出。测试交互、错误和清理时，优先断言具体行为。更新前先定向重跑并阅读差异，确认每处输出变化有来源，再按文件执行 `--updateSnapshot`。
5. 先用定向命令验证，涉及公共 helper、配置或运行时再跑对应的全量入口。覆盖率下降时从同一源码范围的分支报告找出缺失路径，并回查原用例和产品行为。

## 排查

- Jest 找不到测试时先加 `--listTests --runInBand`，检查目录、文件名、`.node.test.*` 后缀与 `--target` 是否匹配。新增文件可以用 `git check-ignore <路径>` 确认是否会被提交。
- `npm run lint:script` 会检查根 `tests/`。Pro 的部分 JavaScript 套件仍使用历史忽略规则，修改这些文件后可用 `npx eslint --no-ignore <文件路径>` 单独检查。
- 遇到 `act` 警告或超时，先检查交互和断言是否都已等待，确认 fake timers 与真实 timers 的边界，再检查请求、观察器、动画和 portal 是否清理。
- Jest worker 没有正常退出时，可用 `--runInBand --detectOpenHandles` 缩小到最近改动的套件，检查定时器、订阅和未结束的请求。
- 只有 `lib`、`es` 或 `dist` 失败时，先重建对应产物，再检查测试和产物是否加载了同一个模块实例。产物合同应保留真实发布入口和导出断言。
