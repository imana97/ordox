/**
 * Screenshot Capture Utility
 * Captures screenshots from the iframe app preview using postMessage communication
 */

import { componentStore } from '../stores/ComponentStore';
import { getDevice } from '../config/devices';
import { isPreviewMessage, previewFrameOrigin } from './previewFrame';

interface ScreenshotResult {
  success: boolean;
  imageData?: string;
  width?: number;
  height?: number;
  error?: string;
}

// Store pending screenshot requests
const pendingRequests = new Map<string, {
  resolve: (result: ScreenshotResult) => void;
  timeout: NodeJS.Timeout;
  frame: HTMLIFrameElement;
  origin: string;
}>();

// Initialize message listener once
let isListenerInitialized = false;

function initializeListener() {
  if (isListenerInitialized) return;
  isListenerInitialized = true;

  window.addEventListener('message', (event) => {
    if (event.data?.type !== 'screenshot-response') return;

    const { requestId, success, imageData, width, height, error } = event.data;
    const pending = pendingRequests.get(requestId);

    if (pending && event.origin === pending.origin && isPreviewMessage(event, pending.frame)) {
      clearTimeout(pending.timeout);
      pendingRequests.delete(requestId);

      if (success === true && typeof imageData === 'string' && imageData.startsWith('data:image/png;base64,')
          && Number.isFinite(width) && Number.isFinite(height)) {
        pending.resolve({ success: true, imageData, width, height });
      } else {
        pending.resolve({ success: false, error: typeof error === 'string' ? error : 'Screenshot failed' });
      }
    }
  });
}

/**
 * Capture a screenshot from the iframe
 * @returns Promise with base64 image data
 */
export async function captureScreenshot(): Promise<ScreenshotResult> {
  initializeListener();

  // Get current device dimensions
  const device = getDevice(componentStore.platform);
  const width = componentStore.orientation === 'portrait' ? device.width : device.height;
  const height = componentStore.orientation === 'portrait' ? device.height : device.width;

  // Find the iframe element
  const iframe = document.querySelector('iframe[title="App Preview"]') as HTMLIFrameElement | null;
  
  const source = iframe?.contentWindow;
  const origin = iframe && previewFrameOrigin(iframe);
  if (!iframe || !source || !origin) {
    return { success: false, error: 'App preview iframe not found' };
  }

  // Generate unique request ID
  const requestId = `screenshot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Create promise that will be resolved when we get a response
  return new Promise((resolve) => {
    // Set timeout for screenshot capture (10 seconds)
    const timeout = setTimeout(() => {
      pendingRequests.delete(requestId);
      resolve({ success: false, error: 'Screenshot capture timed out' });
    }, 10000);

    // Store the pending request
    pendingRequests.set(requestId, { resolve, timeout, frame: iframe, origin });

    // Send request to iframe
    source.postMessage({
      type: 'screenshot-request',
      requestId,
      width,
      height,
    }, origin);
  });
}

/**
 * Get current device dimensions for reference
 */
export function getCurrentDeviceDimensions(): { width: number; height: number } {
  const device = getDevice(componentStore.platform);
  const width = componentStore.orientation === 'portrait' ? device.width : device.height;
  const height = componentStore.orientation === 'portrait' ? device.height : device.width;
  return { width, height };
}

