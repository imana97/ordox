import React from 'react';
import type { DeviceConfig } from '../../config/devices';

interface DynamicIslandProps {
  device: DeviceConfig;
  orientation: 'portrait' | 'landscape';
}

export const DynamicIsland: React.FC<DynamicIslandProps> = ({ device, orientation }) => {
  if (!device.hasDynamicIsland || !device.dynamicIsland) {
    return null;
  }

  const { width, height } = device.dynamicIsland;

  // In landscape, the Dynamic Island rotates to the left side
  if (orientation === 'landscape') {
    return (
      <div
        className="dynamic-island"
        style={{
          width: height, // swap dimensions when rotated
          height: width,
          left: 11,
          top: '50%',
          transform: 'translateY(-50%)',
        }}
      />
    );
  }

  // Portrait mode - top center
  return (
    <div
      className="dynamic-island"
      style={{
        width,
        height,
        top: 11,
        left: '50%',
        transform: 'translateX(-50%)',
      }}
    />
  );
};

