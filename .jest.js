const legacy = require('./tests/legacy-renderer');

const libDir = process.env.LIB_DIR;
process.stderr.write(`[root Jest] ${legacy.files.length} React 16 renderer suites isolated; node scripts/test-react16.js --list for paths and reproduction.\n`);

const transformIgnorePatterns = [
  '/dist/',
  'node_modules/[^/]+?/(?!(es|node_modules)/)', // Ignore modules without es dir
];
module.exports = {
  verbose: true,
  // tools/tests contains standalone Node contracts, not Jest suites.
  roots: ['components', 'components-pro', 'components-dataset', 'components-shared', 'tests'].map(dir => `<rootDir>/${dir}`),
  testURL: 'http://localhost',
  setupFiles: ['./tests/setup.js'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'md'],
  modulePathIgnorePatterns: ['/_site/', '<rootDir>/tests-react19/'],
  moduleNameMapper: {
    '\\.(css|scss|less)$': 'identity-obj-proxy',
    ...(!libDir || libDir === 'components' ? {
      '^choerodon-ui/lib/(.*)$': '<rootDir>/components/$1',
      '^choerodon-ui/pro/lib/(.*)$': '<rootDir>/components-pro/$1',
      '^choerodon-ui/shared$': '<rootDir>/components-shared/index.ts',
      '^choerodon-ui/shared/(.*)$': '<rootDir>/components-shared/$1',
    } : {}),
    '^choerodon-ui/dataset$': '<rootDir>/components-dataset/index.ts',
    '^choerodon-ui/dataset/(.*)$': '<rootDir>/components-dataset/$1',
  },
  // The source-alias contract runs with .jest.mobx-source.js, not the default resolver.
  testPathIgnorePatterns: ['<rootDir>/tests/mobx-source-alias\\.test\\.js$', '/node_modules/', 'dekko', 'node', ...legacy.files.map(file => `<rootDir>/${file.replace(/\./g, '\\.')}$`)],
  transform: {
    '\\.tsx?$': './tools/jest/codePreprocessor',
    '\\.jsx?$': './tools/jest/codePreprocessor',
    '\\.md$': './tools/jest/demoPreprocessor',
  },
  testRegex: libDir === 'dist' ? 'tests[/\\\\]index\\.test\\.js$' : '.*\\.test\\.js$',
  collectCoverageFrom: [
    'components/**/*.{ts,tsx}',
    '!components/*/style/index.tsx',
    '!components/style/index.tsx',
    '!components/*/locale/index.tsx',
    '!components/*/__tests__/**/type.tsx',
    '!components/**/*/interface.{ts,tsx}',
    'components-pro/**/*.{ts,tsx}',
    '!components-pro/*/style/index.tsx',
    '!components-pro/style/index.tsx',
    '!components-pro/*/locale/index.tsx',
    '!components-pro/*/__tests__/**/type.tsx',
    '!components-pro/**/*/interface.{ts,tsx}',

    'components-dataset/**/*.{ts,tsx}',
    'components-shared/**/*.{ts,tsx}',
    '!components-dataset/*/__tests__/**/type.tsx',
    '!components-dataset/**/*/interface.{ts,tsx}',


    '!components/style/v2-compatible-reset.tsx',
    '!components/responsive/*.{ts,tsx}',
    '!components/configure/*.{ts,tsx}',
    '!components/align/*.{ts,tsx}',
    '!components-pro/code-area/lint/*.{ts,tsx}',
    '!components-pro/_util/*.{ts,tsx}',
  ],
  transformIgnorePatterns,
  globals: {
    'ts-jest': {
      tsConfig: './tsconfig.test.json',
    },
  },
  cacheDirectory: `./.jest-cache/${libDir || 'default'}`,
  // here is to make coverage html build in _site/coverage
  // coverageDirectory: './_site/coverage',
};
