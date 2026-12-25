const libDir = process.env.LIB_DIR;
const compiled = libDir === 'lib' || libDir === 'es';
const scope = process.env.CHOERODON_TEST_SCOPE;
const testDirectory = scope ? `<rootDir>/${scope}/**` : '**';

const transformIgnorePatterns = [
  '<rootDir>/dist/',
  'node_modules/(?!(?:yet-another-react-lightbox|react-quill-new|quill|parchment|lodash-es)/)[^/]+?/(?!(es|node_modules)/)',
];
module.exports = {
  displayName: libDir || 'source',
  cache: false,
  verbose: true,
  // tools/tests contains standalone Node contracts, not Jest suites.
  roots: ['components', 'components-pro', 'components-dataset', 'components-shared', 'tests'].map(dir => `<rootDir>/${dir}`),
  testEnvironment: 'jsdom',
  testEnvironmentOptions: { url: 'http://localhost' },
  setupFiles: libDir === 'dist' ? [] : ['./tests/setup/dom.js'],
  setupFilesAfterEnv: ['./tests/setup/jest-dom.js'],
  ...(compiled ? { resolver: '<rootDir>/tools/jest/compiledResolver.js' } : {}),
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'md'],
  modulePathIgnorePatterns: ['/_site/'],
  moduleNameMapper: {
    '\\.(css|scss|less)$': 'identity-obj-proxy',
    ...(!libDir || libDir === 'components' ? {
      '^choerodon-ui/lib/(.*)$': '<rootDir>/components/$1',
      '^choerodon-ui/pro/lib/(.*)$': '<rootDir>/components-pro/$1',
      '^choerodon-ui/shared$': '<rootDir>/components-shared/index.ts',
      '^choerodon-ui/shared/(.*)$': '<rootDir>/components-shared/$1',
    } : compiled ? {
      '^choerodon-ui$': `<rootDir>/${libDir}/index.js`,
      '^choerodon-ui/(?:lib|es)/(.*)$': `<rootDir>/${libDir}/$1`,
      '^choerodon-ui/pro$': `<rootDir>/pro/${libDir}/index.js`,
      '^choerodon-ui/pro/(?:lib|es)/(.*)$': `<rootDir>/pro/${libDir}/$1`,
      '^choerodon-ui/shared$': '<rootDir>/shared/index.js',
      '^choerodon-ui/shared/(.*)$': '<rootDir>/shared/$1',
    } : {}),
    '^choerodon-ui/dataset$': compiled ? '<rootDir>/dataset/index.js' : '<rootDir>/components-dataset/index.ts',
    '^choerodon-ui/dataset/(.*)$': compiled ? '<rootDir>/dataset/$1' : '<rootDir>/components-dataset/$1',
  },
  // The source-alias contract runs with .jest.mobx-source.js, not the default resolver.
  testPathIgnorePatterns: [
    '<rootDir>/tests/mobx/mobx-source-alias\\.test\\.js$',
    '/node_modules/',
    '\\.node\\.test\\.[jt]sx?$',
  ],
  transform: {
    '\\.tsx?$': './tools/jest/codePreprocessor',
    '\\.jsx?$': './tools/jest/codePreprocessor',
    '\\.md$': './tools/jest/demoPreprocessor',
  },
  testMatch: libDir === 'dist' ? ['<rootDir>/tests/published/exports.test.js'] : [`${testDirectory}/*.test.[jt]s?(x)`, '!**/*.node.test.[jt]s?(x)'],
  collectCoverageFrom: [
    ...(scope ? [`${scope}/**/*.{ts,tsx,jsx}`] : [
      'components/**/*.{ts,tsx,jsx}',
      'components-pro/**/*.{ts,tsx}',
      'components-dataset/**/*.{ts,tsx}',
      'components-shared/**/*.{ts,tsx}',
      'components-dataset/axios/_helpers/{bind,buildURL,utils}.js',
    ]),
    ...(scope && ['components-dataset', 'components-dataset/axios', 'components-dataset/axios/_helpers'].includes(scope)
      ? ['components-dataset/axios/_helpers/{bind,buildURL,utils}.js'] : []),
    '!components/*/style/index.tsx',
    '!components/style/index.tsx',
    '!components/*/locale/index.tsx',
    '!components/*/__tests__/**/type.tsx',
    '!components/**/*/interface.{ts,tsx}',
    '!components-pro/*/style/index.tsx',
    '!components-pro/style/index.tsx',
    '!components-pro/*/locale/index.tsx',
    '!components-pro/*/__tests__/**/type.tsx',
    '!components-pro/**/*/interface.{ts,tsx}',

    '!components-dataset/*/__tests__/**/type.tsx',
    '!components-dataset/**/*/interface.{ts,tsx}',


    '!components/style/v2-compatible-reset.tsx',
    '!components/responsive/*.{ts,tsx}',
    '!components/configure/*.{ts,tsx}',
    '!components/align/*.{ts,tsx}',
    '!components-pro/code-area/lint/*.{ts,tsx}',
    '!components-pro/_util/*.{ts,tsx}',
    '!**/*.d.ts',
    '!**/__tests__/**',
    '!**/__mocks__/**',
    '!**/test-utils/**',
    '!**/demo/**',
    '!**/*.{test,spec}.{js,jsx,ts,tsx}',
  ],
  transformIgnorePatterns,
  cacheDirectory: `./.jest-cache/${libDir || 'default'}`,
  // here is to make coverage html build in _site/coverage
  // coverageDirectory: './_site/coverage',
};
