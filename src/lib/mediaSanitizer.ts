const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB
const MAX_DIMENSION = 1600;

/**
 * Strips all EXIF, GPS coordinates, camera serial numbers, IPTC, and XMP metadata
 * by decoding the uploaded image into an HTMLCanvasElement and re-encoding it cleanly.
 * Fails closed if the file is unsupported, oversized, or undecodable.
 */
export async function sanitizeImageFile(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, and WebP images are supported.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image exceeds the 10 MB safety limit.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not decode image file safely.'));
      image.src = objectUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas sanitizer is unavailable in this browser.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    // Re-encoding via canvas guarantees EXIF/GPS/IPTC headers are completely stripped.
    const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(outputMime, 0.84);
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      throw new Error('Failed to sanitize image.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
