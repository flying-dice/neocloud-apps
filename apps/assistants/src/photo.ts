/** A chosen image as a small square JPEG data URL (256 px), small enough for the registry to keep. */
export async function photoFrom(file: File | undefined, size = 256): Promise<string> {
  if (!file?.type.startsWith('image/')) throw new Error('Choose a picture.');
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  // Centre-cropped to a square, as a contact's picture is.
  canvas.getContext('2d')!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close?.();
  const url = canvas.toDataURL('image/jpeg', 0.85);
  if (url.length > 200_000) throw new Error('That picture is too detailed to keep. Choose another.');
  return url;
}
