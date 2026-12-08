# Choerodon UI 文档站点

本目录是基于 dumi 2 的文档与组件演示站点。站点配置、解析器、主题页面和 Mock 位于 `site-new`；组件及其 API 文档、demo 仍维护在仓库根目录对应目录中。

## 环境与安装

- dumi：`2.4.57`，版本锁定在 `site-new/package.json` 和 `site-new/package-lock.json`。
- React、React DOM 使用仓库根目录的 React 19；开发环境按项目要求使用 Node 20（项目未提供单独的 `.nvmrc` 版本声明）。
- 先在仓库根目录安装根项目依赖，再安装站点依赖：

```sh
npm ci
npm run install:site-new
```

`install:site-new` 转到站点目录执行 `npm ci --legacy-peer-deps --no-audit --no-fund`；该选项用于兼容旧示例依赖的 React Router 3 peer 声明。工具链锁文件含传递依赖 React 18；这不代表浏览器使用 React 18。站点配置通过根目录 `createRequire` 和 Webpack alias 解析根目录的 React、MobX、Moment、Lodash、Quill 等运行时依赖，以及 `choerodon-ui` 源码入口；不要在站点包另装这些根项目已有的运行时包。运行 `npm run site:new:check` 可核对锁定的 dumi 版本、React 19 和 alias 解析目标。

## 常用命令

以下命令均在**仓库根目录**执行：

| 命令 | 用途 |
| --- | --- |
| `npm start` | 启动新站 dumi 开发服务器；地址和编译信息见终端。可用 `BROWSER=none` 禁止自动打开浏览器。 |
| `npm run site` | 生成颜色 Less 并构建静态站到根目录 `_site-new`。 |
| `npm run site:new:check` | 检查站点版本、共享依赖和源码 alias。 |
| `npm run install:site-new` | 根据站点锁文件安装独立站点依赖。 |
| `npm run start:new` | 新站开发入口（与当前默认 `npm start` 等价）。 |
| `npm run site:new`、`npm run site-dev` | 新站构建别名，与 `npm run site` 等价。 |

站点目录内也可运行 `npm start`、`npm run build`、`npm run check`。辅助检查命令包括：

```sh
npm --prefix site-new run check:static  # 静态路由、资源、链接及浏览器检查
npm --prefix site-new run serve:static  # 以无 fallback 静态服务检查 _site-new
npm --prefix site-new run check:hmr     # 开发环境自动 HMR 检查
npm --prefix site-new run check:manual  # 输出手动验收步骤
```

部署前缀默认为生产 `/choerodon-ui/`、开发 `/`；构建时可用 `SITE_BASE` 覆盖。`PORT`、`HOST` 可用于调整开发服务地址，自动 HMR 检查另支持 `HMR_PORT`、`HMR_BROWSER`、`HMR_START_TIMEOUT_MS`、`HMR_COMPILE_TIMEOUT_MS` 和 `HMR_STEP_TIMEOUT_MS`；编译与页面更新分别计时。

## 目录职责

- `site-new/`：dumi 配置、路由和文档/demo 解析、站点页面、样式、Mock、构建及验收脚本。
- `components/`、`components-pro/`：基础与 Pro 组件源码；每个组件的双语 API Markdown 和 `demo/` 文件也在相应组件目录。
- `docs/`、根目录 `CHANGELOG.*.md`：站点文章、设计规范与中英文更新日志。
- `site-new/src/`：站点自己的页面和运行环境。`src/pages/` 实现文档、demo/iframe 页面；`src/adapters/` 适配旧 Markdown、demo 和 API 链接；`src/mocks/` 是浏览器演示 Mock；`src/pages/documentation.less` 是文档站样式。

## API 文档与路由

编辑组件目录中的 `index.zh-CN.md` 或 `index.en-US.md`，保留现有 front matter、API 内容和对应语言文件，不要将 API 文档移到站点目录。文章位于 `docs/react/`、`docs/spec/`，更新日志位于仓库根目录。保存后由开发服务器重新编译；检查终端及页面编译错误。

英文路由通常没有语言后缀，中文路由追加 `-cn`；组件页保留尾斜杠，例如 `/components/button/`、`/components/button-cn/`、`/components-pro/data-set/`、`/components-pro/data-set-cn/`。`/` 默认显示中文首页，`/index-cn` 同样可直达中文首页，英文首页为 `/index-en`。更新日志为 `/changelog` 与 `/changelog-cn`。文档正文中的旧站内链接会按当前语言和站点 base 转换；标题锚点应对应实际标题。验证关键 API 链接可用：`/components/configure#API`、`/components-pro/data-set-cn/#Field-Props`。站点构建时生成 `doc-links.json` 供文档链接检查。

生产构建的 `base`/`publicPath` 默认是 `/choerodon-ui/`，静态部署应挂载在此路径下；发布到其他路径时同时设置 `SITE_BASE`，并检查页面、静态资源和 iframe URL 均使用相同前缀。生产输出为根目录 `_site-new`，根脚本 `predeploy` 执行 `npm run site`，`deploy` 使用 `gh-pages -d _site-new`。

## 新增或修改 demo

在组件自己的 `demo/` 目录新建或编辑 Markdown，不要将示例移至 `site-new/src`。解析器读取 front matter（例如 `title`、`order`、`iframe`、`across`、`cols`、`preview`、`only`），支持 JSX/TSX 代码块、CSS/Less 代码块及双语说明。说明使用 `## zh-CN` 和 `## en-US` 小节。一个 demo 必须有一个顶层、双参数 `ReactDOM.render(element, container)` 调用；站点编译器会将其适配为 React 19 可渲染组件。可选 CSS/Less 会用于预览并随源码展示。

例如 `components/button/demo/iframe-example.md` 可以写成：

````markdown
---
title:
  zh-CN: 独立按钮
  en-US: Standalone button
order: 20
iframe: 200
---

## zh-CN

在独立 iframe 中显示按钮。

## en-US

Render a button in a standalone iframe.

```jsx
import React from 'react';
import { Button } from 'choerodon-ui';

ReactDOM.render(<Button className="example-button">OK</Button>, mountNode);
```

```less
.example-button {
  letter-spacing: 1px;
}
```
````

示例代码的组件导入必须保持包名形式：

```jsx
import { Button } from 'choerodon-ui';
import { DataSet, Table } from 'choerodon-ui/pro';
```

不要改为相对源码路径：alias 会将这些公共包名映射至根组件源码，供普通 demo、iframe 和生产构建共用。

需要数据时复用 `src/mocks/` 中已注册的接口。例如 LOV 分页示例可以请求 `/common/lov/dataset/LOV_CODE/10/1`，查看 `src/mocks/lov.js` 中对应的 10 条一页、第一页规则。若示例需要直接导入性能数据，新示例从 `../../../site-new/src/mocks/performance-data/` 引用相应文件。旧的 `../../../site/theme/mock/` 导入由编译器在生成模块时兼容。

`DemoEnvironment` 在浏览器中初始化 DataSet、Tree、LOV、Lookup、Upload、Attachment 和 SecretField Mock，再挂载预览。普通预览使用 `ConfigProvider`、`LocaleProvider` 和 `ModalProvider`，`across` 内层省略 `ModalProvider` 以保留跨层级行为。Moment locale 和 Pro `localeContext` 跟随页面语言；MobX 使用 `enforceActions: 'always'`，可观察状态的更新须在 action 中执行。Less 代码块使用根目录 Less，启用了 `~` npm import，编译后的 demo 样式以 demo ID 为作用域。

普通隔离示例可在 front matter 设置 `iframe: 200`（数值为 iframe 高度）；其独立页面为 `/iframe/<demo-id>/<组件路由>`。跨层级弹窗等必须保留 `across: true`，不可当作普通内联 demo；它使用外层和内层 iframe 协作，需通过独立 iframe 路由验证。构建器会检查 demo 代码结构，编译失败应依据终端中的文件名、行号和错误修正，不要用空组件替代失败示例。

## 开发、热更新与排障

开发服务器通过根源码 alias 纳入组件 TS/TSX/Less；文档路由插件监听 API、demo、文章和更新日志文件。组件源码/样式、API Markdown、demo Markdown、站点页面和样式的更改应由开发服务器更新。HMR 验收不应手工刷新页面来判定成功。

排查建议：

1. 查看启动终端中的首次编译错误和变更文件错误；修复语法或 demo AST 入口错误后等待重新编译。
2. 浏览器检查编译错误层、Console、Network 中资源与 WebSocket 状态；确认访问的是当前开发服务器而不是 `_site-new` 静态站。
3. 修改组件无法生效时运行 `npm run site:new:check`，确认 React/React DOM/MobX 解析至根目录、React 为 19，并确认 `choerodon-ui` alias 指向 `components/`、`choerodon-ui/pro` 指向 `components-pro/`。避免重复 React 导致 hook/runtime 冲突。
4. demo 解析或 iframe 错误时检查对应 Markdown 的 JSX/TSX 块、双参数挂载调用、front matter 与 Less import；普通 iframe 和 `across` 应分别检查其独立 URL。
5. API 链接异常时运行 `npm run site:new:check -- --docs` 检查目标与锚点。生产构建后可用 `npm --prefix site-new run check:static` 检查实际产物，并查看 `_site-new/doc-links.json`。
6. 构建结束后可运行 `npm --prefix site-new run check:hmr`，检查 Button 的 JSX、API 标题、组件 TSX、组件及站点 Less、demo 增删和 Modal iframe。普通页面用 `performance.timeOrigin` 确认页面没有重载；跨层级示例允许内层 iframe 重载。浏览器自动化启动失败时可用 `HMR_BROWSER` 指定 Chrome 或 Edge。手动操作见 `npm --prefix site-new run check:manual`。
7. 若 HMR 持续返回过期内容，先保留终端错误和浏览器日志。停止开发服务器后，可清理 dumi 开发生成目录 `site-new/.dumi/tmp`，重启确认是否能复现。

## 发布、版本与已知限制

版本选择器只列出根 `package.json` 中的当前组件库版本（`1.6.9`）。当前产物不包含历史版本页面。demo 卡片提供站内预览、独立页面和源码复制，尚未接入 CodePen、CodeSandbox 或 StackBlitz 导出。手动复制到外部 playground 时，需要自行配置已发布的组件包、兼容的 React/React DOM 及基础/Pro CSS，把示例的 `ReactDOM.render` 入口改成 React 19 的 `createRoot`，并补齐示例依赖的 Mock 或 iframe 环境。

发布故障时可重新部署上一次已验证的静态产物。需要回退到 BiSheng 时，用 `npm run install:legacy` 安装旧站依赖，再用 `npm run start:legacy` 本地对照，或用 `npm run site:legacy` 生成旧站 `_site`。发布旧站产物时使用实际部署流程并检查发布目录和前缀。当前 `npm run deploy` 会先构建新站再发布 `_site-new`。

## 验收记录（2026-12-08）

本轮修复后重新运行 `npm run site` 和 `npm run site:new:check -- --static`。在 `/choerodon-ui/` 下，无 fallback 的静态 HTTP 验收通过 **1858/1858**（含 1596 条独立 demo 路由），同一次真实浏览器验收通过 **13/13**。PerformanceTable 原先在 `componentDidUpdate` 中反复写入相同的 `shouldFixedColumn`，导致页面无法响应。改为仅在值变化时更新后，组件页和独立页均显示 `Id` 表头、`Florencio` 数据和预期的绝对定位样式。同一会话随后通过 DataSet、跨 iframe Modal 和 Alert 用例。

以下为此前各轮的验收记录。

| 检查 | 记录结果 |
| --- | --- |
| 安装与运行时 | `npm run install:site-new` 在仅复制清单与锁文件的临时目录中退出 0。原工作区执行 `npm run site:new:check` 退出 0，别名解析到根目录 React/React DOM 19.3.1、MobX 6.16.1 和组件源码，以及站点目录的 dumi 2.4.57。 |
| Demo 编译 | 修复后重新编译全部 798 个原始 demo，通过。其中 42 个使用代码围栏外单独成行的 `<style>`。Badge basic 的 CSS 含带 demo ID 的选择器、42px 宽度和 20px 右边距；浏览器计算样式另行验收。 |
| 文档和站内链接（`npm run site:new:check -- --docs`） | 检查了 256 篇文档和 540 个链接。其中 4 个引用指向原仓库缺失的设计文档 `stay`、`icon` 的中英文页面。固定用例为 Pro Table 至 `/components-pro/data-set-cn/#Field-Props`。 |
| 静态 HTTP（`npm --prefix site-new run check:static`） | 1857/1857 路由通过，涵盖首页、文档、组件、更新日志和独立 demo。 |
| 静态浏览器（`npm --prefix site-new run check:static`） | 修复 Badge 前为 10/10。可复核的入口包括 `/components/button/`、`/components-pro/data-set-cn/`、`/iframe/banner/components/alert/` 和 `/iframe/across-iframe/components-pro/modal/`。 |
| Mock | 验证了 26 个 Mock XHR。 |

中文默认首页和文档布局调整后，`npm run site` 构建成功。无 fallback 服务下，`/`、`/index-cn` 和 `/index-en` 分别返回各自的静态文件，1858/1858 条路由通过，其中包括 1596 条独立 demo 路由。浏览器全量运行通过 9/13，包含首页语言切换、窄屏导航、Button 工具栏、两种 Badge 样式与 Pro Table 分页。PerformanceTable 的 `Runtime.evaluate` 超时，同一浏览器随后执行 DataSet、跨层 Modal 和 Alert 也超时。日志见 `%TEMP%/c7n-dumi-ui-static.log`。

同一生产构建在独立 Edge 会话中定向复验 5/5 通过。DataSet 的 `toData` 输出首条记录 `name1`，Modal 从内层 iframe 打开外层弹窗，Alert 关闭后从四条减为三条并保留 `Warning text`。英文首页直达和刷新均显示 `Choerodon UI Features`，390×844 的 Button 页面可随窗口滚动 600px。该轮未加载 PerformanceTable。

修复后重新执行 `npm run site` 和 `npm run site:new:check -- --static`，静态路由通过 1858/1858，浏览器通过 13/13。PerformanceTable 的 `componentDidUpdate` 只在固定列状态变化时更新状态，避免重复触发组件更新。新的生产产物在组件页及独立 demo 页均通过表头 `Id`、数据 `Florencio` 和 Less 计算样式检查。

在 1440×1000 的桌面浏览器中，Button 与 Pro DataSet 页分别显示 63 个基础组件入口和 56 个 Pro 入口。正文滚动 800px 后，窗口、页头和左右栏位移均为 0px。点击目录可定位到 API 和 Field Props，两个示例的源码提示、展开和收起均通过。字体和间距按旧站样式调整，尚未进行截图逐像素对比。

上一次在仓库根目录执行 `npm run site`，Webpack 编译成功（5.39 分钟），生成 `_site-new`。此前构建日志为 `%TEMP%/c7n-dumi-root-build.log`（6.44 分钟），本轮为 `%TEMP%/c7n-dumi-site-current.log`。

新版 `npm --prefix site-new run check:static` 有 13 个浏览器用例：一轮通过静态路由 1857/1857（含 1596 个 iframe 路由）、浏览器 9/13（`%TEMP%/c7n-dumi-static-9of13.log`）。Badge basic 在组件页和独立页均验证了 42×42px 占位和 20px 右边距。重新构建后的完整运行是浏览器 4/13（`%TEMP%/c7n-dumi-static-current.log`），包括 Badge 独立页通过，但组件页超时。独立 Chrome 定向复验中，DataSet、Modal 跨 iframe、Alert 三项均通过（`%TEMP%/c7n-dumi-static-remaining.log`）；PerformanceTable 仍在 `Runtime.evaluate` 超时（`%TEMP%/c7n-dumi-static-performance.log`），表头、Mock 数据和 Less 样式没有验收通过。不同运行的结果不能合并为一次完整通过。

`npm --prefix site-new run check:hmr` 首轮通过 `/umi.js` 和 Button 首屏初始化，六项热更新均未通过（`%TEMP%/c7n-dumi-hmr-attempt1.log`）。第一次重试将 `HMR_STEP_TIMEOUT_MS` 从 45000 提高到 300000，脚本在写入 demo Markdown 后等待 300 秒超时并开始恢复样本，随后 webpack 才报告 `Compiled in 409091 ms (4749 modules)`。该轮后续 API 正文和目录检查通过。首项断言同时检查按钮和源码，当时没有分别记录两者的值，因而无法从这轮结果判断编译完成后 demo 是否成功热更新。第二次重试仅在开发模式跳过生成模块 `document-index.js` 的 Babel 转换，以 90000 ms 等待，首项仍超时；两轮重试均在确认首项失败后结束专用开发服务（`%TEMP%/c7n-dumi-hmr-attempt2.log`、`%TEMP%/c7n-dumi-hmr-attempt3.log`）。实验性配置已撤回，未继续重试。脚本确认样本字节与 Git 状态恢复，Button 与 Modal 样本无差异、无遗留临时 demo。