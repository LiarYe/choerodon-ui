const path = require('node:path');

const dataset = path.resolve(__dirname, '../components-dataset') + path.sep;

module.exports = (request, options) => {
  // Only redirect dataset imports; pretty-format needs its private react-is 17.
  if (request === 'react-is' && options.basedir.startsWith(dataset)) {
    return require.resolve('react-is');
  }
  return options.defaultResolver(request, options);
};
