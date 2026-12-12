export const BLUEPRINT_FILENAME = 'VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md';
export const BLUEPRINT_DOWNLOAD_ENDPOINT = '/api/blueprint/download';
export const BLUEPRINT_STATIC_PATH = '/VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md';

export async function downloadFullTransparencyBlueprint(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  let markdownText: string | null = null;

  for (const url of [BLUEPRINT_DOWNLOAD_ENDPOINT, BLUEPRINT_STATIC_PATH]) {
    try {
      const response = await fetch(url, { cache: 'no-cache' });
      if (response.ok) {
        const text = await response.text();
        if (text.trim().length > 0 && !text.trimStart().startsWith('<!doctype html')) {
          markdownText = text;
          break;
        }
      }
    } catch {
      // Try next fallback URL
    }
  }

  if (!markdownText) {
    return false;
  }

  const blob = new Blob([markdownText], { type: 'text/markdown;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = BLUEPRINT_FILENAME;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    return true;
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
  }
}
