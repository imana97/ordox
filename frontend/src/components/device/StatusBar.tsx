import React from 'react';
import { MdSignalCellularAlt, MdWifi, MdBattery80 } from 'react-icons/md';
import type { DeviceConfig } from '../../config/devices';

interface StatusBarProps {
  device: DeviceConfig;
  orientation: 'portrait' | 'landscape';
  statusBarHeight: number;
  backgroundColor: string;
  textColor: string;
}

export const StatusBar: React.FC<StatusBarProps> = ({ 
  device, 
  orientation, 
  statusBarHeight, 
  backgroundColor,
  textColor
}) => {
  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: false,
  });

  // Hide status bar on iPhone in landscape mode
  if (device.category === 'iPhone' && orientation === 'landscape') {
    return null;
  }

  return (
    <div
      className="device-status-bar"
      style={{
        height: statusBarHeight,
        paddingTop: device.hasDynamicIsland && orientation === 'portrait' ? 10 : 0,
        backgroundColor: backgroundColor,
        color: textColor,
      }}
    >
      <div className="status-bar-left">
        <span className="status-bar-time" style={{ color: textColor, paddingLeft: 10 }}>{currentTime}</span>
      </div>
      <div className="status-bar-right">
        {device.category === 'iPhone' && (
          <>
            <MdSignalCellularAlt className="status-bar-icon" size={16} style={{ color: textColor }} />
            <MdWifi className="status-bar-icon" size={16} style={{ color: textColor }} />
            <MdBattery80 className="status-bar-icon" size={20} style={{ color: textColor }} />
          </>
        )}
        {device.category === 'Android' && (
          <>
            <MdSignalCellularAlt className="status-bar-icon" size={16} style={{ color: textColor }} />
            <MdWifi className="status-bar-icon" size={16} style={{ color: textColor }} />
            <MdBattery80 className="status-bar-icon" size={20} style={{ color: textColor }} />
          </>
        )}
        {device.category === 'iPad' && (
          <>
            <MdSignalCellularAlt className="status-bar-icon" size={16} style={{ color: textColor }} />
            <MdWifi className="status-bar-icon" size={16} style={{ color: textColor }} />
            <MdBattery80 className="status-bar-icon" size={20} style={{ color: textColor }} />
          </>
        )}
      </div>
    </div>
  );
};

