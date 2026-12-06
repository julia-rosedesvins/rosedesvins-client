/** Matches server ImageTransformService MIN_SIDE. */
export const MIN_IMAGE_SIDE_PX = 600;

export function getUploadErrorMessage(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback;
  const e = error as {
    message?: string | string[];
    response?: { data?: { message?: string | string[] } };
  };
  const msg = e.message ?? e.response?.data?.message;
  if (Array.isArray(msg)) {
    const joined = msg.filter(Boolean).join(', ');
    return joined || fallback;
  }
  if (typeof msg === 'string' && msg.trim()) return msg;
  return fallback;
}

export function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image invalide ou format non supporté.'));
    };
    img.src = url;
  });
}

/** Client pre-check; server remains source of truth. */
export async function assertImageMinSide(
  file: File,
  minSide: number = MIN_IMAGE_SIDE_PX,
): Promise<void> {
  let width: number;
  let height: number;
  try {
    ({ width, height } = await getImageDimensions(file));
  } catch (error) {
    // Browsers often cannot decode HEIC; skip client check and rely on the server.
    if (file.type === 'image/heic' || file.type === 'image/heif') {
      return;
    }
    throw error instanceof Error
      ? error
      : new Error('Image invalide ou format non supporté.');
  }

  const shortest = Math.min(width, height);
  if (shortest < minSide) {
    throw new Error(
      `Image trop petite : le côté le plus court doit faire au moins ${minSide} px (reçu ${shortest} px).`,
    );
  }
}
