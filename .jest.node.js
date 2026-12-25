const base = require('./.jest');

module.exports = {
  ...base,
  displayName: 'node',
  testEnvironment: 'node',
  setupFiles: [],
  setupFilesAfterEnv: [],
  testPathIgnorePatterns: ['/node_modules/'],
  testMatch: [process.env.CHOERODON_TEST_SCOPE
    ? `<rootDir>/${process.env.CHOERODON_TEST_SCOPE}/**/*.node.test.[jt]s?(x)`
    : '**/*.node.test.[jt]s?(x)'],
};
