// Profilfoto verkleinern: quadratischer Ausschnitt als kleines JPEG (~15 KB),
// denn alle Apps unter werkdoc.github.io teilen sich rund 5 MB Speicher.
const SIZE = 256;

export async function makePhoto(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  const canvas = document.createElement('canvas');
  try {
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const x = (img.naturalWidth - side) / 2;
    const y = (img.naturalHeight - side) * 0.35; // Gesichter sitzen im Hochformat meist etwas über der Mitte
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x, y, side, side, 0, 0, SIZE, SIZE);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
    img.src = '';
    canvas.width = canvas.height = 0;
  }
}
