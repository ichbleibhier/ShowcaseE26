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
