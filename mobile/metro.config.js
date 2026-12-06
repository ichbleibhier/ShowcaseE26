/* The shared core lives outside this folder (../packages/core). Metro is told to watch
   it; the import alias itself comes from tsconfig.json "paths", which Expo applies. */
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, '../packages/core')];
module.exports = config;
