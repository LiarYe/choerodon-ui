const base = require('./.jest');

module.exports = {
  ...base,
  testPathIgnorePatterns: base.testPathIgnorePatterns.filter(pattern => pattern !== '<rootDir>/tests/mobx/mobx-source-alias\\.test\\.js$'),
  moduleNameMapper: {
    ...base.moduleNameMapper,
    '^choerodon-ui$': '<rootDir>/components/index.tsx',
    '^choerodon-ui/lib$': '<rootDir>/components/index.tsx',
    '^choerodon-ui/es$': '<rootDir>/components/index.tsx',
    '^choerodon-ui/es/(.*)$': '<rootDir>/components/$1',
    '^choerodon-ui/pro$': '<rootDir>/components-pro/index.tsx',
    '^choerodon-ui/pro/lib$': '<rootDir>/components-pro/index.tsx',
    '^choerodon-ui/pro/es$': '<rootDir>/components-pro/index.tsx',
    '^choerodon-ui/pro/es/(.*)$': '<rootDir>/components-pro/$1',
  },
};
