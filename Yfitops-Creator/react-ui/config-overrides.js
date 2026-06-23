const { override, addWebpackModuleRule, addWebpackPlugin } = require('customize-cra');

// Custom Sass loader configuration to suppress warnings
const customSassLoader = () => (config) => {
  const sassRule = config.module.rules.find(
    rule => rule.oneOf && rule.oneOf.find(
      rule => rule.test && rule.test.toString().includes('scss|sass')
    )
  );

  if (sassRule) {
    const sassLoaderRule = sassRule.oneOf.find(
      rule => rule.test && rule.test.toString().includes('scss|sass')
    );

    if (sassLoaderRule && sassLoaderRule.use) {
      sassLoaderRule.use.forEach(loader => {
        if (loader.loader && loader.loader.includes('sass-loader')) {
          loader.options = {
            ...loader.options,
            sassOptions: {
              quietDeps: true,
              silenceDeprecations: ['legacy-js-api', 'import', 'global-builtin', 'mixed-decls'],
              verbose: false
            },
            additionalData: '',
            sourceMap: false
          };
        }
      });
    }
  }

  return config;
};

// Suppress webpack performance warnings
const suppressWarnings = () => (config) => {
  config.performance = {
    hints: false,
    maxEntrypointSize: 512000,
    maxAssetSize: 512000
  };

  // Reduce webpack stats verbosity
  config.stats = {
    warnings: false,
    children: false,
    chunks: false,
    chunkModules: false,
    modules: false,
    reasons: false,
    depth: false,
    usedExports: false,
    providedExports: false,
    optimizationBailout: false,
    errorDetails: false,
    publicPath: false,
    excludeAssets: [/\.map$/],
    builtAt: false,
    version: false,
    hash: false,
    timings: false
  };

  return config;
};

module.exports = override(
  customSassLoader(),
  suppressWarnings()
);
