export const BLUEPRINT_FILENAME = 'VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md';
export const BLUEPRINT_DOWNLOAD_ENDPOINT = '/api/blueprint/download';
export const BLUEPRINT_STATIC_PATH = '/VOYEXA_FULL_TRANSPARENCY_BLUEPRINT.md';

export const CHANGED_AUDIT_BUNDLE_FILENAME = 'VOYEXA_CHANGED_FILES_ANALYSIS.md';
export const CHANGED_AUDIT_BUNDLE_STATIC_PATH = '/VOYEXA_CHANGED_FILES_ANALYSIS.md';
export const FULL_AUDIT_BUNDLE_FILENAME = 'VOYEXA_FULL_CODEBASE_ANALYSIS.md';
export const AUDIT_BUNDLE_DOWNLOAD_ENDPOINT = '/api/audit-bundle/download';

async function downloadMarkdownFromUrls(
  urls: string[],
  filename: string
): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  let markdownText: string | null = null;

  for (const url of urls) {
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
    anchor.download = filename;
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

export async function downloadFullTransparencyBlueprint(): Promise<boolean> {
  return downloadMarkdownFromUrls(
    [BLUEPRINT_DOWNLOAD_ENDPOINT, BLUEPRINT_STATIC_PATH],
    BLUEPRINT_FILENAME
  );
}

export async function downloadCodebaseAuditBundle(
  scope: 'changed' | 'all'
): Promise<boolean> {
  if (scope === 'changed') {
    return downloadMarkdownFromUrls(
      [`${AUDIT_BUNDLE_DOWNLOAD_ENDPOINT}?scope=changed`, CHANGED_AUDIT_BUNDLE_STATIC_PATH],
      CHANGED_AUDIT_BUNDLE_FILENAME
    );
  }
  return downloadMarkdownFromUrls(
    [`${AUDIT_BUNDLE_DOWNLOAD_ENDPOINT}?scope=all`],
    FULL_AUDIT_BUNDLE_FILENAME
  );
}

