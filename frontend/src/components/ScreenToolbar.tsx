import { observer } from 'mobx-react-lite';
import {
  MdScreenRotation,
  MdPhoneIphone,
  MdCode,
  MdQrCode,
} from 'react-icons/md';
import { componentStore, type Platform } from '../stores/ComponentStore';
import { uiStore } from '../stores/UIStore';
import { getDevicesByCategory, getDevice } from '../config/devices';

const ScreenToolbar = observer(() => {
  const iPhones = getDevicesByCategory('iPhone');
  const iPads = getDevicesByCategory('iPad');
  const androids = getDevicesByCategory('Android');
  const device = getDevice(componentStore.platform);
  const zoomLevels = [0.25, 0.5, 0.75, 1, 1.25, 1.5];

  const handlePlatformChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    componentStore.setPlatform(e.target.value as Platform);
  };

  const handleToggleOrientation = () => {
    componentStore.toggleOrientation();
  };

  const handleZoomChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === 'fit') {
      componentStore.setZoom('fit');
    } else {
      componentStore.setZoom(parseFloat(value));
    }
  };

  const handleFitToScreen = () => {
    componentStore.setZoom('fit');
  };

  return (
    <div className="h-10 bg-base-100 border-b border-base-300 flex items-center px-3 gap-2 flex-shrink-0">
      {/* Device/Code/QR View Toggle */}
      <div className="join">
        <button
          className={`btn btn-xs h-7 min-h-7 join-item ${uiStore.canvas.viewMode === 'device' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => uiStore.setCanvasViewMode('device')}
          title="Device Preview"
        >
          <MdPhoneIphone size={14} />
        </button>
        <button
          className={`btn btn-xs h-7 min-h-7 join-item ${uiStore.canvas.viewMode === 'code' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => uiStore.setCanvasViewMode('code')}
          title="Code Preview"
        >
          <MdCode size={14} />
        </button>
        <button
          className={`btn btn-xs h-7 min-h-7 join-item ${uiStore.canvas.viewMode === 'qr' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => uiStore.setCanvasViewMode('qr')}
          title="QR Code"
        >
          <MdQrCode size={14} />
        </button>
      </div>

      {/* Separator */}
      <div className="divider divider-horizontal mx-0.5 h-5"></div>

      {/* Platform Selector */}
      <select
        className="select select-xs select-bordered bg-base-100 text-base-content h-7 min-h-7 text-xs"
        value={componentStore.platform}
        onChange={handlePlatformChange}
      >
        <optgroup label="iPhones">
          {iPhones.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="iPads">
          {iPads.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Android">
          {androids.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </optgroup>
      </select>

      {/* Orientation Toggle */}
      <button
        className="btn btn-xs btn-square btn-ghost h-7 min-h-7 w-7"
        onClick={handleToggleOrientation}
        title={`Switch to ${componentStore.orientation === 'portrait' ? 'landscape' : 'portrait'}`}
      >
        <MdScreenRotation size={14} />
      </button>

      {/* Zoom Controls */}
      <div className="flex items-center gap-1">
        <button
          className={`btn btn-xs h-7 min-h-7 ${componentStore.zoom === 'fit' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={handleFitToScreen}
          title="Fit to screen"
        >
          Fit
        </button>

        <select
          className="select select-xs select-bordered bg-base-100 text-base-content h-7 min-h-7 text-xs w-20"
          value={componentStore.zoom === 'fit' ? 'fit' : componentStore.zoom}
          onChange={handleZoomChange}
        >
          <option value="fit">Fit</option>
          {zoomLevels.map((level) => (
            <option key={level} value={level}>
              {Math.round(level * 100)}%
            </option>
          ))}
        </select>

        <span className="text-xs text-base-content/60 pl-1.5 border-l border-base-300">
          {componentStore.orientation === 'portrait'
            ? `${device.width}×${device.height}`
            : `${device.height}×${device.width}`}
        </span>
      </div>
    </div>
  );
});

export default ScreenToolbar;

