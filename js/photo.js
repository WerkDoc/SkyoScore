// Profilfoto: Ausschnitt wählen (schieben, zoomen) und als kleines JPEG speichern (~15 KB),
// denn alle Apps unter werkdoc.github.io teilen sich rund 5 MB Speicher.
const SIZE = 256;
const MAX_ZOOM = 4;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// ---------- Ausschnitt: Quadrat { x, y, side } in Bildpunkten des Fotos ----------
export function startCrop(w, h) {
  const side = Math.min(w, h);
  return { x: (w - side) / 2, y: (h - side) * 0.35, side }; // Gesichter sitzen im Hochformat meist etwas über der Mitte
}

/** Die Bildstelle unter `from` wandert nach `to` (Anteile 0–1 der Ansicht), dabei wird um `zoom` vergrößert. Das Foto füllt die Ansicht immer ganz. */
export function moveCrop(w, h, crop, from, to = from, zoom = 1) {
  const full = Math.min(w, h);
  const side = clamp(crop.side / zoom, full / MAX_ZOOM, full);
  return {
    x: clamp(crop.x + from.x * crop.side - to.x * side, 0, w - side),
    y: clamp(crop.y + from.y * crop.side - to.y * side, 0, h - side),
    side,
  };
}

// ---------- Bild ----------
/** Foto als Canvas laden, für die Ansicht verkleinert (iPhone-Fotos haben bis zu 48 Megapixel) */
export async function loadPhoto(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  try {
    img.src = url;
    await img.decode();
    const { naturalWidth: w, naturalHeight: h } = img;
    const scale = Math.min(1, (SIZE * MAX_ZOOM) / Math.min(w, h), 4096 / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
    img.src = '';
  }
}

export function cutPhoto(source, { x, y, side }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, x, y, side, side, 0, 0, SIZE, SIZE);
  const data = canvas.toDataURL('image/jpeg', 0.82);
  canvas.width = canvas.height = 0;
  return data;
}

// ---------- Bedienung ----------
/** Foto in `stage` verschiebbar machen; `slider` (0–100) zoomt mit. Liefert eine Funktion, die den aktuellen Ausschnitt nennt. */
export function cropper(stage, slider, source) {
  const { width: w, height: h } = source;
  const middle = { x: 0.5, y: 0.5 };
  const fingers = new Map();
  let crop = startCrop(w, h);

  const draw = () => {
    const k = stage.clientWidth / crop.side;
    source.style.transform = `translate(${-crop.x * k}px, ${-crop.y * k}px) scale(${k})`;
  };
  const move = (from, to, zoom) => {
    crop = moveCrop(w, h, crop, from, to, zoom);
    draw();
    // Gleichmäßiger Regler: jeder Schritt vergrößert um denselben Faktor
    const value = (Math.log(Math.min(w, h) / crop.side) / Math.log(MAX_ZOOM)) * 100;
    slider.value = value;
    slider.style.setProperty('--p', `${value}%`);
  };
  /** Mitte und Abstand der (höchstens zwei) Finger */
  const grip = () => {
    const box = stage.getBoundingClientRect();
    const [a, b = a] = [...fingers.values()];
    return {
      at: { x: ((a.x + b.x) / 2 - box.left) / box.width, y: ((a.y + b.y) / 2 - box.top) / box.height },
      gap: Math.hypot(a.x - b.x, a.y - b.y),
    };
  };

  stage.addEventListener('pointerdown', (e) => {
    if (fingers.size === 2 || e.button) return;
    stage.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  stage.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return;
    const before = grip();
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const now = grip();
    move(before.at, now.at, before.gap && now.gap ? now.gap / before.gap : 1);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stage.addEventListener(type, (e) => fingers.delete(e.pointerId));
  }
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const box = stage.getBoundingClientRect();
    move({ x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height }, undefined, Math.exp(-e.deltaY / 400));
  }, { passive: false });
  stage.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!step) return;
    e.preventDefault();
    move(middle, { x: 0.5 + step[0] * 0.04, y: 0.5 + step[1] * 0.04 });
  });
  slider.addEventListener('input', () => move(middle, middle, crop.side / (Math.min(w, h) / MAX_ZOOM ** (slider.value / 100))));

  stage.prepend(source);
  draw();
  new ResizeObserver(draw).observe(stage); // z. B. nach dem Drehen des Geräts
  return () => crop;
}
