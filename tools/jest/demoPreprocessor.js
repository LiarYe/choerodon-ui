const { relative } = require('path');
const crypto = require('crypto');
const fs = require('fs');
const markTwain = require('mark-twain');
const JsonML = require('jsonml.js/lib/utils');
const babel = require('@babel/core');
const getBabelCommonConfig = require('../getBabelCommonConfig');
const rewriteSource = require('./rewriteSource');
const pkg = require('../../package.json');

const libDir = process.env.LIB_DIR || 'components';
const compiled = libDir === 'lib' || libDir === 'es';

const libMatchPattern = /choerodon-ui\/lib\/.+/;
const libPattern = /choerodon-ui\/lib/;
const libProMatchPattern = /choerodon-ui\/pro\/lib\/.+/;
const libProPattern = /choerodon-ui\/pro\/lib/;

function getCode(tree) {
  let code;
  const find = node => {
    if (code) return;
    if (!JsonML.isElement(node)) return;
    if (JsonML.getTagName(node) !== 'pre') {
      JsonML.getChildren(node).forEach(find);
      return;
    }
    code = JsonML.getChildren(JsonML.getChildren(node)[0] || '')[0] || '';
  };
  find(tree);
  return code;
}

function createDemo({ types: t }) {
  return {
    visitor: {
      Program(path) {
        if (!path.scope.hasOwnBinding('React')) {
          path.unshiftContainer('body', t.importDeclaration(
            [t.importDefaultSpecifier(t.identifier('React'))],
            t.stringLiteral('react'),
          ));
        }
        path.get('body').forEach(statement => {
          if (!statement.isExpressionStatement()) return;
          const call = statement.get('expression');
          if (!call.isCallExpression()) return;
          const callee = call.get('callee');
          if (!callee.isMemberExpression({ computed: false }) || !callee.get('property').isIdentifier({ name: 'render' })) return;

          const object = callee.get('object');
          const args = call.node.arguments;
          if (object.isIdentifier() && args.length >= 2) {
            const binding = path.scope.getBinding(object.node.name);
            const fromReactDOM = binding &&
              (binding.path.isImportDefaultSpecifier() || binding.path.isImportNamespaceSpecifier()) &&
              binding.path.parent.source.value === 'react-dom';
            if (fromReactDOM || (!binding && object.isIdentifier({ name: 'ReactDOM' }))) {
              statement.replaceWith(t.exportDefaultDeclaration(args[0]));
            }
            return;
          }

          if (args.length !== 1 || !object.isCallExpression() || object.node.arguments.length !== 1) return;
          const factory = object.get('callee');
          if (!factory.isIdentifier()) return;
          const binding = path.scope.getBinding(factory.node.name);
          if (!binding || !binding.path.isImportSpecifier() ||
            binding.path.node.imported.name !== 'createRoot' ||
            binding.path.parent.source.value !== 'react-dom/client') return;

          statement.replaceWith(t.exportDefaultDeclaration(args[0]));
          if (binding.referencePaths.length === 1) {
            const declaration = binding.path.parentPath;
            if (declaration.node.specifiers.length === 1) declaration.remove();
            else binding.path.remove();
          }
        });
      },

      ImportDeclaration(path) {
        if (!compiled && libMatchPattern.test(path.node.source.value)) {
          path.node.source.value = path.node.source.value.replace(
            libPattern,
            '../../../components',
          );
        } else if (!compiled && libProMatchPattern.test(path.node.source.value)) {
          path.node.source.value = path.node.source.value.replace(
            libProPattern,
            '../../../components-pro',
          );
        }
        rewriteSource(t, path, libDir);
      },
    },
  };
}

module.exports = {
  process(src, path) {
    const markdown = markTwain(src);
    src = getCode(markdown.content);

    const babelConfig = getBabelCommonConfig();
    babelConfig.plugins = [...babelConfig.plugins];

    babelConfig.plugins.push(createDemo);

    if (libDir !== 'dist') {
      babelConfig.plugins.push(
        [
          require.resolve('babel-plugin-import'),
          {
            libraryName: 'choerodon-ui',
            libraryDirectory: compiled ? libDir : '../../../../components',
          },
          'c7n',
        ],
        [
          require.resolve('babel-plugin-import'),
          {
            libraryName: 'choerodon-ui/pro',
            libraryDirectory: compiled ? libDir : '../../../../../components-pro',
          },
          'c7n-pro',
        ],
      );
    }

    babelConfig.filename = path;

    src = babel.transform(src, babelConfig).code;

    return { code: src };
  },

  getCacheKey(fileData, filename, configString, options) {
    const normalizedOptions = options || {};
    const { instrument, rootDir = process.cwd() } = normalizedOptions;

    return crypto
      .createHash('md5')
      .update(fileData)
      .update('\0', 'utf8')
      .update(relative(rootDir, filename))
      .update('\0', 'utf8')
      .update(typeof configString === 'string' ? configString : JSON.stringify(configString))
      .update('\0', 'utf8')
      .update(instrument ? 'instrument' : '')
      .update('\0', 'utf8')
      .update(fs.readFileSync(__filename))
      .update(fs.readFileSync(require.resolve('../getBabelCommonConfig')))
      .update('\0', 'utf8')
      .update(libDir)
      .update('\0', 'utf8')
      .update(pkg.version)
      .digest('hex');
  },
};
