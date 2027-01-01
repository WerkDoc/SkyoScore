# SkyoScore

Punktezähler für Skyjo als Web-App (PWA): https://werkdoc.github.io/SkyoScore/

- 2 bis 8 Spieler, Zielpunktzahl 50 bis 200
- Punkte je Runde eintragen, der Malus ×2 wird automatisch berechnet (in den Einstellungen abschaltbar)
- Eigene Profilfotos je Spieler mit frei wählbarem Ausschnitt (verschieben und zoomen), werden nur auf dem Gerät gespeichert
- Aktuelle Rangliste, Spielverlauf und ewige Rangliste
- Letzte Runde korrigieren, laufendes Spiel später fortsetzen
- Glücksrad „Wer beginnt?“ vor jedem Spiel (überspringbar)
- Emoji-Avatar und Lieblingsfarbe je Spieler, Spaß-Abzeichen am Spielende, über 100 lustige Sprüche mit kleinen animierten Szenen und passenden Tönen (abschaltbar) in der Rangliste
- Persönliche Rekorde und Siegesserien, Ergebnis als Bild teilen
- Kleine Effekte für Kinder: Sterne bei 0 und Minuspunkten, wackelnder Malus, Konfetti, Platztausch in der Rangliste
- Kurzer Splashscreen beim Start (Tippen überspringt ihn)
- Hell/Dunkel, funktioniert offline, alle Daten bleiben auf dem Gerät

**Aufs iPhone:** Seite in Safari öffnen → Teilen → „Zum Home-Bildschirm“.

## Entwicklung

Kein Build-Schritt, reines HTML/CSS/JavaScript.

- Lokal starten: `python -m http.server 5190` und http://localhost:5190 öffnen
- Regeln testen: `node --test tests/*.test.mjs`
- Icons: `tools/icon.html` (`?pad` = maskable) mit Chrome headless in 512×512 speichern

Inoffizielle App, keine Verbindung zum Hersteller des Spiels.
