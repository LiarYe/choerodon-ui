# Choerodon UI

An enterprise-class UI design language and React-based implementation.

[中文 README](README-zh_CN.md)

## Features

- Extracted from the interactive language and visual style of enterprise-level medium and backstage products.
- A set of high-quality React components out of the box.
- Written in TypeScript with predictable static types.
- The whole package of development and design resources and tools.

## Environment Support

- Modern browsers. Internet Explorer (IE) is not supported.
- Server-side Rendering
- [Electron](http://electron.atom.io/)

## Install

```bash
npm install choerodon-ui --save
```

## Usage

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

And import style manually:

```jsx
import 'choerodon-ui/dist/choerodon-ui.css'; // or 'choerodon-ui/dist/choerodon-ui.less'
import 'choerodon-ui/dist/choerodon-ui-pro.css'; // or 'choerodon-ui/dist/choerodon-ui-pro.less'
```

Or [import components on demand](https://open-hand.github.io/choerodon-ui/docs/react/introduce#use-modularized-choerodon-ui).


## Internationalization

See [i18n](https://open-hand.github.io/choerodon-ui/docs/react/i18n).

## Links

- [Home page](https://open-hand.github.io/choerodon-ui/index-en)
- [Components](https://open-hand.github.io/choerodon-ui/components/button/)
- [Change Log](CHANGELOG.en-US.md)
- [Scaffold Market](http://scaffold.ant.design)
- [rc-components](http://react-component.github.io/)
- [Customize Theme](https://open-hand.github.io/choerodon-ui/docs/react/customize-theme)

## Local Development

```bash
$ git clone https://github.com/open-hand/choerodon-ui.git
$ cd choerodon-ui
$ npm install
$ npm run install:site-new
$ npm start
```

Open the address printed by `npm start`. Use `npm run site` to build the static documentation site into `_site-new`. See the [documentation site guide](site-new/README.md) for local development and preview commands.

## Unit tests

The test suite uses Jest and React Testing Library with React 19. Run `npm test` for the main suite or `npm test -- --scope=components/button` for one component. The [unit test guide](tests/README.md) covers test locations, commands, coverage, snapshot updates, and troubleshooting.

```bash
npm test
npm test -- --scope=components-pro
npm test -- --target=node
npm run test:mobx-source
```

Use `npm run test-all` for the build, lint and release checks. The [unit test migration plan](report/UNIT-TEST-MIGRATION-PLAN.md) records the migration and verification status.

## Deployment

On a fresh checkout, follow the steps above to install the root and site dependencies before deploying. The deployment command builds and publishes `_site-new`. The legacy `site/` directory will be removed once the new site is stable.

```bash
$ npm run deploy
```

## publish

```bash
$ npm run pub
```
