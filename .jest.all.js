const source = require('./.jest');

module.exports = {
  projects: ['<rootDir>/.jest.js', '<rootDir>/.jest.node.js'],
  collectCoverageFrom: source.collectCoverageFrom,
};
