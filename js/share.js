// Ergebnis als Bild zum Teilen, komplett auf dem Gerät gezeichnet
const W = 1080;
const M = 56;          // Rand
const TEXT = M + 214;  // Beginn von Name und Abzeichen
const FONT = '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
const CHIP = 50;

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function load(src) {
  if (!src) return null;
  const img = new Image();
  img.src = src;
  try { await img.decode(); return img; } catch { return null; }
}

/** Schrift so weit verkleinern, bis der Text in die Breite passt */
function fit(ctx, text, weight, size, width) {
  do ctx.font = `${weight} ${size}px ${FONT}`; while (ctx.measureText(text).width > width && (size -= 2) > 18);
}

/** Abzeichen auf Zeilen verteilen */
function chipLines(ctx, badges) {
  ctx.font = `700 26px ${FONT}`;
  const lines = [];
  let x = Infinity;
  for (const b of badges) {
    const text = `${b.icon} ${b.title}`;
    const w = ctx.measureText(text).width + 36;
    if (x + w > W - M - 28 - TEXT) { lines.push([]); x = 0; }
    lines[lines.length - 1].push({ text, x, w });
    x += w + 10;
  }
  return lines;
}

/** rows: { rank, name, total, color, photo, emoji, badges } → PNG als Blob */
export async function makeCard({ headline, info, rows }) {
  const [logo, ...photos] = await Promise.all([load('./icons/icon-512.png'), ...rows.map((r) => load(r.photo))]);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const chips = rows.map((r) => chipLines(ctx, r.badges));
  const heights = chips.map((lines) => 132 + (lines.length ? lines.length * (CHIP + 10) + 8 : 0));
  const TOP = 590;
  const H = TOP + heights.reduce((sum, h) => sum + h + 20, 0) + 84;
  canvas.width = W;
  canvas.height = H;

  // Himmelblauer Verlauf mit Strahlen wie im Splashscreen
  const sky = ctx.createLinearGradient(0, 0, W * 0.3, H);
  sky.addColorStop(0, '#55c2f9');
  sky.addColorStop(0.5, '#4aa9f3');
  sky.addColorStop(1, '#2f74e6');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  const cy = 170;
  const rays = ctx.createRadialGradient(W / 2, cy, 60, W / 2, cy, 900);
  rays.addColorStop(0, 'rgba(255,255,255,.5)');
  rays.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rays;
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10;
    ctx.beginPath();
    ctx.moveTo(W / 2, cy);
    ctx.arc(W / 2, cy, 900, a, a + Math.PI / 20);
    ctx.fill();
  }

  if (logo) {
    ctx.save();
    ctx.shadowColor = 'rgba(30,80,150,.4)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#55b4f7';
    rounded(ctx, W / 2 - 115, 56, 230, 230, 53);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.clip();
    ctx.drawImage(logo, W / 2 - 115, 56, 230, 230);
    ctx.restore();
  }
  ctx.textBaseline = 'alphabetic';
  ctx.font = `900 84px ${FONT}`;
  const left = ctx.measureText('SKYO').width;
  const start = (W - left - ctx.measureText('SCORE').width) / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.fillText('SKYO', start, 386);
  ctx.fillStyle = '#fff';
  ctx.fillText('SCORE', start + left, 386);
  ctx.textAlign = 'center';
  fit(ctx, headline, 800, 56, W - 2 * M);
  ctx.fillText(headline, W / 2, 478);
  ctx.font = `600 32px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,.88)';
  ctx.fillText(info, W / 2, 534);

  let y = TOP;
  rows.forEach((r, i) => {
    const h = heights[i];
    ctx.fillStyle = r.rank === 1 ? '#fff' : 'rgba(255,255,255,.93)';
    rounded(ctx, M, y, W - 2 * M, h, 36);
    ctx.fill();
    if (r.rank === 1) { ctx.lineWidth = 7; ctx.strokeStyle = '#f9c513'; ctx.stroke(); }
    const mid = y + 66;

    ctx.beginPath();
    ctx.arc(M + 50, mid, 27, 0, 7);
    ctx.fillStyle = r.rank === 1 ? '#f9c513' : '#e2e8f0';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#1e293b';
    ctx.font = `900 32px ${FONT}`;
    ctx.fillText(r.rank, M + 50, mid + 2);

    // Avatar
    const ax = M + 144;
    ctx.save();
    ctx.beginPath();
    ctx.arc(ax, mid, 46, 0, 7);
    ctx.fillStyle = `${r.color}33`;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = r.color;
    ctx.stroke();
    ctx.clip();
    if (photos[i]) ctx.drawImage(photos[i], ax - 46, mid - 46, 92, 92);
    else {
      ctx.fillStyle = r.color;
      ctx.font = `${r.emoji ? 54 : '900 46'}px ${FONT}`;
      ctx.fillText(r.emoji || [...r.name][0].toUpperCase(), ax, mid + 4);
    }
    ctx.restore();

    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'right';
    ctx.font = `900 54px ${FONT}`;
    ctx.fillText(r.total, W - M - 34, mid + 2);
    const room = W - M - 34 - ctx.measureText(r.total).width - 24 - TEXT;
    ctx.textAlign = 'left';
    fit(ctx, r.name, 800, 44, room);
    ctx.fillText(r.name, TEXT, mid + 2);

    ctx.font = `700 26px ${FONT}`;
    chips[i].forEach((line, n) => line.forEach((c) => {
      const top = y + 122 + n * (CHIP + 10);
      ctx.fillStyle = `${r.color}2e`;
      rounded(ctx, TEXT + c.x, top, c.w, CHIP, CHIP / 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillText(c.text, TEXT + c.x + 18, top + CHIP / 2 + 1);
    }));
    ctx.textBaseline = 'alphabetic';
    y += h + 20;
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.font = `600 28px ${FONT}`;
  ctx.fillText('Gezählt mit SkyoScore', W / 2, H - 42);

  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/png'); });
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error('Bild konnte nicht erstellt werden');
  return blob;
}

/** Teilen-Menü öffnen, sonst herunterladen. Ergebnis: 'shared', 'saved', 'cancelled' oder 'again' (noch einmal tippen) */
export async function shareImage(blob, name) {
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if (e.name === 'AbortError') return 'cancelled';
      if (e.name === 'NotAllowedError') return 'again'; // Tippen lag zu lange zurück, das Bild ist jetzt aber fertig
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return 'saved';
}
