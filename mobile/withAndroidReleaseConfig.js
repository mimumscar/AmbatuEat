const { withGradleProperties } = require('expo/config-plugins');

module.exports = (config) => withGradleProperties(config, (config) => {
  const key = 'android.enableMinifyInReleaseBuilds';
  config.modResults = config.modResults.filter(
    (entry) => entry.type !== 'property' || entry.key !== key,
  );
  config.modResults.push({ type: 'property', key, value: 'false' });
  return config;
});
