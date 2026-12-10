# Choerodon UI 文档站点迁移计划

## 1. 目标和执行边界

本计划把现有 BiSheng 站点迁移到独立的 `site-new`，框架固定使用 dumi 2.x。执行迁移时按阶段完成，每个阶段都要先通过本阶段的检查，再进入下一阶段。

迁移完成后的站点必须满足以下目标。

- 首页、文档、基础组件、Pro 组件、更新日志、独立 demo 和 API 内容都可以访问。
- 中文和英文页面都可以访问，旧站的 `-cn` URL 继续有效。
- demo Markdown 继续放在对应组件的 `demo` 目录下。
- demo 内的组件引用继续使用 `choerodon-ui` 和 `choerodon-ui/pro`，不能把源码中的 import 改成相对路径。
- 修改组件源码、API Markdown、demo Markdown 或 demo 样式后，开发站点能够自动整页刷新。
- demo 中的 JSX、CSS/Less、普通 iframe 和 `across` iframe 都可以显示。
- 生产构建支持 `/choerodon-ui/` 部署前缀，直接刷新深链接仍能打开正确页面。
- `site-new` 可以单独安装和启动。站点额外依赖放在 `site-new`，组件库已经提供的依赖优先解析根目录依赖。根目录默认启动、构建和部署前构建，以及 CI 文档站任务统一使用 `site-new`。
- 默认站点工作流已切换到 `site-new`。旧站 `site/` 保留至新站稳定，清理工作另行提交。

执行者应保留现有组件源码和文档的语义。可以改造 Markdown 的 front matter、标题和 demo 代码块格式，但不能把 demo 或 API 文档搬出组件目录，也不能在 demo 中把 `from 'choerodon-ui'` 或 `from 'choerodon-ui/pro'` 改成相对路径。

### 当前状态

- 根目录默认开发、构建和部署入口已切换到 `site-new`。Travis 的 `site:build` 任务配置为安装新站依赖并构建新站。
- 在根目录运行 `npm run install:site-new` 安装站点依赖。脚本自动切换到站点目录后调用 npm，已在当前 Windows 环境验证成功。
- 默认检查仍需适配 dumi 的 `^` 版本范围。站点安装树仍包含 Umi 使用的 React 18，浏览器打包通过别名使用仓库根目录的 React 19。
- 旧站 `site/` 暂时保留，待新站稳定并满足第 13.2 节的条件后另行删除。

## 2. 旧站迁移基线

### 2.1 数据目录

现站在 `site/bisheng.config.js` 中配置了以下数据源。

| 内容 | 目录或文件 | 迁移要求 |
| --- | --- | --- |
| 基础组件 API | `components/*/index.zh-CN.md`、`components/*/index.en-US.md` | 保留双文件和组件目录 |
| Pro 组件 API | `components-pro/*/index.zh-CN.md`、`components-pro/*/index.en-US.md` | 保留双文件和 Pro 组件目录 |
| 基础组件 demo | `components/*/demo/*.md` | 保留目录，允许适配格式 |
| Pro 组件 demo | `components-pro/*/demo/*.md` | 保留目录，允许适配格式 |
| React 文档 | `docs/react/*.zh-CN.md`、`docs/react/*.en-US.md` | 保留原文件和 URL 语义 |
| 设计规范文档 | `docs/spec/*.zh-CN.md`、`docs/spec/*.en-US.md` | 保留原文件和 URL 语义 |
| 更新日志 | `CHANGELOG.zh-CN.md`、`CHANGELOG.en-US.md` | 保留中英文页面 |
| 首页视觉资源 | `site/theme/template/Home`、`site/theme/static/images` | 迁移到 `site-new`，必要时优化实现 |
| mock 数据 | `site/theme/mock` | 迁移到 `site-new`，demo 运行时继续可用 |

当前约有 798 个 demo 文件。demo 通常在同一个 Markdown 中包含 front matter、`## zh-CN`、`## en-US`、JSX 代码块和可选的 CSS/Less 代码块。静态检查显示这些 demo 均可识别出一个顶层双参数 `ReactDOM.render(...)` 调用。迁移适配器应统一处理这个入口，源文件本身不要求一次性全部手改。

### 2.2 现有 URL

以下 URL 是验收基线。URL 的大小写、中文后缀和组件页尾斜杠都要纳入测试。

| 页面 | 英文 URL | 中文 URL |
| --- | --- | --- |
| 首页 | `/` | `/index-cn` |
| React 文档 | `/docs/react/introduce` | `/docs/react/introduce-cn` |
| 基础组件 | `/components/button/` | `/components/button-cn/` |
| Pro 组件 | `/components-pro/data-set/` | `/components-pro/data-set-cn/` |
| 更新日志 | `/changelog` | `/changelog-cn` |
| 普通独立 demo | `/iframe/<demo>/<page-path>` | 与对应中文页面兼容 |

现站通过 `filePathMapper` 将 `index.zh-CN.md`、`index.en-US.md` 映射成上述页面。dumi 2.x 的 `locales` 和语言后缀能力要优先用于生成这些路径。若 dumi 2.x 的公开配置无法完全生成旧路径，则在 `site-new` 中增加路由别名或构建后静态别名，不能要求用户修改旧链接。

### 2.3 现站模板和行为

迁移时先阅读并记录以下文件的实际行为，再将行为拆到新的主题组件中。

- `site/theme/template/Home` 提供首页 Banner、特性、开始使用、Logo 和首页样式。
- `site/theme/template/Layout/Header.jsx` 提供顶部导航、语言切换、版本选择、移动端菜单和首页入口。
- `site/theme/template/Layout/Footer.jsx` 提供页脚导航和资源链接。
- `site/theme/template/Content/Article.jsx` 渲染静态文章、文章目录、时间线和 API 区域。
- `site/theme/template/Content/ComponentDoc.jsx` 渲染组件说明、demo 目录、双栏或单栏 demo、组件 API 和目录锚点。
- `site/theme/template/Content/Demo.jsx` 提供 demo 预览、源码展开、复制、刷新、独立 demo、CodePen、CodeSandbox 和 StackBlitz 操作。
- `site/theme/template/Iframe/index.jsx` 提供独立 iframe demo 的 Provider、语言、mock 和运行环境。
- `site/theme/template/Content/MainContent.jsx` 负责侧栏、目录、上下页、移动端布局和页面类型判断。
- `site/theme/mock` 为 DataSet、Tree、LOV、Upload、Attachment、SecretField 和性能示例提供浏览器 mock。
- `site/theme/static/index.less` 和其他主题 Less 文件提供站点与 demo 卡片样式。

## 3. 目标目录结构

执行完成后，`site-new` 至少包含以下结构。可以增加实现文件，但不要把站点专用实现重新放回根目录的 `site`。

```text
site-new/
├─ package.json
├─ package-lock.json
├─ .dumirc.ts
├─ README.md
├─ MIGRATION_PLAN.md
├─ config/
│  ├─ aliases.ts
│  ├─ locales.ts
│  ├─ routes.ts
│  └─ theme.ts
├─ scripts/
│  ├─ start.js
│  ├─ build.js
│  ├─ check.js
│  ├─ parse-docs.js
│  ├─ parse-demos.js
│  └─ generate-route-aliases.js
├─ src/
│  ├─ adapters/
│  │  ├─ markdown.ts
│  │  ├─ demo-markdown.ts
│  │  ├─ api-links.ts
│  │  └─ react19-demo-transform.ts
│  ├─ components/
│  │  ├─ DemoCard/
│  │  ├─ ComponentPage/
│  │  ├─ ArticlePage/
│  │  ├─ HomePage/
│  │  ├─ SiteLayout/
│  │  └─ IframeDemo/
│  ├─ mocks/
│  ├─ styles/
│  └─ theme/
├─ public/
│  └─ images/
└─ typings/
```

`MIGRATION_PLAN.md` 记录迁移范围与验收标准。`site-new/README.md` 随实际开发和使用流程维护，内容见第 12 节。

## 4. 阶段一：建立独立站点工程

### 4.1 创建站点包

在 `site-new` 创建独立的 `package.json` 和锁文件。`package.json` 使用 `^` 声明 dumi 及站点依赖的版本范围，`package-lock.json` 记录实际解析到的版本。

站点包只声明站点确实需要且根目录没有的依赖。React、React DOM、MobX、MobX React、Less、Moment、Lodash、`choerodon-ui` 运行时和组件库已有的运行时依赖优先从根目录解析。安装后使用 `npm ls` 和 `require.resolve` 记录实际解析路径，避免 dumi 安装出第二份 React 或 MobX。

站点包至少提供以下脚本。

```json
{
  "scripts": {
    "start": "node scripts/start.js",
    "build": "node scripts/build.js",
    "check": "node scripts/check.js",
    "install:site": "npm install --legacy-peer-deps --no-audit --no-fund"
  }
}
```

根目录的 `install:site-new` 通过 `cd site-new && npm run install:site` 委派安装，Travis 任务使用该入口。本地操作见 [站点使用说明](./README.md)。当前从根目录通过 `npm start` 启动新站，`npm run site` 和 `npm run site-dev` 构建新站，`npm run site:new:check` 运行站点检查。切换后的验收入口见第 10.1 节。

### 4.2 配置 dumi

在 `site-new/.dumirc.ts` 中配置以下内容。

- React 组件库文档模式和自定义主题入口。
- `/choerodon-ui/` 的生产部署前缀。
- `zh-CN` 和 `en-US` 两种语言。
- `components`、`components-pro`、`docs/react`、`docs/spec`、更新日志和 demo 目录的文档来源。
- 自定义 `alias`，让以下引用继续解析到根源码或根构建入口。

```text
choerodon-ui             -> 根目录 index.js 或源码入口
choerodon-ui/pro         -> 根目录 index-pro.js 或源码入口
choerodon-ui/lib/*       -> 根目录 components/*
choerodon-ui/pro/lib/*   -> 根目录 components-pro/*
choerodon-ui/dataset     -> 根目录 components-dataset
choerodon-ui/shared       -> 根目录 components-shared
react                    -> 根目录 node_modules/react
react-dom                -> 根目录 node_modules/react-dom
mobx                     -> 根目录 node_modules/mobx
mobx-react               -> 根目录 node_modules/mobx-react
mobx-react-lite          -> 根目录 node_modules/mobx-react-lite
```

别名必须同时作用于站点页面、demo 编译器、iframe 编译器和静态构建。实现后执行一个检查，读取 demo 的编译结果，确认没有把 `choerodon-ui` 或 `choerodon-ui/pro` 改成相对路径，也没有解析到 `site-new/node_modules` 中的第二份组件库。

### 4.3 迁移编译能力

从 `tools/getBabelCommonConfig.js` 和现有站点构建规则提取需要的 Babel 能力，在 dumi 的 Umi 配置或插件中配置。

- JSX 自动运行时或项目实际使用的 JSX 转换方式。
- TypeScript 和 TSX。
- legacy decorators。
- class properties。
- object rest spread、namespace export 和 dynamic import。
- React 19 运行时，不得继续使用 React 16 的 UMD 运行时作为站点内部依赖。
- 根目录已有的 Less 变量、`~` npm import 和 JavaScript-enabled Less。
- Quill、React Quill 等项目中已验证需要额外解析的依赖。

站点构建过程中不得调用旧 BiSheng 的 webpack 4 CLI。dumi 的 Umi/Webpack 构建和站点自己的适配器必须成为唯一入口。

## 5. 阶段二：双语文档和 URL 适配

### 5.1 双文件语言规则

配置 dumi 的 `locales`，让 `zh-CN` 对应 `*.zh-CN.md`，`en-US` 对应 `*.en-US.md`。先用 dumi 2.x 的语言后缀能力生成以下页面，再进行静态产物检查。

```text
components/button/index.zh-CN.md       -> /components/button-cn/
components/button/index.en-US.md       -> /components/button/
components-pro/data-set/index.zh-CN.md -> /components-pro/data-set-cn/
components-pro/data-set/index.en-US.md -> /components-pro/data-set/
docs/react/introduce.zh-CN.md           -> /docs/react/introduce-cn
docs/react/introduce.en-US.md           -> /docs/react/introduce
```

如果 dumi 的默认语言前缀和现站相反，使用 dumi 的 locale `base`、`suffix` 或自定义路由生成器调整。配置项是否在 dumi 2.x 的类型中公开，必须以安装后的版本为准。不能直接依赖未验证的内部字段。

### 5.2 页面分类

实现一个文档索引器，读取 front matter 并输出统一页面数据。

- `components/*/index.*.md` 和 `components-pro/*/index.*.md` 进入组件页面。
- 其他 `docs/react`、`docs/spec` 和更新日志进入文章页面。
- 同一组件页面关联同目录 `demo/*.md`。
- `category`、`type`、`order`、`cols`、`timeline`、`toc`、`disabled` 和 `link` 等现有元数据要进入索引数据。
- 不要依赖文件系统遍历顺序。菜单和 demo 都按显式 `order` 排序，并在没有 `order` 时使用现站的兼容排序规则。

页面索引器必须在开发环境监听所有输入文件；删除或新增 Markdown 后重新生成索引，Webpack 编译成功后整页刷新，并显示更新后的侧栏和当前组件页。

### 5.3 API 链接和标题锚点

新增 `api-links` 适配器，保留现有 Markdown 中的站内链接。至少覆盖以下链接形态。

```text
/components/configure#API
/components-pro/data-set-cn/#Field-Props
/components-pro/data-set#Group-Values
相对路径和带尾斜杠的组件页面链接
```

适配器要完成以下工作。

- 将旧的无 `-cn`、带 `-cn`、带尾斜杠和相对路径统一为当前语言对应的页面。
- 保留显式标题锚点。dumi/remark 的 heading slug 变化时，生成兼容旧 ID 的隐藏锚点或为页面添加别名。
- 不修改外部 HTTP、GitHub、npm 和图片链接。
- 构建时输出站内链接清单，检查每个目标页面和目标锚点都存在。

使用 `components-pro/table/index.zh-CN.md` 到 `components-pro/data-set/index.zh-CN.md#Field-Props` 的链接作为固定测试用例。

## 6. 阶段三：demo 适配器和组件页面

### 6.1 demo Markdown 数据模型

读取 `components/*/demo/*.md` 和 `components-pro/*/demo/*.md`，输出以下统一数据。

```ts
type DemoData = {
  id: string;
  file: string;
  order: number;
  title: string | { 'zh-CN': string; 'en-US': string };
  content: string | { 'zh-CN': string; 'en-US': string };
  source: string;
  style?: string;
  iframe?: number | string;
  across?: boolean;
  preview?: boolean;
  only?: boolean;
  cols?: 1 | 2;
};
```

解析器应兼容现有 front matter、四反引号 JSX 代码块、普通三反引号 JSX 代码块、CSS/Less 代码块、`mountNode`、`document.getElementById('container')` 和现有 demo 的 Mock import。解析失败必须输出文件名、代码块位置和可读错误，不得静默丢失 demo。

### 6.2 React 19 demo 编译

不要逐篇手改 798 个 demo 的挂载入口。新建 Babel 插件或等价 AST 转换器，只对站点生成的虚拟 demo 模块生效。

- 将 `ReactDOM.render(<App />, mountNode)` 转换为站点可以渲染的组件导出。
- 支持第二参数是 `mountNode`、DOM 查询结果或其他现有容器表达式。
- 保留 demo 中 `React.useMemo`、MobX、DataSet、异步请求和事件逻辑。
- demo 代码中的 `import { ... } from 'choerodon-ui'` 和 `import { ... } from 'choerodon-ui/pro'` 原样保留。
- 站点内部使用 `createRoot` 或 dumi 预览器的 React 19 入口，不能在新站点内部调用 React 16 `ReactDOM.render`。
- 适配器对不能自动转换的文件报错并列出文件名，禁止用空组件替代。

保留 `tools/jest/demoPreprocessor.js` 的解析和 import 处理思路，但不要让站点运行时依赖旧站点的 BiSheng 包。

### 6.3 组件页

自定义 dumi 主题中的 `ComponentPage`，保持现有信息顺序。

1. 页面标题、subtitle、编辑链接和说明。
2. 目录和 demo 锚点。
3. 按 `order` 排序的 demo 卡片。
4. demo 实时预览、CSS/Less 作用域、源码展开、复制和刷新。
5. API Markdown 内容。
6. 上一篇、下一篇和页脚。

`cols: 1` 的页面使用单栏。其他页面按现站规则使用双栏。只在 demo 被滚动到附近时加载重 demo，刷新按钮要能重新创建 demo 实例。

### 6.4 文章页和首页

自定义 `ArticlePage` 渲染普通文章的标题、说明、目录、内容、时间线和 API 区域。首页单独实现为 `HomePage`，迁移现有 Logo、Banner、Feature、开始使用、页脚和语言切换行为。首页要同时提供 `/` 和 `/index-cn`。

顶部导航至少保留首页、国内镜像、文档、组件、Pro 组件、语言切换和版本选择。版本选择如果没有对应历史静态站点，保留现有显示和链接语义，不能创建虚假的版本页面。

## 7. 阶段四：CSS、Mock 和 iframe

### 7.1 CSS 和 Less

迁移现站的主题 Less 和组件样式加载方式。demo 解析器提取的 CSS/Less 要同时用于预览和源码显示。

- 普通预览将 demo style 注入 demo 容器或使用唯一 demo ID 作用域。
- 删除现站用于隔离的 `#<demo-id>` 前缀时，要同步更新预览和展示代码，不能只修改其中一处。
- Less 代码块要在 demo iframe 的独立构建器中可编译。
- 组件修改后，组件 Less、站点主题 Less 和 demo Less 都要触发自动整页刷新。
- 迁移 `scripts/generateColorLess.js` 的颜色变量能力到 `site-new`。生成文件放到站点输出目录，不再引用 `site/legacy-build/resolve.js`。

### 7.2 Mock 和 Provider

迁移 `site/theme/mock` 到 `site-new/src/mocks`，在站点 Layout 和独立 iframe 入口都按需初始化。保留 `ConfigProvider`、`LocaleProvider`、Pro `localeContext`、`ModalProvider`、Moment locale 和 MobX `enforceActions` 配置。

Mock 初始化必须只在浏览器 demo 环境启用。服务端静态构建不能因为访问 `window`、`XMLHttpRequest` 或 DOM 而失败。

### 7.3 iframe 类型

至少实现以下两种模式。

- **普通 iframe。** 每个带 `iframe: 200` 的 demo 生成独立 demo URL，iframe 具有 front matter 指定高度，加载同一份 React 19、组件样式、语言和 Mock 环境。
- **`across: true` iframe。** 保留现站的独立路由语义。外层页面负责提供独立 iframe 容器和顶层样式，内层页面初始化组件 Provider。不能把这种 demo 改成普通内联预览。

dumi 2.x 的预览插件支持 `iframe` 模式和独立编译环境。先验证插件的 iframe 入口能否接收现有自定义 demo 数据。如果不能，使用 `site-new/src/components/IframeDemo` 和自定义 `/iframe/:demo/*` 路由，复用相同的 demo 编译器。普通 iframe 与 `across` iframe 都要有独立页面级测试。

iframe 中不允许引用旧站的 `bisheng/collect`、旧 React UMD 或旧主题上下文。iframe 的组件 import 仍然必须是 `choerodon-ui` 和 `choerodon-ui/pro`。

## 8. 阶段五：自动整页刷新

开发更新是本次迁移的硬性验收项：每次变更都应等待 Webpack 编译成功，再自动整页刷新并显示新内容；不能用编译错误后的页面状态判定通过。

### 8.1 必须监听的输入

- `components/**/*.tsx`、`components/**/*.ts`、`components/**/*.less`。
- `components-pro/**/*.tsx`、`components-pro/**/*.ts`、`components-pro/**/*.less`。
- `components/**/index.*.md`、`components-pro/**/index.*.md`。
- `components/**/demo/*.md`、`components-pro/**/demo/*.md`。
- `docs/**/*.md`、`CHANGELOG.*.md`。
- `site-new` 自身的主题、解析器、配置、样式和 Mock 文件。

### 8.2 实现要求

- dumi 开发服务器监听根目录的文档和组件目录，不使用只扫描一次的构建脚本。
- 文档索引器和 demo 解析器在文件新增、修改、删除时清理缓存并触发模块更新。
- 组件源码通过 alias 进入 Webpack 依赖图。修改组件源码或样式并编译成功后，浏览器整页刷新，demo 显示新结果。
- 修改 API Markdown 并编译成功后，浏览器整页刷新，文章、侧栏、目录和 API 链接显示新结果。
- 修改 demo Markdown 或样式并编译成功后，浏览器整页刷新，demo 卡片、代码和运行预览显示新内容。
- 解析错误显示在浏览器编译错误层和终端日志中，修复后可以恢复自动整页刷新。

### 8.3 自动整页刷新验收脚本

使用 `npm --prefix site-new run check:hmr` 运行自动检查，至少覆盖以下内容。

1. 启动开发服务器并等待 HTTP 健康检查。
2. 打开基础 Button 页面，修改 demo 文件中的可识别文本，确认浏览器 DOM 更新。
3. 修改 Button API 文件中的可识别标题，确认文章区域更新。
4. 修改 Button 组件 TSX 或 Less，确认 demo 结果和样式更新。
5. 新增和删除一个临时 demo，确认卡片列表更新。
6. 修改 iframe demo，确认 iframe 内容更新或重新加载到新版本。
7. 恢复测试文件并确认其内容及 Git 状态与检查前一致。

如果环境没有自动化浏览器，至少提供 `check:manual`，输出逐项操作、预期 DOM 文本和失败诊断。手动验收需确认编译成功后自动整页刷新，并核对更新后的页面内容。

## 9. 阶段六：独立构建、发布和兼容入口

### 9.1 独立入口

实现 `site-new/scripts/start.js` 和 `site-new/scripts/build.js`。它们从仓库根目录解析组件源码和文档，但安装、配置、主题和构建器都来自 `site-new`。

- 开发命令只启动 dumi 2.x。
- 生产命令先生成颜色变量和路由索引，再执行 dumi 静态构建。
- 构建失败返回非零状态，并输出具体 Markdown、组件或 demo 文件。
- 构建目录可以先使用根 `_site-new`，不要覆盖旧 `_site`。
- 支持 `BROWSER=none`、端口、部署前缀和 Node 20。

### 9.2 生产 URL

构建后检查以下文件或等价静态页面都存在。

```text
_site-new/index.html
_site-new/index-cn.html
_site-new/docs/react/introduce.html
_site-new/docs/react/introduce-cn.html
_site-new/components/button/index.html 或兼容的 button 页面入口
_site-new/components/button-cn/index.html 或兼容的 button 中文入口
_site-new/components-pro/data-set/index.html
_site-new/components-pro/data-set-cn/index.html
_site-new/404.html
```

实际文件名以 dumi 的静态输出为准，但 URL 访问结果必须与第 2.2 节一致。发布到 `/choerodon-ui/` 后，资源、图片、样式、iframe 和 API 链接都不能退回根域名。

### 9.3 外部 demo 操作

新站不接入 CodePen、CodeSandbox 和 StackBlitz。demo 保留站内预览、独立页面和源码复制，外部平台导出不列入验收。

## 10. 验收操作和验收矩阵

### 10.1 使用根目录命令进行手动验收

根 `package.json` 的默认 `start`、`site` 和 `site-dev` 指向 `site-new`。`predeploy` 执行 `npm run site` 构建新站，`deploy` 配置为 `gh-pages -d _site-new`。CI 文档站任务安装新站依赖后构建新站。本次只核对本地配置和产物，不执行正式部署；`site/` 及其已有修改原样保留。重复的新站别名及 `start:legacy`、`site:legacy`、`install:legacy` 根别名已移除。

1. 按 [站点使用说明](./README.md) 安装根目录及站点依赖，回到根目录执行 `npm start`，确认终端启动的是 `site-new` 的 dumi 开发服务器。
2. 打开启动日志给出的地址，手动检查第 10.2 节中的首页、文档、基础组件、Pro 组件和 iframe。实际点击语言切换、API 深链接和独立 demo 入口，并在该站点验证文件保存后的自动整页刷新。
3. 从根目录执行 `npm run site` 和 `npm run site:new:check`，验证默认构建和自动检查。用本地静态服务挂载新站产物，直接打开并刷新部署前缀下的深链接。

### 10.2 验收矩阵

按以下矩阵逐项检查命令、页面或浏览器行为。`site-new/README.md` 维护贡献者可以复用的操作说明和检查命令。

| 类别 | 必测内容 |
| --- | --- |
| 安装 | 根目录 `npm run install:site-new` 已通过。CI 环境需单独验证，React 安装去重仍待完成 |
| 开发 | 从仓库根目录执行 `npm start` 启动新站，按终端地址手动打开页面，终端无解析错误 |
| 首页 | `/`、`/index-cn`、Logo、Banner、移动端导航、语言切换 |
| 文档 | `/docs/react/introduce-cn`、`/docs/react/introduce`、目录、时间线、代码块和外链 |
| 组件 | `/components/button-cn/`、`/components/button/`、说明、demo、源码、复制、刷新、API |
| Pro | `/components-pro/data-set-cn/`、`/components-pro/data-set/`、长 API、DataSet 和 Table demo |
| 双语 | 中英文标题、说明、导航、API、demo 内容和语言切换 |
| API | `/components/configure#API`、`/components-pro/data-set-cn/#Field-Props`、相对链接和旧锚点 |
| Demo | 直接 import `choerodon-ui`、`choerodon-ui/pro`，React 19 入口，普通 JSX、异步和 MobX demo |
| CSS | 70 个含 CSS/Less 的 demo 至少抽样基础、Pro、嵌套选择器和 Less import |
| iframe | 15 个 iframe 高度 demo、10 个 `across` demo，独立 URL 和弹窗行为 |
| Mock | DataSet、Tree、LOV、Upload、Attachment、SecretField 和性能 demo |
| 自动整页刷新 | 修改组件 TSX/Less、demo Markdown、API Markdown、主题 Less，新增和删除 demo |
| 构建 | 从仓库根目录执行 `npm run site` 成功，`/choerodon-ui/` 部署前缀和所有深链接可刷新 |
| React 19 | `createRoot`、事件、StrictMode 兼容性和所有 Provider 初始化无 React 16 运行时 |
| 回归 | 旧站抽样页面截图或 DOM 对比，关键页面无明显布局和行为回退 |

最低抽样集合必须包含基础 Button、基础 Table、Pro DataSet、Pro Table、Modal across iframe、带 Less 的 demo、带 Mock 的 demo 和一个普通文章页。

## 11. 阶段七：验收通过条件

第 10.1 节完成根目录命令切换后，用以下条件判断验收是否通过。

- 从根目录执行 `npm start` 启动新站，并完成第 10.2 节的手动页面验收。
- 从根目录执行 `npm run site` 构建成功，`npm run site:new:check` 检查通过。
- 自动整页刷新验收覆盖组件 TSX、Less、demo Markdown、API Markdown、新增 demo 和删除 demo。
- 旧 URL、中文 URL、API 锚点和 iframe URL 全部通过链接检查。
- 关键页面在开发和静态构建两种模式下都通过。
- 已按第 10.2 节完成旧站抽样页面对照，关键页面无明显布局和行为回退。
- 迁移过程中产生的临时 demo、截图、缓存和中间文件已清理。

## 12. 阶段八：维护站点 README

`site-new/README.md` 面向站点使用者和贡献者，按实际代码和命令维护。保留可复用的检查命令，不要求在 README 中保留验收结果、历史复核记录或临时日志路径。至少包含以下内容。

1. dumi 版本、Node 版本、安装命令和根目录依赖解析规则。
2. 从仓库根目录执行 `npm start`、`npm run site`、`npm run site:new:check` 的使用方式，以及保留的辅助命令。
3. `site-new`、`components`、`components-pro`、`docs` 和 `site-new/src` 的职责。
4. 如何新增或修改 API 中英文 Markdown。
5. 如何新增或修改 demo，包含 front matter、双语说明、JSX、CSS/Less、Mock 和 iframe 示例。
6. 为什么 demo 中必须继续使用 `choerodon-ui` 和 `choerodon-ui/pro`。
7. API 链接、语言后缀、标题锚点和部署前缀规则。
8. 自动整页刷新范围和自动整页刷新失败时查看的日志、缓存和检查命令。
9. React 19、Provider、MobX、Less 和 iframe 的约束。
10. 发布目录、静态部署路径和版本页面。
11. 常见错误的处理方式，尤其是重复 React、别名解析、demo AST 转换、iframe 编译和 API 链接。
12. 维护可复用的开发、使用与检查说明；验收结果另行记录，不写入使用 README。

## 13. 根目录工作流与旧站退役

旧站 `site/` 暂时保留。新站稳定并满足退役条件后，另行提交旧站清理。正式部署按现有发布流程执行。

### 13.1 更新 CI、根文档和必要调用链

本次将 CI 文档站任务、根级当前使用说明及测试和组件 dist 所需的 Mock 引用切换到 `site-new`。组件库 `dist`、npm 发布流程和仍由保留旧站入口调用的辅助脚本维持各自职责。执行中确认生产构建与站点路由；不清理 `site/legacy-build`、`site/bisheng.config.js` 或 BiSheng 依赖链，不执行部署。

### 13.2 旧站删除条件

只有以下条件全部满足，才可以删除 `site`。

- 新站默认命令连续完成一次干净安装、开发启动、自动整页刷新检查和生产构建。
- 关键 URL、深链接、API 锚点、双语页面、iframe 和 Mock 通过验收矩阵。
- CI 和发布流程不再读取 `site` 下任何文件。
- `rg` 检查不存在运行时引用：`site/theme`、`site/legacy-build`、`site/bisheng.config.js`、`bisheng`、`install:legacy`。
- `tests/utils.js`、站点检查和开发文档中的旧 mock 或主题 import 已迁移到 `site-new`。
- `site-new/README.md` 已完成并能让新贡献者独立启动站点和修改 demo。

### 13.3 新站稳定后的清理与回归

删除 `site` 目录、旧的 legacy 安装脚本、旧站专用测试和不再使用的根脚本。删除前执行一次 `git status` 和引用扫描，确认没有误删组件源码或文档。删除后再执行根目录测试、TypeScript 检查、静态站点构建和链接检查。

最终提交应明确记录以下内容。

- dumi 版本和 React 19 版本。
- `site-new` 的安装、开发和构建命令。
- 旧站删除的提交范围。
- 关键 URL 和 iframe 验收结果。
- 已知限制及其跟踪位置。

## 14. 执行顺序摘要

```text
盘点现站行为
  -> 创建 site-new 独立包
  -> 配置 dumi、React 19、别名和 Less
  -> 接入双语 API、文章和 URL
  -> 接入 demo 解析和 React 19 AST 转换
  -> 实现组件页、文章页和首页
  -> 实现 CSS、Mock、普通 iframe 和 across iframe
  -> 接通文档、组件、样式和 demo 的自动整页刷新
  -> 切换根目录默认命令，用 npm start 启动新站做手动验收
  -> 通过开发、构建、链接、iframe 和回归验收
  -> 生成 site-new/README.md
  -> 本次：切换根目录工作流、CI 和当前文档，保留 site/
  -> 新站稳定并满足退役条件后，另行删除旧站
```

任何阶段出现编译失败、页面缺失、链接失效、iframe 行为回退或自动整页刷新失效，都回到对应阶段修复。不能通过删除 demo、关闭自动整页刷新、把组件 import 改成相对路径或绕过静态构建来降低验收标准。
