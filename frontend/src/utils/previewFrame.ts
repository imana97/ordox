export function previewFrameOrigin(frame: HTMLIFrameElement): string | null {
  if (!frame.getAttribute('src')) return null;
  try {
    const url = new URL(frame.src);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.origin : null;
  } catch {
    return null;
  }
}

export function isPreviewMessage(event: MessageEvent, frame: HTMLIFrameElement | null): boolean {
  return !!frame?.contentWindow && event.source === frame.contentWindow
    && event.origin === previewFrameOrigin(frame);
}
