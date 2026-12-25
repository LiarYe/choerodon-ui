const path = require('path');

const root = path.resolve(__dirname, '../..');
const directories = {
  components: process.env.LIB_DIR,
  'components-pro': path.join('pro', process.env.LIB_DIR || 'lib'),
  'components-dataset': 'dataset',
  'components-shared': 'shared',
};

module.exports = (request, options) => {
  const resolved = options.defaultResolver(request, options);
  if (!request.startsWith('.')) return resolved;

  const [directory, ...parts] = path.relative(root, resolved).split(path.sep);
  const output = directories[directory];
  if (!output || parts.some(part => ['__tests__', '__mocks__', 'test-utils', 'demo'].includes(part))
    || /\.(test|spec)\.[jt]sx?$/.test(resolved) || !/\.[jt]sx?$/.test(resolved)) {
    return resolved;
  }

  // Relative imports in the tests must reach the same modules as package imports.
  const target = path.join(root, output, ...parts).replace(/\.[jt]sx?$/, '.js');
  try {
    return options.defaultResolver(target, options);
  } catch (error) {
    throw new Error(`Missing compiled module ${path.relative(root, target)} for ${path.relative(root, resolved)}. Run npm run compile.`, { cause: error });
  }
};
