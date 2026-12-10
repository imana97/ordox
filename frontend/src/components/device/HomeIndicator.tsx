import React from 'react';
import type { DeviceConfig } from '../../config/devices';

interface HomeIndicatorProps {
  device: DeviceConfig;
  isDark?: boolean;
}

export const HomeIndicator: React.FC<HomeIndicatorProps> = ({ device, isDark = false }) => {
  if (!device.homeIndicatorHeight) {
    return null;
  }

  return (
    <div
      className="home-indicator"
      style={{
        height: device.homeIndicatorHeight,
        bottom: 0,
      }}
    >
      <div 
        className="home-indicator-bar"
        style={{
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)',
        }}
      />
    </div>
  );
};

