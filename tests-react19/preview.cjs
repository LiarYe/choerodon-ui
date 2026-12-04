const { realpathSync } = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const webpack = require('webpack');
const middleware = require('webpack-dev-middleware');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const less = require('../tools/lessImplementation');

const root = path.resolve(__dirname, '..');
const source = name => path.join(root, name);
const local = name => source(`node_modules/${name}`);
const version = require(path.join(local('react'), 'package.json')).version;
if (process.argv.includes('--react16') || process.argv.includes('--b7') || !version.startsWith('19.')) {
  throw new Error(`Root React is ${version}. For React 16 comparisons, run the preview from a React 16 baseline checkout.`);
}
const defaultEntry = './preview/main.tsx';
const c7fEntry = process.argv.includes('--c7f') ? './preview/c7f.jsx' : defaultEntry;
const calendarEntry = process.argv.includes('--c7f-calendar') ? './preview/c7f-calendar.jsx' : c7fEntry;
const refsEntry = process.argv.includes('--c7a-refs') ? './preview/c7a-refs.jsx' : calendarEntry;
const entry = process.argv.includes('--b10-resize-upload') ? './preview/b10-resize-upload.jsx' : refsEntry;
const tableFormEntry = process.argv.includes('--b10-table-form') ? './preview/b10-table-form.jsx' : entry;
const demo = process.argv.includes('--p1-transfer') ? './preview/p1-transfer.jsx' : tableFormEntry;
const compiler = webpack({
  context: __dirname,
  mode: 'development',
  // Direct component imports need the library's UI defaults before the first render.
  entry: [
    './preview/index.html',
    source('components/configure/index.tsx'),
    source('index-style-only.js'),
    source('index-pro-style-only.js'),
    demo,
  ],
  output: { path: path.join(__dirname, 'dist'), publicPath: '/', filename: 'preview.js' },
  resolve: {
    extensions: ['.tsx', '.ts', '.jsx', '.js', '.json'],
    alias: {
      'choerodon-ui$': source('components'),
      'choerodon-ui/lib': source('components'),
      'choerodon-ui/es': source('components'),
      'choerodon-ui/pro$': source('components-pro'),
      'choerodon-ui/pro/lib': source('components-pro'),
      'choerodon-ui/pro/es': source('components-pro'),
      'choerodon-ui/dataset': source('components-dataset'),
      'choerodon-ui/shared': source('components-shared'),
    },
  },
  module: { rules: [
    { test: /\.tsx?$/, exclude: /node_modules/, loader: require.resolve('ts-loader'), options: {
      configFile: source('tsconfig.json'), transpileOnly: true,
      compilerOptions: { target: 'ES2019', useDefineForClassFields: false },
    } },
    { test: /\.jsx?$/, exclude: /node_modules/, loader: require.resolve('babel-loader'), options: {
      babelrc: false, configFile: false, presets: [[require.resolve('@babel/preset-react'), { runtime: 'automatic' }]],
    } },
    { test: /\.(less|css)$/, use: [MiniCssExtractPlugin.loader, require.resolve('css-loader')] },
    { test: /\.less$/, loader: require.resolve('less-loader'), options: {
      implementation: less, lessOptions: { javascriptEnabled: true },
    } },
    { test: /\.(woff2?|ttf|eot|svg|png|gif|jpe?g)$/i, type: 'asset/resource' },
    { test: /\.html$/, type: 'asset/resource', generator: { filename: '[name][ext]' } },
  ] },
  plugins: [new MiniCssExtractPlugin({ filename: 'preview.css' })],
  stats: 'errors-warnings',
});

// webpack resolves symlinks by default; inspect actual modules, including async chunks.
compiler.hooks.afterCompile.tap('React19Resolution', compilation => {
  const tracked = ['react', 'react-dom', 'react-intersection-observer', '@hello-pangea/dnd'];
  const seen = new Set();
  let transferObserver = false;
  for (const mod of compilation.modules) {
    const { resource, resourceResolveData: info } = mod;
    const name = info?.descriptionFileData?.name;
    if (name === 'react-beautiful-dnd') compilation.errors.push(new Error(`Legacy DnD: ${resource}`));
    const hasImporter = predicate => [...compilation.moduleGraph.getIncomingConnections(mod)]
      .some(({ originModule }) => originModule?.resource && predicate(originModule.resource));
    if (name === 'react-intersection-observer' && hasImporter(file => path.relative(source('components/transfer/item.tsx'), file) === '')) {
      transferObserver = true;
    }
    const sourceReactIs = name === 'react-is' && hasImporter(file => {
      const parts = path.relative(root, file).split(path.sep);
      return ['components', 'components-pro', 'components-dataset', 'components-shared'].includes(parts[0]) && !parts.includes('node_modules');
    });
    if (!tracked.includes(name) && !sourceReactIs) continue;
    if (path.relative(realpathSync(local(name)), realpathSync(info.descriptionFileRoot)) !== '') {
      compilation.errors.push(new Error(`Unexpected ${name}: ${resource}`));
    } else seen.add(name);
  }
  if (demo === './preview/p1-transfer.jsx' && !transferObserver) {
    compilation.errors.push(new Error('Missing preview dependency: components/transfer/item.tsx -> react-intersection-observer'));
  }
  for (const name of demo === defaultEntry ? [...tracked, 'react-is'] : ['react', 'react-dom']) {
    if (!seen.has(name)) compilation.errors.push(new Error(`Missing preview dependency: ${name}`));
  }
  console.log('Preview module graph:', [...seen].sort().map(name => realpathSync(local(name))).join(', '));
});

if (process.argv.includes('--build')) {
  compiler.run((error, stats) => {
    process.stdout.write(`${error ? (error.stack || error) : stats.toString('errors-warnings')}\n`);
    compiler.close(() => { process.exitCode = error || stats.hasErrors() ? 1 : 0; });
  });
} else {
  const port = Number(process.env.PREVIEW_PORT || 4191);
  const serve = middleware(compiler);
  http.createServer((req, res) => serve(req, res, () => {
    res.writeHead(404).end();
  })).listen(port, 'localhost', () => process.stdout.write(`React ${version} preview: http://localhost:${port}/\n`));
}
