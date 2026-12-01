const base = require('./jest.config.cjs');

const testMatch = [
  '<rootDir>/cases/components-pro/performance-table/selection.test.jsx',
  '<rootDir>/cases/components/typography/refs.test.tsx',
  '<rootDir>/cases/components/avatar/group.test.tsx',
  '<rootDir>/cases/components/form/statics.test.jsx',
  '<rootDir>/cases/components/calendar/year.test.jsx',
];

module.exports = {
  projects: [16, 19].map(major => ({
    ...base,
    ...(major === 16 && { resolver: undefined }),
    rootDir: __dirname,
    displayName: `react${major}`,
    testMatch,
    globals: { EXPECTED_REACT_MAJOR: major },
    moduleNameMapper: {
      ...base.moduleNameMapper,
      '^(react|react-dom)(/.*)?$': `${major === 16 ? '<rootDir>/..' : '<rootDir>'}/node_modules/$1$2`,
    },
  })),
};
