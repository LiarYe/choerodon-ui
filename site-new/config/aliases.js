const path = require('path');
const { createRequire } = require('module');

const root = path.resolve(__dirname, '../..');
const rootRequire = createRequire(path.join(root, 'package.json'));
const source = (name) => path.join(root, name);
const alias = {
  'choerodon-ui$': source('components/index.tsx'),
  'choerodon-ui/pro$': source('components-pro/index.tsx'),
  'choerodon-ui/lib': source('components'),
  'choerodon-ui/pro/lib': source('components-pro'),
  'choerodon-ui/dataset': source('components-dataset'),
  'choerodon-ui/shared': source('components-shared'),
};

for (const name of ['react', 'react-dom', 'react-is', 'mobx', 'mobx-react', 'mobx-react-lite', 'moment', 'lodash', 'quill', 'react-quill-new']) {
  alias[name] = path.dirname(rootRequire.resolve(`${name}/package.json`));
}

// Demo modules live outside the standalone site's node_modules lookup path.
for (const name of ['c7n-react-router-3', 'c7n-react-router-dom-5', 'react-infinite-scroller']) {
  alias[`${name}$`] = require.resolve(name);
}

module.exports = alias;
