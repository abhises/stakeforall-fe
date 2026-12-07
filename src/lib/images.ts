/** The widest a blog picture is stored; bigger photos are scaled down in the browser before upload. */
const MAX_SIDE = 2000;
/** Files up to this size that are small enough already are uploaded as they are. */
const KEEP_BYTES = 600_000;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/**
 * Gets a picture ready for the blog's image library: big photos are scaled down to 2000 px and saved as WebP, so a
 * 6 MB phone photo becomes a few hundred KB. GIFs are kept as they are (they may move).
 */
export async function prepareImage(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error("Use a JPEG, PNG, WebP or GIF picture.");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Couldn't read that picture.");
  });
  const { width, height } = bitmap;
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  if (file.type === "image/gif" || (scale === 1 && file.size <= KEEP_BYTES)) {
    bitmap.close();
    if (file.size > 4_000_000) throw new Error("That picture is over 4 MB.");
    return { blob: file, width, height };
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't convert that picture."))), "image/webp", 0.85),
  );
  return { blob, width: canvas.width, height: canvas.height };
}

/** "1.2 MB", "340 KB" */
export const fileSize = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);
