/* eslint-disable no-console -- This file provides instructions through the CLI. */
const base = `${(process.env.SITE_BASE || '/choerodon-ui/').replace(/\/$/, '')}/`;

console.log(`在仓库根目录运行以下步骤，记录浏览器地址、实际文本和终端错误。请先等生产构建完成，再修改 HMR 样本。保存每个样本的原始内容，逐项还原，保留已有本地修改。

生产静态站点
1. 执行 npm --prefix site-new run build，成功后执行 npm --prefix site-new run serve:static，打开 http://127.0.0.1:4173${base}。有 Chrome、Chromium 或 Edge 时，也可另行执行 npm --prefix site-new run check:static 自动验收。如设置 SITE_BASE，构建、检查和预览时使用相同值。
2. 默认首页应显示 Choerodon UI Features，点击简体中文进入 index-cn，显示 Choerodon UI 特性。点击 English 返回默认首页。直接打开并刷新 index-en，确认兼容入口仍显示英文。再打开并刷新前缀下的 docs/react/introduce-cn、components/button/、components-pro/data-set-cn/、changelog 和 iframe/across-iframe/components-pro/modal/。检查页面标题和语言切换。不存在的路由或脚本应返回 HTTP 404。
3. 打开 components/configure#API 与 components-pro/data-set-cn/#Field-Props，在控制台运行 document.getElementById(decodeURIComponent(location.hash.slice(1)))，应得到对应标题或其锚点。检查 Network 中同源 JS、CSS、字体、图片、iframe 和 API 导航均使用 ${base}。
4. 打开基础 Table、Pro Table、Pro DataSet、Modal across iframe 和普通 introduce 文章。滚动到 demo，检查有样式和 Mock 数据的样本。点击查看源码、复制代码、刷新示例、语言切换；在 across iframe 中点击 Open，应出现弹窗。记录与旧站相同页面的差异。

开发热更新（各项保存后不要手动刷新）
5. 执行 npm --prefix site-new start，使用日志中的地址打开 /components/button/ 并滚动到 Type。保留 DevTools 的 Network 日志，记录 performance.timeOrigin。每次成功编译后应自动整页刷新：timeOrigin 改变且导航类型为 reload，更新内容随后可见。自动验收可另行执行 npm --prefix site-new run check:hmr。
6. 在 components/button/demo/basic.md 把 JSX 的 Rasied 改为 HMR-DEMO。当前 Type 预览按钮和展开的源码应同时显示 HMR-DEMO。还原。
7. 在 components/button/index.en-US.md 把 ## When To Use 改为 ## HMR-API。文章标题与右侧目录应同时显示 HMR-API。还原。
8. 在 components/button/Button.tsx 的 <ComponentProp> 上临时添加 data-c7n-hmr="tsx"。Elements 面板中 Type 预览按钮应出现该属性。还原。
9. 在 components/button/style/index.less 末尾添加 .c7n-btn { outline: 3px solid magenta !important; }。预览按钮应出现 3px 洋红色轮廓。还原后，在 site-new/src/pages/documentation.less 为 .c7n-doc-content h1 临时添加同样轮廓，检查标题变化并还原。
10. 将 basic.md 复制为同目录此前不存在的 hmr-manual.md，在新文件中将 en-US: Type 改为 en-US: HMR-ADDED。当前列表应出现 HMR-ADDED 卡片和对应目录项。删除该临时文件后两者应自动消失。
11. 打开 /iframe/across-iframe/components-pro/modal/。在 components-pro/modal/demo/across-iframe.md 把 JSX 按钮 Open 改为 HMR-FRAME。顶层页面应自动重新加载，嵌套 iframe 内的按钮应显示 HMR-FRAME。还原后确认恢复 Open。
12. 若失败，记录未更新的 DOM、performance.timeOrigin、浏览器编译错误层、开发终端中对应文件的编译结果和 Network 的 WebSocket/资源状态。对样本运行 git diff 和 git status --short，与开始前对照，确认临时 demo 已删除。

按迁移计划第 11 节完成根目录入口和旧站对照验收。站点的开发与使用命令见 site-new/README.md。`);
