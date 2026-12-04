const path = require('path');
const webpack = require('webpack');

const repoRoot = __dirname;

function makeConfig({ siteDir, mode, basePath = '', devPort = 8080, phpPort = 3000 }) {
  const isProd = mode === 'production';
  return {
    mode,
    entry: {
      index: { import: path.resolve(siteDir, 'src/pages/home/home.ts') },
      secondary: { import: path.resolve(siteDir, 'src/pages/secondary/secondary.ts') },
      admin: { import: path.resolve(siteDir, 'src/pages/admin/admin.ts') },
    },
    module: {
      rules: [
        { test: /\.scss$/, use: ['style-loader', 'css-loader', 'sass-loader'], exclude: /node_modules/ },
        { test: /\.html$/i, loader: 'html-loader', exclude: /node_modules/ },
        { test: /\.tsx?$/, use: 'ts-loader', exclude: /node_modules/ },
      ],
    },
    resolve: {
      extensions: ['.tsx', '.ts', '.js'],
      alias: {
        '@core': path.resolve(repoRoot, 'core/src'),
        '@site': path.resolve(siteDir, 'src'),
      },
    },
    resolveLoader: { modules: [path.resolve(repoRoot, 'node_modules'), 'node_modules'] },
    plugins: [
      new webpack.DefinePlugin({
        DEV: JSON.stringify(!isProd),
        STAGING: JSON.stringify(process.env.STAGING === 'true'),
        BASE_PATH: JSON.stringify(basePath),
        COOKIE_PREFIX: JSON.stringify(`${path.basename(siteDir)}_`),
      }),
    ],
    output: {
      filename: '[name].bundle.js',
      path: isProd ? path.resolve(siteDir, 'docs/dist') : path.resolve(siteDir, 'dist'),
      publicPath: `${basePath}/dist/`,
    },
    ...(isProd ? {} : {
      devServer: {
        compress: true,
        liveReload: true,
        port: devPort,
        proxy: [{ context: ['/server'], target: `http://localhost:${phpPort}` }],
        server: 'http',
        static: { directory: path.resolve(siteDir, 'docs'), watch: { ignored: '**/data' } },
      },
    }),
  };
}

module.exports = makeConfig;
