import { describe, expect, it } from 'vitest';
import { isPreviewMessage, previewFrameOrigin } from './previewFrame';

describe('preview frame messages', () => {
  const contentWindow = {} as Window;
  const frame = {
    contentWindow,
    src: 'https://preview.example.test:19007/home',
    getAttribute: () => 'https://preview.example.test:19007/home',
  } as unknown as HTMLIFrameElement;

  it('requires the exact frame window and origin including the preview port', () => {
    const origin = 'https://preview.example.test:19007';
    expect(isPreviewMessage({ origin, source: contentWindow } as MessageEvent, frame)).toBe(true);
    expect(isPreviewMessage({ origin, source: {} as Window } as MessageEvent, frame)).toBe(false);
    expect(isPreviewMessage({ origin: 'https://preview.example.test', source: contentWindow } as MessageEvent, frame)).toBe(false);
  });

  it('rejects absent and non-web preview URLs', () => {
    expect(previewFrameOrigin({ ...frame, getAttribute: () => '' })).toBeNull();
    expect(previewFrameOrigin({ ...frame, src: 'about:blank' })).toBeNull();
  });
});
