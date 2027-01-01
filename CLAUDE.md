# SkyoScore – Projektnotizen für Claude

- **Immer auf Deutsch antworten**, per „du“.
- **Merge auf `main` = live**: `.github/workflows/deploy.yml` testet und veröffentlicht nach https://werkdoc.github.io/SkyoScore/. Änderungen auf einem eigenen Branch ab `origin/main` machen, `main` erst nach Freigabe: Sagt der Nutzer im Chat „live schalten“, bringt Claude genau diese Änderung auf `main`, prüft den Deploy und meldet das Ergebnis. Danach den gemergten Branch ohne Nachfrage löschen (GitHub und lokal), aber erst nach erfolgreichem Deploy und nur, wenn alles davon in `main` steckt (`git merge-base --is-ancestor <branch> origin/main`). Andere Branches nie ungefragt löschen.
- Das Repo ist **öffentlich**: keine privaten Daten oder E-Mail-Adressen committen (Commit-Adresse: GitHub-noreply).

## Aufbau
- `js/logic.js` Regeln und Auswertung ohne DOM, getestet in `tests/`. `js/app.js` Ansichten und Ablauf, `js/native.js` Zoom-/Kopiersperre und Haptik.
- Neue Dateien, die offline gebraucht werden, auch in `FILES` in `sw.js` eintragen.
- `__BUILD__` in `sw.js` und `js/version.js` ersetzt der Deploy; lokal läuft deshalb kein Service Worker.
- Alle Apps unter werkdoc.github.io teilen sich localStorage und Caches → immer Präfix `skyo-`, nie fremde Einträge löschen.

- Profilfotos: `skyo-photos` (Name → kleines JPEG, `js/photo.js`), hängen am Namen und nicht am Spiel. Den Ausschnitt wählt man direkt nach der Fotoauswahl (`cropper`); gespeichert wird nur das fertige JPEG, nicht das Original.
- Avatare: `skyo-profiles` (Name → `{ emoji, color, face }`). Im Spiel gilt die Farbe aus `players`, weil doppelte Lieblingsfarben je Spiel ausweichen. Alte Einträge ohne Profil zeigen das neutrale Symbol.
- Rekorde, Serien und Abzeichen werden immer aus `skyo-games` berechnet und nicht extra gespeichert, so stimmen sie auch nach Korrigieren und Löschen.
- Glücksrad: `js/wheel.js`; das Ergebnis liest `segmentAt` aus der sichtbaren Endstellung ab. `state.pending` hält das neue Spiel, bis es startet; der Startspieler steht als `starter` im Spiel (Index oder null, fehlt bei alten Spielen).
- Statusleiste: iOS 26 ignoriert theme-color und liest die Farbe aus festen Elementen am oberen Rand: beim Start `#splash`, danach der Streifen `#bar`. Die Farbe eines Elements merkt es sich, deshalb ersetzt `applyBar()` den Streifen bei jedem Wechsel durch eine Kopie. `body` darf nicht `position: fixed` sein. `status-bar-style` muss `default` bleiben, `black-translucent` kürzt die App unter iOS 26 unten.
- Sprüche in der Rangliste: Texte in `js/sayings.js`, die Situation bestimmt `situation` in `js/logic.js`. Kein Zufall, damit derselbe Stand denselben Spruch zeigt. Je Liste mindestens 8 Sprüche, Anzahl nicht durch 3 teilbar (Test prüft das).
- Szenen dazu: `js/scenes.js`, je Situation eine (4,6 s), höchstens 3 nacheinander und nur auf sichtbaren Karten. Neue Situation = Eintrag in `SAYINGS`, `EXCITING` und `SCENES`.
- Töne: `js/sound.js`, live erzeugt, keine Audiodateien. Zeiten passen zu den Bewegungen in `SCENES`; neue Situation auch in `SOUNDS` eintragen. `soundOn()` muss direkt im Tippen laufen (iOS), `hush()` blendet beim Schließen aus.
- Teilen-Bild: `js/share.js` (Canvas → PNG, Web Share API, sonst Download).
- Effekte: `js/fx.js` (Partikel auf `<canvas>`, Hüpfer, Hochzählen). Sie dürfen nie die Eingabe aufhalten und müssen bei `prefers-reduced-motion` entfallen (`calm`).

## Regeln im Spiel
- Wer die Runde beendet und nicht **allein** die wenigsten Punkte hat, bekommt sie verdoppelt, aber nur positive Punkte. Abschaltbar über die Einstellung `malus` (Standard: an); dann entfällt die Frage nach dem Beender und `finisher` ist null. Umschalten ändert bereits gespielte Runden nicht.
- Spielende, sobald jemand die Zielpunktzahl erreicht; wenigste Punkte gewinnen, Gleichstand = geteilter Sieg.
