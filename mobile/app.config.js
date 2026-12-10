module.exports = ({ config }) => {
  const key = process.env.GOOGLE_MAPS_ANDROID_API_KEY?.trim();
  return {
    ...config,
    extra: { ...config.extra, hasAndroidMapsKey: Boolean(key) },
    plugins: [
      ...(config.plugins || []),
      ...(key ? [['react-native-maps', { androidGoogleMapsApiKey: key }]] : []),
    ],
  };
};
