// Natives App-Gefühl: kein Zoomen, kein Markieren/Kopieren, Haptik.

const inField = (e) => !!e.target.closest?.('input');

export function lockGestures() {
  const stop = (e) => e.preventDefault();
  // iOS ignoriert „user-scalable=no“ teilweise → Zwei-Finger-Gesten zusätzlich abfangen
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(type, stop, { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', stop, { passive: false });
  // Desktop: Strg + Mausrad und Strg + Plus/Minus/0
  window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  window.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].includes(e.key)) e.preventDefault(); });
  // Kopieren, Markieren, Kontextmenü, Ziehen – nur in Namensfeldern erlaubt
  for (const type of ['copy', 'cut', 'selectstart', 'contextmenu', 'dragstart']) {
    document.addEventListener(type, (e) => { if (!inField(e)) e.preventDefault(); });
  }
}

const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let tickLabel = null;

// iPhone kennt navigator.vibrate nicht; das Umschalten eines versteckten Schalters löst dort einen Tick aus
function iosTick() {
  if (!tickLabel) {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.id = 'haptic-switch';
    input.tabIndex = -1;
    tickLabel = document.createElement('label');
    tickLabel.htmlFor = input.id;
    for (const el of [input, tickLabel]) {
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
    }
    document.body.append(input, tickLabel);
  }
  tickLabel.click();
}

export function haptic(enabled, strong = false) {
  if (!enabled) return;
  try {
    if (navigator.vibrate) navigator.vibrate(strong ? [12, 60, 18] : 10);
    else if (isIOS) { iosTick(); if (strong) setTimeout(iosTick, 90); }
  } catch { /* nicht unterstützt */ }
}
