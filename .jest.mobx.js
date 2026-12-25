const base = require('./.jest');

module.exports = {
  ...base,
  displayName: 'mobx',
  testMatch: ['**/(mobx6-initialization|mobx-observer).test.js'],
};
