/* The shared core lives outside this folder (../packages/core). Metro is told to watch
   it; the import alias itself comes from tsconfig.json "paths", which Expo applies. */
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, '../packages/core')];
/* Code in packages/core is compiled with this app's Babel, which adds imports of its own
   helpers (@babel/runtime). Those resolve from here, not from packages/core. */
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];
module.exports = config;
