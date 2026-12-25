# Choerodon UI

一套企业级的 UI 设计语言和 React 实现。

[README in English](README.md)

## 特性

- 提炼自企业级中后台产品的交互语言和视觉风格。
- 开箱即用的高质量 React 组件。
- 使用 TypeScript 构建，提供完整的类型定义文件。
- 全链路开发和设计工具体系。

## 支持环境

- 现代浏览器，不支持 Internet Explorer（IE）。
- 支持服务端渲染。
- [Electron](http://electron.atom.io/)

## 安装

```bash
npm install choerodon-ui --save
```

## 示例

```jsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { DatePicker } from 'choerodon-ui';
import { Table } from 'choerodon-ui/pro';

createRoot(mountNode).render(
  <>
    <DatePicker />
    <Table />
  </>
);
```

引入样式：

```jsx
import 'choerodon-ui/dist/choerodon-ui.css'; // or 'choerodon-ui/dist/choerodon-ui.less'
import 'choerodon-ui/dist/choerodon-ui-pro.css'; // or 'choerodon-ui/dist/choerodon-ui-pro.less'
```

你也可以[按需加载组件](https://open-hand.github.io/choerodon-ui/docs/react/introduce-cn#%E6%8C%89%E9%9C%80%E5%8A%A0%E8%BD%BD)。


## 国际化

参考 [国际化文档](https://open-hand.github.io/choerodon-ui/docs/react/i18n-cn)。

## 链接

- [首页](https://open-hand.github.io/choerodon-ui/)
- [组件库](https://open-hand.github.io/choerodon-ui/components/button-cn/)
- [更新日志](CHANGELOG.en-US.md)
- [脚手架市场](http://scaffold.ant.design)
- [React 底层基础组件](http://react-component.github.io/)
- [定制主题](https://open-hand.github.io/choerodon-ui/docs/react/customize-theme-cn)

## 本地开发

```bash
$ git clone https://github.com/open-hand/choerodon-ui.git
$ cd choerodon-ui
$ npm install
$ npm run install:site-new
$ npm start
```

启动后访问 `npm start` 在终端显示的地址。运行 `npm run site` 将文档站构建到 `_site-new`。开发与本地预览命令见[文档站使用说明](site-new/README.md)。

## 单元测试

React 19 单测使用 Jest 和 React Testing Library。运行 `npm test` 执行主套件，或用 `npm test -- --scope=components/button` 单独验证组件。目录约定、测试写法、覆盖率、快照和排查方法见[单测维护指南](tests/README.md)。

```bash
npm test
npm test -- --scope=components-pro
npm test -- --target=node
npm run test:mobx-source
```

运行 `npm run test-all` 检查构建、lint 和发布产物。迁移进度和复验记录见[单元测试迁移计划](report/UNIT-TEST-MIGRATION-PLAN.md)。

## 部署

首次部署前，按上面的步骤安装根目录及新站依赖。部署命令会构建并发布 `_site-new`。旧站 `site/` 暂时保留，待新站稳定后删除。

```bash
$ npm run deploy
```

## 发布

```bash
$ npm run pub
```
