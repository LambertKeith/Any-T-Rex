export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const AUDIO_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg'];

export interface FileValidation {
  ok: boolean;
  message?: string;
}

export function validateImageFile(file: File): FileValidation {
  if (!IMAGE_TYPES.includes(file.type)) {
    return { ok: false, message: 'Unsupported image type.' };
  }

  if (file.size > 4 * 1024 * 1024) {
    return { ok: false, message: 'Image file is larger than 4 MB.' };
  }

  return { ok: true };
}

export function validateAudioFile(file: File): FileValidation {
  if (!AUDIO_TYPES.includes(file.type)) {
    return { ok: false, message: 'Unsupported audio type.' };
  }

  if (file.size > 2 * 1024 * 1024) {
    return { ok: false, message: 'Audio file is larger than 2 MB.' };
  }

  return { ok: true };
}

export async function decodeImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.decoding = 'async';
  image.src = url;

  try {
    await image.decode();
    return image;
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

