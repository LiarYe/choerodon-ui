const base = require('./.jest');

module.exports = {
  ...base,
  testEnvironment: 'node',
  setupFiles: [],
  testPathIgnorePatterns: ['/node_modules/'],
  testRegex: '\\.node\\.test\\.js$',
};
