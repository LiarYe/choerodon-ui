// BiSheng extracts ReactDOM.render calls after Babel runs. Keep the legacy
// spelling confined to that intermediate AST; it is not executed.
module.exports = ({ types: t }) => ({
  visitor: {
    Program(program) {
      const statements = program.get('body');
      for (const statement of statements) {
        if (!statement.isImportDeclaration() || statement.node.source.value !== 'react-dom/client' ||
          !statement.node.specifiers.length) continue;
        for (const specifier of statement.get('specifiers')) {
          if (!specifier.isImportSpecifier() || specifier.node.imported.name !== 'createRoot') continue;
          const name = specifier.node.local.name;
          for (const candidate of statements) {
            if (!candidate.isExpressionStatement()) continue;
            const expression = candidate.node.expression;
            if (!t.isCallExpression(expression) || expression.arguments.length !== 1) continue;
            const { callee } = expression;
            if (!t.isMemberExpression(callee, { computed: false }) || !t.isIdentifier(callee.property, { name: 'render' })) continue;
            if (!t.isCallExpression(callee.object) || !t.isIdentifier(callee.object.callee, { name })) continue;
            candidate.get('expression').replaceWith(t.callExpression(
              t.memberExpression(t.identifier('ReactDOM'), t.identifier('render')),
              [expression.arguments[0], t.nullLiteral()],
            ));
          }
          specifier.remove();
        }
        if (statement.node && !statement.node.specifiers.length) statement.remove();
      }
    },
  },
});
