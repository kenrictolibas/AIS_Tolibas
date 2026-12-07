export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_DIMENSION_PX = 1024;
export const JPEG_QUALITY = 0.8;

export interface ProcessedImage {
  base64: string;
  mimeType: 'image/jpeg';
  previewDataUrl: string;
  width: number;
  height: number;
  originalName: string;
  processedSizeKb: number;
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return 'Unsupported file type. Please choose a JPEG, PNG, or WebP photo of your go bag.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return `File is too large (${sizeMb} MB). Please choose a photo under 10 MB.`;
  }
  return null;
}

export async function processImageForUpload(file: File): Promise<ProcessedImage> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not read the selected image file.'));
      image.src = objectUrl;
    });

    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;

    if (!naturalWidth || !naturalHeight) {
      throw new Error('The selected image appears to be empty or corrupted.');
    }

    const longestSide = Math.max(naturalWidth, naturalHeight);
    const scale = longestSide > MAX_DIMENSION_PX ? MAX_DIMENSION_PX / longestSide : 1;
    const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas image processing is unavailable in this browser.');
    }

    // Fill white background before drawing in case a PNG/WebP has transparent areas
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const previewDataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const commaIdx = previewDataUrl.indexOf(',');
    if (commaIdx === -1) {
      throw new Error('Failed to encode processed image.');
    }

    const base64 = previewDataUrl.slice(commaIdx + 1);
    const approxBytes = Math.round((base64.length * 3) / 4);

    return {
      base64,
      mimeType: 'image/jpeg',
      previewDataUrl,
      width: targetWidth,
      height: targetHeight,
      originalName: file.name,
      processedSizeKb: Math.max(1, Math.round(approxBytes / 1024)),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
