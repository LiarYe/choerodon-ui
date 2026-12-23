module.exports = {
  roots: ['<rootDir>/cases', '<rootDir>/shared/rich-text'],
  testMatch: ['**/*.test.[jt]s?(x)'],
  testEnvironment: 'jsdom',
  setupFiles: ['<rootDir>/setup-dom.cjs', '<rootDir>/../components/configure/index.tsx'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  transformIgnorePatterns: ['[/\\\\]node_modules[/\\\\](?!(?:yet-another-react-lightbox|react-quill-new|quill|parchment|lodash-es)[/\\\\])'],
  moduleNameMapper: {
    '\\.css$': 'identity-obj-proxy',
    '^choerodon-ui/pro/lib/(.*)$': '<rootDir>/../components-pro/$1',
    '^choerodon-ui/lib/(.*)$': '<rootDir>/../components/$1',
    '^choerodon-ui/shared/(.*)$': '<rootDir>/../components-shared/$1',
    '^choerodon-ui/shared$': '<rootDir>/../components-shared/index.ts',
    '^choerodon-ui/dataset$': '<rootDir>/../components-dataset/index.ts',
    '^choerodon-ui/dataset/(.*)$': '<rootDir>/../components-dataset/$1',
  },
  transform: {
    '^.+\\.[jt]sx?$': ['@swc/jest', {
      swcrc: false,
      jsc: {
        parser: { syntax: 'typescript', tsx: true, decorators: true },
        transform: { legacyDecorator: true, react: { runtime: 'automatic' } },
      },
    }],
  },
};
