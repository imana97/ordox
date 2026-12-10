import { observer } from 'mobx-react-lite';
import { useRef, useEffect, useCallback } from 'react';
import { reaction } from 'mobx';
import CodeEditor from '@uiw/react-textarea-code-editor';
import QRCode from 'react-qr-code';
import { MdRefresh, MdCamera } from 'react-icons/md';
import { componentStore } from '../stores/ComponentStore';
import { uiStore } from '../stores/UIStore';
import { appStore } from '../stores/AppStore';
import { showToast } from '../utils/toast';
import { CodeGenerator } from '../utils/CodeGenerator';
import { getDevice } from '../config/devices';
import { DeviceFrame } from './DeviceFrame';
import { isPreviewMessage } from '../utils/previewFrame';

const Canvas = observer(() => {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const setPreviewFrame = useCallback((frame: HTMLIFrameElement | null) => {
    iframeRef.current = frame;
    uiStore.setIframeRef(frame);
  }, []);
  const iframeLoading = uiStore.canvas.iframeLoading;

  const device = getDevice(componentStore.platform);

  const calculateScale = () => {
    if (!containerRef.current || componentStore.zoom !== 'fit') return;
    
    const container = containerRef.current;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    
    // Account for padding (19.2px on each side = 38.4px total) and frame bezel (16px on each side)
    const containerPadding = 38.4; // 19.2px * 2 (80% of 24px)
    const framePadding = 32; // 16px * 2 (frame bezel)
    const extraBuffer = 10; // Extra buffer to ensure no scrolling
    
    const availableWidth = containerWidth - containerPadding - extraBuffer;
    const availableHeight = containerHeight - containerPadding - extraBuffer;
    
    // Swap dimensions if in landscape mode
    const deviceWidth = componentStore.orientation === 'portrait' ? device.width : device.height;
    const deviceHeight = componentStore.orientation === 'portrait' ? device.height : device.width;
    
    // Calculate scale to fit (include frame padding in device dimensions)
    const totalDeviceWidth = deviceWidth + framePadding;
    const totalDeviceHeight = deviceHeight + framePadding;
    
    const scaleX = availableWidth / totalDeviceWidth;
    const scaleY = availableHeight / totalDeviceHeight;
    const scale = Math.min(scaleX, scaleY, 0.98); // Cap at 98% to ensure fit
    
    uiStore.setCanvasCalculatedScale(Math.max(0.1, scale)); // Minimum 10% scale
  };

  // React to zoom changes
  useEffect(() => {
    // Set up reaction for when zoom changes to 'fit'
    const dispose = reaction(
      () => componentStore.zoom,
      (zoom) => {
        if (zoom === 'fit') {
          // Use RAF to ensure DOM has updated
          requestAnimationFrame(() => {
            calculateScale();
          });
        }
      }
    );

    return dispose;
  }, []);

  // Calculate scale for dependencies
  useEffect(() => {
    if (componentStore.zoom === 'fit') {
      // Use a small delay to ensure DOM has updated
      const timeoutId = setTimeout(calculateScale, 50);
      return () => clearTimeout(timeoutId);
    }
  }, [
    device,
    componentStore.orientation,
    uiStore.panelVisibility.componentPalette,
    uiStore.panelVisibility.structure,
    uiStore.panelVisibility.properties
  ]);

  // Handle window resize
  useEffect(() => {
    window.addEventListener('resize', calculateScale);
    return () => window.removeEventListener('resize', calculateScale);
  }, []);

  const scale = componentStore.zoom === 'fit' ? uiStore.canvas.calculatedScale : componentStore.zoom;

  const isZoomedIn = componentStore.zoom !== 'fit' && componentStore.zoom > 1;
  const isLocalApp = appStore.currentApp?.deploymentStatus === 'local';
  
  // Construct iframe URL from appUrl with active screen route
  const iframeUrl = componentStore.appUrl && componentStore.activeScreen
    ? `${componentStore.appUrl}:19007${componentStore.activeScreen.route || '/home'}`
    : null;

  // Construct base QR URL (without screen route) - use exp:// protocol for Expo Go
  const qrUrl = componentStore.appUrl
    ? `${componentStore.appUrl.replace('https://', 'exp://')}:19007/`
    : null;

  // Update iframe URL when active screen changes
  useEffect(() => {
    if (iframeRef.current && iframeUrl) {
      uiStore.setIframeLoading(true);
      iframeRef.current.src = iframeUrl;
    }
    // Set the initial route for URL bar display
    if (componentStore.activeScreen?.route) {
      uiStore.setCurrentIframeRoute(componentStore.activeScreen.route);
    }
  }, [componentStore.activeScreenId, iframeUrl]);

  // Listen for navigation messages from iframe and sync screen selection
  useEffect(() => {
    // Match route pattern (e.g., "/user/:userId") against actual route (e.g., "/user/123")
    const matchRoute = (pattern: string, actualRoute: string): boolean => {
      const regex = new RegExp(
        '^' + pattern.replace(/:[^/]+/g, '[^/]+') + '$'
      );
      return regex.test(actualRoute);
    };

    const handleMessage = (event: MessageEvent) => {
      if (!isPreviewMessage(event, iframeRef.current) || event.data?.type !== 'navigation') return;
      
      const route = event.data.route;
      if (typeof route !== 'string' || !route.startsWith('/')) return;

      // Find screen with matching route (supports dynamic params like :userId)
      const screen = componentStore.screens.find(s => matchRoute(s.route, route));
      if (screen) {
        // Only update visual indicator, don't reload iframe (preserves navigation stack)
        uiStore.setActiveResource('screen', screen.id);
      }
      // Store the actual route for display in the URL bar
      uiStore.setCurrentIframeRoute(route);
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Generate code for current screen
  const generatedCode = componentStore.activeScreen
    ? CodeGenerator.generateScreenFile(componentStore.activeScreen, componentStore.customDataStores, componentStore.customComponents)
    : '';

  // Get current screen route
  const currentRoute = componentStore.activeScreen?.route || '/';

  const handleReloadPreview = () => {
    if (iframeRef.current && iframeRef.current.src) {
      uiStore.setIframeLoading(true);
      const url = new URL(iframeRef.current.src);
      url.searchParams.set('t', Date.now().toString());
      iframeRef.current.src = url.toString();
    }
  };

  const handleTakeScreenshot = async () => {
    const result = await uiStore.takeScreenshot();
    if (result.success) {
      showToast('Screenshot saved successfully', 'success');
    } else {
      showToast(result.error || 'Screenshot failed', 'error');
    }
  };

  return (
    <div 
      className="flex-1 flex flex-col bg-base-300 select-none" 
      ref={containerRef}
      style={{
        position: 'relative',
        minWidth: 0,
      }}
    >
      {/* Path bar - always visible */}
      <div className="bg-base-200 border-b border-base-300 px-3 py-1 flex items-center gap-2 flex-shrink-0">
        {iframeLoading && iframeUrl ? (
          <span className="loading loading-spinner loading-xs text-base-content/50"></span>
        ) : (
          <button
            className="btn btn-ghost btn-xs btn-square p-0 min-h-0 h-4 w-4"
            onClick={handleReloadPreview}
            title="Reload Preview"
          >
            <MdRefresh size={14} className="text-base-content/50" />
          </button>
        )}
        <span className="text-xs text-base-content/70 font-mono flex-1">{uiStore.canvas.currentIframeRoute || currentRoute}</span>
        <button
          className="btn btn-ghost btn-xs btn-square p-0 min-h-0 h-4 w-4"
          onClick={handleTakeScreenshot}
          disabled={!appStore.canEdit || !iframeUrl}
          title={!iframeUrl ? 'Preview unavailable' : !appStore.canEdit ? 'View-only mode' : 'Take Screenshot'}
        >
          <MdCamera size={14} className="text-base-content/50" />
        </button>
      </div>

      {uiStore.canvas.viewMode === 'device' ? (
        <>
          <div className="flex-1 flex items-center justify-center p-6" style={{ overflow: isZoomedIn ? 'auto' : 'hidden' }}>
            <DeviceFrame device={device} scale={scale} orientation={componentStore.orientation}>
              {!iframeUrl ? (
                <div className="flex items-center justify-center h-full">
                  {isLocalApp ? (
                    <p className="p-4 text-center text-sm text-base-content/70">Deploy this app to open a live preview.</p>
                  ) : (
                    <span className="loading loading-spinner loading-lg"></span>
                  )}
                </div>
              ) : (
                <iframe
                  ref={setPreviewFrame}
                  src={iframeUrl}
                  title="App Preview"
                  className="w-full h-full border-0"
                  sandbox="allow-scripts allow-same-origin"
                  referrerPolicy="origin"
                  onLoad={() => uiStore.setIframeLoading(false)}
                />
              )}
            </DeviceFrame>
          </div>
        </>
      ) : uiStore.canvas.viewMode === 'code' ? (
        <div className="flex-1 bg-base-100" style={{ overflow: 'auto', minWidth: 0 }}>
          <CodeEditor
            value={generatedCode}
            language="tsx"
            placeholder="No screen selected"
            readOnly
            padding={15}
            style={{
              fontSize: 13,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
              whiteSpace: 'pre',
              minHeight: '100%',
            }}
            data-color-mode="dark"
          />
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center p-4 bg-base-100 overflow-auto">
          {!qrUrl ? (
            <div className="flex items-center justify-center">
              {isLocalApp ? (
                <p className="p-4 text-center text-sm text-base-content/70">Deploy this app to preview it in Expo Go.</p>
              ) : (
                <span className="loading loading-spinner loading-lg"></span>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 w-full max-w-xs">
              <div className="text-center">
                <h2 className="text-lg font-bold text-base-content mb-1">
                  Scan to View on Mobile
                </h2>
                <p className="text-xs text-base-content/70">
                  Download the <span className="font-semibold">Expo Go</span> app and scan this QR code to preview your app on a real device
                </p>
              </div>
              
              <div className="bg-base-100 p-4 rounded-lg shadow-lg border border-base-300 w-full aspect-square max-w-[200px]">
                <QRCode
                  value={qrUrl}
                  size={256}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#000000"
                  style={{ width: '100%', height: '100%' }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default Canvas;
