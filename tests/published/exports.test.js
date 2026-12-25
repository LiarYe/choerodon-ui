import pkg from '../../package.json';

const testDist = process.env.LIB_DIR === 'dist';
const testCompiled = ['lib', 'es'].includes(process.env.LIB_DIR);

describe('choerodon-ui dist files', () => {
  // https://github.com/ant-design/ant-design/issues/1638
  // https://github.com/ant-design/ant-design/issues/1968
  it('exports modules correctly', () => {
    /* eslint-disable global-require */
    const choerodon = testDist
      ? require('../../dist/choerodon-ui')
      : testCompiled ? require('choerodon-ui') : require('../../components');
    /* eslint-enable global-require */
    expect(Object.keys(choerodon).sort()).toMatchSnapshot();
  });

  it('exports modules component-pro correctly', () => {
    if (testDist) {
      const script = document.createElement('script');
      script.src = '/dist/choerodon-ui-pro.js';
      // Webpack uses the script URL to resolve the bundle's lazy chunks.
      document.head.appendChild(script);
      try {
        // eslint-disable-next-line global-require
        expect(Object.keys(require('../../dist/choerodon-ui-pro')).sort()).toMatchSnapshot();
      } finally {
        script.remove();
      }
    } else {
      // eslint-disable-next-line global-require
      const choerodon = testCompiled ? require('choerodon-ui/pro') : require('../../components-pro');
      expect(Object.keys(choerodon).sort()).toMatchSnapshot();
    }
  });

  // https://github.com/ant-design/ant-design/issues/1970
  // https://github.com/ant-design/ant-design/issues/1804
  if (testDist) {
    it('should have choerodon-ui.version', () => {
      const choerodon = require('../../dist/choerodon-ui'); // eslint-disable-line global-require
      expect(choerodon.version).toBe(pkg.version);
    });
  }
});
