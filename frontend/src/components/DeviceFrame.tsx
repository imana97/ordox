import React from 'react';
import { observer } from 'mobx-react-lite';
import type { DeviceConfig } from '../config/devices';
import { StatusBar } from './device/StatusBar';
import { DynamicIsland } from './device/DynamicIsland';
import { HomeIndicator } from './device/HomeIndicator';
import { themeStore } from '../stores/ThemeStore';

interface DeviceFrameProps {
  device: DeviceConfig;
  children: React.ReactNode;
  scale: number;
  orientation: 'portrait' | 'landscape';
}

export const DeviceFrame: React.FC<DeviceFrameProps> = observer(({ device, children, scale, orientation }) => {
  const theme = themeStore.activeTheme;
  const backgroundColor = theme.colors.background;
  const textColor = theme.colors.onBackground;
  
  // Swap dimensions for landscape
  const width = orientation === 'portrait' ? device.width : device.height;
  const height = orientation === 'portrait' ? device.height : device.width;
  
  // Use landscape-specific safe areas when available
  const safeArea = orientation === 'portrait' 
    ? device.safeArea 
    : (device.landscapeSafeArea || device.safeArea);
  
  // Use landscape-specific status bar height when available
  const statusBarHeight = orientation === 'portrait'
    ? device.statusBarHeight
    : (device.landscapeStatusBarHeight || device.statusBarHeight);

  return (
    <div
      className="device-frame-wrapper"
      style={{
        transform: `scale(${scale})`,
        transformOrigin: 'center center',
      }}
    >
      <div className="device-frame" style={{ borderRadius: device.cornerRadius }}>
        <div
          className="device-screen"
          style={{
            width: width,
            height: height,
            borderRadius: device.cornerRadius,
            backgroundColor: backgroundColor,
          }}
        >
          {/* Dynamic Island */}
          <DynamicIsland device={device} orientation={orientation} />
          
          {/* Status Bar */}
          <StatusBar 
            device={device} 
            orientation={orientation}
            statusBarHeight={statusBarHeight}
            backgroundColor={backgroundColor}
            textColor={textColor}
          />
          
          {/* Content Area with Safe Area */}
          <div
            className="device-content-area"
            style={{
              paddingTop: safeArea.top,
              paddingBottom: safeArea.bottom,
              paddingLeft: safeArea.left,
              paddingRight: safeArea.right,
              height: '100%',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {children}
          </div>
          
          {/* Home Indicator */}
          <HomeIndicator device={device} isDark={theme.dark} />
        </div>
      </div>
    </div>
  );
});

