export async function compressImage(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return file;
  }

  const url = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const maxSize = 800;

    const scale = Math.min(
      1,
      maxSize / image.naturalWidth,
      maxSize / image.naturalHeight
    );

    const canvas = document.createElement('canvas');

    canvas.width = Math.max(
      1,
      Math.round(image.naturalWidth * scale)
    );

    canvas.height = Math.max(
      1,
      Math.round(image.naturalHeight * scale)
    );

    const context = canvas.getContext('2d');

    if (!context) return file;

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';

    context.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, 'image/webp', 0.82);
    });

    if (!blob || blob.size >= file.size) {
      return file;
    }

    return blob;

  } catch {
    return file;

  } finally {
    URL.revokeObjectURL(url);
  }
}
