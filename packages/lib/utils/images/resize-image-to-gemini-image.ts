import sharp from 'sharp';

export const TARGET_SIZE = 1000;

type ResizeImageToGeminiImageOptions = {
  image: Buffer;
  size?: number;
};

export type GeminiImageTransform = {
  size: number;
  originalWidth: number;
  originalHeight: number;
  resizedWidth: number;
  resizedHeight: number;
  offsetX: number;
  offsetY: number;
};

export type ResizeImageToGeminiImageResult = {
  image: Buffer;
  transform: GeminiImageTransform;
};

/**
 * Resize image to a square canvas while preserving aspect ratio.
 * Adds padding to avoid geometric distortion before AI detection.
 */
export const resizeImageToGeminiImage = async ({
  image,
  size = TARGET_SIZE,
}: ResizeImageToGeminiImageOptions) => {
  const metadata = await sharp(image).metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error('Unable to read image dimensions for Gemini resizing');
  }

  const originalWidth = metadata.width;
  const originalHeight = metadata.height;

  const scale = Math.min(size / originalWidth, size / originalHeight);
  const resizedWidth = Math.max(1, Math.round(originalWidth * scale));
  const resizedHeight = Math.max(1, Math.round(originalHeight * scale));
  const offsetX = Math.floor((size - resizedWidth) / 2);
  const offsetY = Math.floor((size - resizedHeight) / 2);

  const resizedImage = await sharp(image)
    .resize(size, size, {
      fit: 'contain',
      background: {
        r: 255,
        g: 255,
        b: 255,
        alpha: 1,
      },
    })
    .toBuffer();

  return {
    image: resizedImage,
    transform: {
      size,
      originalWidth,
      originalHeight,
      resizedWidth,
      resizedHeight,
      offsetX,
      offsetY,
    },
  } satisfies ResizeImageToGeminiImageResult;
};
