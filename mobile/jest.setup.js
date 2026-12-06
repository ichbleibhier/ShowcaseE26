/* Native modules have no implementation under Jest. These in-memory stand-ins behave like
   the real APIs closely enough for the logic under test (storage, keychain, network). */
const mockMem = new Map();
jest.mock('expo-sqlite/kv-store', () => {
  class SQLiteStorage {
    constructor() {}
    async getItemAsync(k) { return mockMem.has(k) ? mockMem.get(k) : null; }
    async setItemAsync(k, v) { mockMem.set(k, v); }
    async removeItemAsync(k) { return mockMem.delete(k); }
    async getAllKeysAsync() { return [...mockMem.keys()]; }
    async clearAsync() { mockMem.clear(); return true; }
  }
  return { __esModule: true, SQLiteStorage, default: new SQLiteStorage(), __mem: mockMem };
});
const mockSecure = new Map();
jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
  getItemAsync: jest.fn(async (k) => (mockSecure.has(k) ? mockSecure.get(k) : null)),
  setItemAsync: jest.fn(async (k, v) => { mockSecure.set(k, v); }),
  deleteItemAsync: jest.fn(async (k) => { mockSecure.delete(k); }),
  __secure: mockSecure,
}));
jest.mock('@react-native-community/netinfo', () => {
  const listeners = new Set();
  let state = { isConnected: true, isInternetReachable: true };
  return {
    __esModule: true,
    default: {
      fetch: jest.fn(async () => state),
      addEventListener: jest.fn((fn) => { listeners.add(fn); return () => listeners.delete(fn); }),
    },
    __set: (s) => { state = s; listeners.forEach((fn) => fn(s)); },
  };
});
jest.mock('expo-haptics', () => ({ impactAsync: jest.fn(), notificationAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' }, NotificationFeedbackType: { Success: 'success' } }));
jest.mock('expo-video', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { useVideoPlayer: () => ({ play: jest.fn(), pause: jest.fn(), loop: true, muted: true }),
    VideoView: (p) => React.createElement(View, { testID: 'hero-video', accessibilityLabel: p.accessibilityLabel }) };
});
/* The live glass draws with Skia on the GPU, which Jest does not have. The stand-in keeps
   the hero's place and its words, and says which shape the screen asked for; the shader
   itself is checked against the web's in tests/specs/nativeglass.mjs, the motion in
   __tests__/glassmotion.test.ts. */
jest.mock('./src/ui/glass/GlassCanvas', () => {
  const React = require('react');
  const { View, Text } = require('react-native');
  return { BELOW: 24, glassAvailable: true,
    GlassCanvas: (p) => React.createElement(View, { testID: 'glass-' + p.scene, accessible: true, accessibilityRole: 'header', accessibilityLabel: p.label },
      React.createElement(Text, { testID: 'glass-figure-' + p.scene }, p.figure.text)) };
});
