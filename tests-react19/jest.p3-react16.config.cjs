const base = require('./jest.config.cjs');

// Use the same ESM-capable test transformer but the root project's real Quill and React 16 pair.
module.exports = {
  ...base,
  resolver: undefined,
  roots: ['<rootDir>/legacy/rich-text', '<rootDir>/shared/rich-text'],
  moduleNameMapper: {
    ...base.moduleNameMapper,
    '^(react|react-dom)(/.*)?$': '<rootDir>/../node_modules/$1$2',
  },
};
