export interface DeviceConfig {
  id: string;
  name: string;
  width: number;
  height: number;
  scale: number;
  safeArea: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  landscapeSafeArea?: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  statusBarHeight: number;
  landscapeStatusBarHeight?: number;
  hasDynamicIsland?: boolean;
  dynamicIsland?: {
    width: number;
    height: number;
  };
  hasNotch?: boolean;
  notch?: {
    width: number;
    height: number;
  };
  cornerRadius: number;
  homeIndicatorHeight?: number;
  category: 'iPhone' | 'iPad' | 'Android';
}

export const devices: Record<string, DeviceConfig> = {
  // iPhones
  iphone16: {
    id: 'iphone16',
    name: 'iPhone 16',
    width: 393,
    height: 852,
    scale: 3,
    safeArea: { top: 54, bottom: 34, left: 0, right: 0 },
    landscapeSafeArea: { top: 0, bottom: 0, left: 70, right: 70 },
    statusBarHeight: 54,
    landscapeStatusBarHeight: 24,
    hasDynamicIsland: true,
    dynamicIsland: { width: 126, height: 37 },
    cornerRadius: 55,
    homeIndicatorHeight: 34,
    category: 'iPhone',
  },
  iphone16Pro: {
    id: 'iphone16Pro',
    name: 'iPhone 16 Pro',
    width: 402,
    height: 874,
    scale: 3,
    safeArea: { top: 59, bottom: 34, left: 0, right: 0 },
    landscapeSafeArea: { top: 0, bottom: 21, left: 59, right: 59 },
    statusBarHeight: 54,
    landscapeStatusBarHeight: 24,
    hasDynamicIsland: true,
    dynamicIsland: { width: 126, height: 37 },
    cornerRadius: 55,
    homeIndicatorHeight: 34,
    category: 'iPhone',
  },
  iphone16ProMax: {
    id: 'iphone16ProMax',
    name: 'iPhone 16 Pro Max',
    width: 440,
    height: 956,
    scale: 3,
    safeArea: { top: 59, bottom: 34, left: 0, right: 0 },
    landscapeSafeArea: { top: 0, bottom: 21, left: 59, right: 59 },
    statusBarHeight: 54,
    landscapeStatusBarHeight: 24,
    hasDynamicIsland: true,
    dynamicIsland: { width: 126, height: 37 },
    cornerRadius: 55,
    homeIndicatorHeight: 34,
    category: 'iPhone',
  },
  iphone15: {
    id: 'iphone15',
    name: 'iPhone 15',
    width: 393,
    height: 852,
    scale: 3,
    safeArea: { top: 59, bottom: 34, left: 0, right: 0 },
    landscapeSafeArea: { top: 0, bottom: 21, left: 59, right: 59 },
    statusBarHeight: 54,
    landscapeStatusBarHeight: 24,
    hasDynamicIsland: true,
    dynamicIsland: { width: 126, height: 37 },
    cornerRadius: 55,
    homeIndicatorHeight: 34,
    category: 'iPhone',
  },
  iphone15Pro: {
    id: 'iphone15Pro',
    name: 'iPhone 15 Pro',
    width: 393,
    height: 852,
    scale: 3,
    safeArea: { top: 59, bottom: 34, left: 0, right: 0 },
    landscapeSafeArea: { top: 0, bottom: 21, left: 59, right: 59 },
    statusBarHeight: 54,
    landscapeStatusBarHeight: 24,
    hasDynamicIsland: true,
    dynamicIsland: { width: 126, height: 37 },
    cornerRadius: 55,
    homeIndicatorHeight: 34,
    category: 'iPhone',
  },
  iphoneSE: {
    id: 'iphoneSE',
    name: 'iPhone SE',
    width: 375,
    height: 667,
    scale: 2,
    safeArea: { top: 20, bottom: 0, left: 0, right: 0 },
    statusBarHeight: 20,
    cornerRadius: 0,
    category: 'iPhone',
  },
  
  // iPads
  ipadAir11: {
    id: 'ipadAir11',
    name: 'iPad Air 11"',
    width: 820,
    height: 1180,
    scale: 2,
    safeArea: { top: 24, bottom: 20, left: 0, right: 0 },
    statusBarHeight: 24,
    cornerRadius: 18,
    category: 'iPad',
  },
  ipadPro13: {
    id: 'ipadPro13',
    name: 'iPad Pro 13"',
    width: 1024,
    height: 1366,
    scale: 2,
    safeArea: { top: 24, bottom: 20, left: 0, right: 0 },
    statusBarHeight: 24,
    cornerRadius: 18,
    category: 'iPad',
  },
  ipadMini: {
    id: 'ipadMini',
    name: 'iPad Mini',
    width: 744,
    height: 1133,
    scale: 2,
    safeArea: { top: 24, bottom: 20, left: 0, right: 0 },
    statusBarHeight: 24,
    cornerRadius: 18,
    category: 'iPad',
  },
  
  // Android
  pixel8: {
    id: 'pixel8',
    name: 'Pixel 8',
    width: 412,
    height: 915,
    scale: 2.625,
    safeArea: { top: 24, bottom: 0, left: 0, right: 0 },
    statusBarHeight: 24,
    cornerRadius: 32,
    category: 'Android',
  },
  pixel8Pro: {
    id: 'pixel8Pro',
    name: 'Pixel 8 Pro',
    width: 448,
    height: 998,
    scale: 3,
    safeArea: { top: 24, bottom: 0, left: 0, right: 0 },
    statusBarHeight: 24,
    cornerRadius: 36,
    category: 'Android',
  },
  galaxyS24: {
    id: 'galaxyS24',
    name: 'Galaxy S24',
    width: 360,
    height: 780,
    scale: 3,
    safeArea: { top: 24, bottom: 0, left: 0, right: 0 },
    statusBarHeight: 24,
    cornerRadius: 32,
    category: 'Android',
  },
};

export type Platform = keyof typeof devices;

export function getDevice(platform: Platform): DeviceConfig {
  return devices[platform];
}

export function getDevicesByCategory(category: 'iPhone' | 'iPad' | 'Android'): DeviceConfig[] {
  return Object.values(devices).filter(d => d.category === category);
}

