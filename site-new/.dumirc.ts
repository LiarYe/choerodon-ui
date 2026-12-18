import path from 'path';
import { createRequire } from 'module';
import { defineConfig } from 'dumi';

const root = path.resolve(__dirname, '..');
const alias = require('./config/aliases');

const rootRequire = createRequire(path.join(root, 'package.json'));
const NpmImportPlugin = rootRequire('less-plugin-npm-import');
const demoQuery = /(?:^\?|&)c7n-demo(?:&|$)/;
const production = process.env.NODE_ENV === 'production';
const base = process.env.SITE_BASE || (production ? '/choerodon-ui/' : '/');
const publicPath = `${base.replace(/\/$/, '')}/`;

export default defineConfig({
  alias,
  base: publicPath,
  publicPath,
  outputPath: '../_site-new',
  hash: true,
  exportStatic: {},
  mfsu: false,
  fastRefresh: false,
  themeConfig: { name: 'Choerodon UI' },
  locales: [
    { id: 'en-US', name: 'English', suffix: '' },
    { id: 'zh-CN', name: '简体中文', suffix: '-cn' },
  ],
  resolve: { docDirs: [], atomDirs: [] },
  plugins: process.env.SITE_SMOKE_ONLY === '1' ? [] : [require.resolve('./config/docs-routes')],
  routes: [{ path: '/smoke/button', component: path.resolve(__dirname, 'src/pages/smoke/button.tsx') }],
  extraBabelIncludes: ['components', 'components-pro', 'components-dataset', 'components-shared'].map(
    (dir) => path.join(root, dir),
  ),
  extraBabelPlugins: [require.resolve('@babel/plugin-proposal-export-default-from')],
  lessLoader: { plugins: [new NpmImportPlugin({ prefix: '~' })] },
  chainWebpack(config) {
    const documentIndex = path.resolve(__dirname, 'src/adapters/document-index.js');
    // Windows 解析后的资源路径可能使用不同大小写的盘符。
    const isDocumentIndex = (resource = '') => process.platform === 'win32'
      ? path.normalize(resource).toLowerCase() === documentIndex.toLowerCase()
      : resource === documentIndex;
    if (!production) {
      // 索引由 docs-loader 直接生成标准 JS，避免 Babel 再构建整份文档的语法树。
      config.module.rule('src').exclude.add(isDocumentIndex);
      // 开发时仅复用最近一轮的编译缓存，避免空闲时打包整站持久化缓存。
      config.cache({ type: 'memory', maxGenerations: 1 });
      // 降低开发编译的堆占用，保留生产构建的源码映射配置。
      config.devtool(false);
      // 保留 Umi 的编译消息客户端；没有 module.hot 时，编译成功后会整页刷新。
      config.plugins.delete('hmr');
    }
    if (!production && process.env.CHOERODON_UI_DEV_LOG) {
      config.plugin('c7n-dev-monitor').use(class {
        apply(compiler) {
          const { createLogger } = require('./scripts/dev-monitor');
          const log = createLogger(process.env.CHOERODON_UI_DEV_LOG);
          const tap = 'C7nDevMonitor';
          let build = 0;
          let startedAt = 0;
          // #region debug-point A:correlate watch invalidations and compilation with heap growth
          compiler.hooks.invalid.tap(tap, (file) => {
            log('webpack-invalid', { file, heapUsed: process.memoryUsage().heapUsed });
          });
          compiler.hooks.watchRun.tap(tap, () => {
            startedAt = Date.now();
            const modified = compiler.modifiedFiles;
            const removed = compiler.removedFiles;
            log('webpack-start', {
              build: ++build,
              modifiedCount: modified?.size ?? 0,
              removedCount: removed?.size ?? 0,
              modified: modified ? [...modified].slice(0, 20) : [],
              removed: removed ? [...removed].slice(0, 20) : [],
              ...process.memoryUsage(),
            });
          });
          compiler.hooks.done.tap(tap, (stats) => {
            log('webpack-done', {
              build, durationMs: Date.now() - startedAt, errors: stats.hasErrors(),
              modules: stats.compilation.modules.size,
              indexBuilt: stats.compilation.builtModules
                ? Array.from(stats.compilation.modules).some((mod: any) =>
                  isDocumentIndex(mod.resource) && stats.compilation.builtModules.has(mod))
                : null,
              ...process.memoryUsage(),
            });
          });
          compiler.hooks.failed.tap(tap, (error) => {
            log('webpack-failed', { build, message: error.message, ...process.memoryUsage() });
          });
          // #endregion debug-point A
        }
      });
    }
    if (!production && process.env.C7N_HMR_CHECK === '1') {
      config.plugin('c7n-hmr-check').use(class {
        apply(compiler) {
          compiler.hooks.watchRun.tap('C7nHmrCheck', () => {
            process.stdout.write('[c7n-hmr] start\n');
          });
          compiler.hooks.done.tap('C7nHmrCheck', (stats) => {
            const heapMiB = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
            const indexBuilt = Array.from(stats.compilation.modules).some((mod: any) =>
              isDocumentIndex(mod.resource) && stats.compilation.builtModules.has(mod));
            process.stdout.write(`[c7n-hmr] done ${JSON.stringify({ hash: stats.hash, errors: stats.hasErrors(), heapMiB, indexBuilt })}\n`);
          });
        }
      });
    }
    config.module.rule('legacy-docs')
      .include.add(isDocumentIndex).end()
      .use('docs').loader(require.resolve('./config/docs-loader')).options({ base: publicPath });
    for (const rule of config.module.rule('less').oneOfs.values()) {
      rule.use('less-loader').tap((options) => ({
        ...options,
        implementation: rootRequire.resolve('less'),
      }));
    }
    config.module.rule('asset').oneOf('fallback').resourceQuery({ not: [demoQuery] });
    config.module.rule('dumi-md').resourceQuery({ not: [demoQuery] });
    config.module.rule('legacy-demo')
      .test(/\.md$/)
      .resourceQuery(demoQuery)
      .type('javascript/auto')
      .use('babel').loader(require.resolve('@umijs/bundler-webpack/compiled/babel-loader')).options({
        babelrc: false,
        configFile: false,
        presets: [[require.resolve('@babel/preset-react'), { runtime: 'automatic' }]],
        plugins: [
          [require.resolve('@babel/plugin-proposal-decorators'), { legacy: true }],
          [require.resolve('@babel/plugin-transform-typescript'), { isTSX: true, allowDeclareFields: true }],
        ],
      }).end()
      .use('demo').loader(require.resolve('./config/demo-loader'));
    // Umi defaults may put .js before .tsx; stale generated JS must not shadow root sources.
    const sourceExtensions = ['.tsx', '.ts', '.jsx', '.js'];
    const extensions = config.resolve.extensions.values();
    config.resolve.extensions.clear().merge([
      ...sourceExtensions,
      ...extensions.filter((ext) => !sourceExtensions.includes(ext)),
    ]);
    config.resolve.alias.merge(alias);
  },
});
