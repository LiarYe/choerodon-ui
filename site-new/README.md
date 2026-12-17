# Choerodon UI 文档站点

新站 `site-new/` 是默认文档站，基于 dumi（`^2.4.57`），复用仓库根目录的 React 19、MobX、Less 和组件源码。旧站 `site/` 暂时保留，待新站稳定后删除。

使用 Node 20，从仓库根目录依次执行：

```sh
npm install
npm run install:site-new
npm start
```

`npm run install:site-new` 自动切换到站点目录，运行 `npm install --legacy-peer-deps --no-audit --no-fund`。依赖安装在 `site-new/node_modules`，锁文件维护在 `site-new/package-lock.json`。

## React 与 MobX 依赖

站点直接依赖使用 `^` 声明版本范围，站点独立的锁文件记录实际安装版本。安装时使用 `--legacy-peer-deps` 兼容旧路由依赖的 React peer 声明。当前 dumi 的 Umi 依赖会在 `site-new/node_modules` 安装 React 和 React DOM 18.3.1，仓库根目录安装的是 19.3.1。添加站点依赖时，优先复用根目录已有的运行时包。

| 解析方式 | 当前结果 |
| --- | --- |
| Webpack 打包浏览器页面和 demo | [站点别名](./config/aliases.js) 将 `react`、`react-dom`、`react-is` 和 MobX 系列指向根目录，React 和 React DOM 使用 19.3.1。 |
| Node 从 `site-new` 直接解析 | `react` 和 `react-dom` 命中站点本地的 18.3.1。`mobx`、`mobx-react` 和 `mobx-react-lite` 向上解析到仓库根目录。 |

从仓库根目录运行以下命令，可分别检查 Webpack 别名、实际安装树和站点目录下的 Node 解析结果。

```sh
npm run site:new:check
npm --prefix site-new ls react react-dom react-is mobx mobx-react mobx-react-lite --all
node -e "const siteRequire = require('module').createRequire(require('path').resolve('site-new/package.json')); console.log(siteRequire.resolve('react'), siteRequire('react').version)"
```

Breadcrumb 示例与 Dumi 共用 React Router 6。实际安装树仍有独立的 React 18，迁移计划中的 React 安装去重项仍未通过。`npm run site:new:check` 目前也会在 dumi 版本断言处失败，检查脚本直接比较已安装版本 `2.4.57` 与声明范围 `^2.4.57`。[迁移验收矩阵](./MIGRATION_PLAN.md#102-验收矩阵)

默认检查设计用于校验别名路径、React 主版本和 demo 生成结果。修正版本断言后需重新验证这些检查项。开发服务器返回 HTTP 200 可确认路由可访问。浏览器实际加载的 `React.version` 仍需在页面运行时单独确认。

## 开发与构建

以下命令在仓库根目录运行。

| 命令 | 用途 |
| --- | --- |
| `npm start` | 启动开发服务，访问终端显示的地址。 |
| `npm run site` | 构建静态站和颜色变量文件到 `_site-new`。 |
| `npm run site:new:check` | 检查站点版本、共享依赖和源码别名。 |
| `npm run site:new:check -- --docs` | 检查文档链接和锚点。 |
| `npm --prefix site-new run serve:static` | 本地预览静态产物。 |
| `npm --prefix site-new run check:static` | 检查静态路由、资源和浏览器行为。 |
| `npm --prefix site-new run check:hmr` | 启动开发服务并用 Chromium 验证修改源码、样式和文档后的自动整页刷新。可通过 `HMR_BROWSER` 指定 Chrome、Chromium 或 Edge 的可执行文件。 |
| `npm --prefix site-new run check:manual` | 打印静态站与开发更新的手动验收步骤。没有自动化浏览器时可按步骤验证。 |

用 `HOST` 和 `PORT` 调整开发服务地址，设置 `BROWSER=none` 可关闭自动打开浏览器。保存组件源码、站点源码、样式、API 或 demo Markdown 后，开发服务器会重新编译。编译成功后，浏览器自动整页刷新。页面未更新时，先查看终端编译错误和浏览器 WebSocket 状态。

## 文档与路由

在 `components/` 或 `components-pro/` 对应组件目录中编辑 `index.zh-CN.md` 和 `index.en-US.md`。文章位于 `docs/react/` 和 `docs/spec/`，更新日志位于仓库根目录。站点配置、页面、解析适配器和 Mock 位于 `site-new/`。

中文文档路由使用 `-cn` 后缀，组件页保留尾斜杠，例如 `/components/button-cn/` 和 `/components/button/`。默认首页 `/` 显示英文，`/index-cn` 显示中文，`/index-en` 保留为英文兼容入口。引用 API 时保留目标标题锚点，例如 `/components-pro/data-set-cn/#Field-Props`。静态构建会生成 `_site-new/doc-links.json` 供排查链接问题。

## 编写 demo

在对应组件的 `demo/` 目录编辑 Markdown。用 `## zh-CN` 和 `## en-US` 写双语说明，用 JSX 或 TSX 代码块编写示例。新增示例使用 `react-dom/client` 的 `createRoot`，并在顶层调用 `createRoot(container).render(element)`。可选的 CSS 或 Less 代码块用于预览和源码展示。

如果样式需要在同一组件的多个普通 Demo 间复用，用 `[data-demo-component="/components/badge"] .head-example` 这样的选择器将样式限定在该组件的 Demo 容器内。站点会为组件页的 Demo 容器和独立预览容器设置 `data-demo-component`，属性值为不带 `-cn` 后缀和末尾斜杠的组件路径（`/components/<name>` 或 `/components-pro/<name>`）。

组件页和普通 Demo 的独立预览按相同顺序加载该组件所有可见普通 Demo 的 Markdown 样式。显式设置 `iframe` 或 `across` 的 Demo 在独立文档中加载自身的 Markdown 样式，不继承外层页面的 Demo 样式。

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

Render a button in an iframe.

```jsx
import { Button } from 'choerodon-ui';
import { createRoot } from 'react-dom/client';

createRoot(document.getElementById('container')).render(<Button className="example-button">OK</Button>);
```

```less
@example-spacing: 8px;
.example-button {
  margin-inline-end: @example-spacing;
}
```
````

基础组件和 Pro 组件分别从 `choerodon-ui` 和 `choerodon-ui/pro` 导入。站点通过别名解析到仓库根目录的组件源码。需要请求数据时，复用 `site-new/src/mocks/` 中的接口。直接导入性能数据时，从组件 demo 使用 `../../../site-new/src/mocks/performance-data/`。MobX 的可观察状态应在 action 中更新。

在 front matter 中设置 `iframe: 200` 可指定预览高度。独立地址为 `/iframe/<demo-id>/<组件路由>`。跨层弹窗示例使用 `across: true`，通过内外两层 iframe 运行。若 demo 编译失败，根据终端给出的文件名检查代码块、`createRoot` 调用、front matter 和 Less 导入。

## 部署

`npm run deploy` 会先运行 `npm run site`，再通过 `gh-pages` 发布 `_site-new`。生产前缀默认为 `/choerodon-ui/`，开发前缀默认为 `/`。部署到其他路径时，构建、运行 `serve:static` 和运行 `check:static` 时使用相同的 `SITE_BASE`，以便验证深链接、资源和 iframe。部署到域名根路径时，将 `SITE_BASE` 设置为 `/`。

版本选择器显示根包的当前版本。示例支持站内预览、独立页面和源码复制。

## 常见问题

- 出现 Hook 或 Context 错误时，执行 `npm run site:new:check` 核对 React、MobX 和组件源码别名。站点运行时通过根目录依赖初始化 ConfigProvider、LocaleProvider、ModalProvider、Moment 和 Pro locale。
- demo 转换失败时，按错误中的文件和位置检查顶层挂载调用。兼容已有 `ReactDOM.render(element, container)`，新增示例使用上面的 `createRoot` 写法。保留组件包导入可让站点别名、样式收集和测试预处理使用同一入口。
- Less 报错时，检查导入路径和变量定义。CSS/Less 代码块会按 demo ID 添加作用域，独立 iframe 也加载相同的组件样式。
- iframe 空白时，直接打开独立 demo 地址，检查终端编译结果及浏览器脚本、样式和 Mock 请求。`across` 示例在外层文档显示弹窗，需要内外层页面均加载完成。
- API 链接失效时，执行 `npm run site:new:check -- --docs`，按输出检查目标语言路由和标题锚点。
- 保存后未刷新时，先确认终端编译成功，再检查浏览器 WebSocket 连接。执行 `npm --prefix site-new run check:hmr` 可验证刷新链路。需要清理生成缓存时，先停止开发服务，再删除 `site-new/.dumi/tmp` 后重新启动。
