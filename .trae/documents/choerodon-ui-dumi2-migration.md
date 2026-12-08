# Choerodon UI 文档站迁移执行方案

## 背景

组件库已升级到 React 19，旧 BiSheng 站点仍依赖 webpack 4 和旧式 demo 挂载链路。以 `site-new/MIGRATION_PLAN.md` 第 4–12 节为验收依据，迁移到独立 dumi 2 站点。第 13 节不执行：不删除旧站、不清理旧入口、不改 CI 或执行正式发布。第 10.1 节明确要求的本地根脚本切换仍属于验收范围。

已只读盘点旧站配置、模板、图片、Mock 和构建入口。根目录已安装 React/React DOM 19.3.1、MobX 6.16.1 和 Less 3.10.3。已核对 dumi 官方配置中基于 Umi 4 的配置入口、Markdown 扫描及被动代码块模式；具体 locale 和插件行为以锁定版本验证为准。旧站的实际浏览器表现尚未采样，实施开始时保留对照记录，不把源码盘点当成视觉验收。

## 实施与阶段门槛

1. **基线与独立工程。** 对照 `site/bisheng.config.js`、`site/theme/index.js`、`site/theme/template` 及 `site/theme/static`，记录首页、组件页和 iframe 的实际表现。锁定稳定版 dumi 2，创建 `site-new/package.json`、锁文件、`.dumirc.ts` 和启停、构建、检查脚本。参考 `tools/getBabelCommonConfig.js` 验证 JSX/TSX、legacy decorators、Less npm import 与 Quill 兼容。根目录仅增加并行入口；用 `npm ls`、`require.resolve` 及实际模块图核对 React、React DOM、MobX 与组件源码的统一解析。以最小 Button 预览验证开发和生产编译，再接入全部内容。
2. **双语文档、路由和锚点。** 保留组件目录、文档目录及 changelog 原件。以同一索引驱动页面分类、排序、导航、语言切换和站内链接检查。先验证锁定版 dumi 的公开 locale 配置，不能原样输出旧路径时再生成明确的路由和静态别名。验证首页、文档、基础组件、Pro 组件和更新日志的旧 URL，重点验证 Pro Table 到 DataSet 的 `#Field-Props` 和 `#API` 深链接。
3. **demo 及主题。** 参考 `tools/jest/demoPreprocessor.js` 的解析思路，在 `site-new/src/adapters` 解析原 demo 的 metadata、双语说明、JSX 和 CSS/Less；对生成模块做 AST 转换，不批改 Markdown 中的包名 import。转换失败报告文件及位置，扫描全量 demo，不用空预览掩盖失败。参考 `site/theme/template/{Home,Layout,Content}` 迁移首页、导航、文章与组件页，验证单/双栏、源码展开、复制、刷新、API 和移动端布局。
4. **样式、Mock 和独立 demo。** 迁移选用的图片、主题样式、颜色变量生成和 Mock；Mock 只在浏览器 demo 中初始化。内联预览与 iframe 共用 demo 编译器；参考 `site/theme/template/Iframe/index.jsx` 保持普通 iframe 高度、`across` 外层与内层的职责及 Provider，实测 Modal 弹窗和 Mock 请求。
5. **HMR 和产物验收。** 根源码与 Less 进入 Webpack 依赖图；文档监听覆盖增删改和编译错误恢复。通过浏览器检查 TSX、Less、API、demo、主题与 iframe，主页面不得靠手工刷新；临时修改使用备份并恢复。生产构建输出 `_site-new`，用无 SPA 回退的本地静态服务验证 `/choerodon-ui/` 下深链接刷新、资源及 iframe，并核对链接清单和最低抽样集合。
6. **根命令切换与交付。** 并行入口通过开发和构建后，按第 10.1 节切换根 `start`、`site`、`site-dev` 并核对 `predeploy`/`deploy` 产物指向，不运行正式部署。复测 `npm run install:site-new`、`npm start`、`npm run site` 与 `npm run site:new:check`；验收通过后按实际命令、页面、结果和限制编写 `site-new/README.md`。若阶段未通过，记录阻塞并停在对应阶段，不跳过验收。
