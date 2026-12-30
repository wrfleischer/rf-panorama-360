# RF Panorama 360

Joomla-Modul für 360°-Bilder und 360°-Videos, mit Hotspots und Rundgang.

Version 1.2.1 · Joomla 5.2 oder neuer und Joomla 6 · PHP 8.1 oder neuer

## Was es kann
- 360°-Bilder (JPG, PNG, WebP) und 360°-Videos (MP4), auch gemischt in einem Modul
- Hotspots: Text zeigen, Link öffnen oder zur nächsten Aufnahme wechseln (Rundgang)
- Position eines Hotspots im Backend direkt im Bild anklicken
- Vollbild, Zoom, automatische Drehung, Umsehen durch Bewegen des Handys (nur über https)
- Auf Wunsch zuerst ein Vorschaubild, geladen wird nach einem Klick: allgemein oder einzeln pro Aufnahme einstellbar
- Läuft mit jedem Template, mehrere Module pro Seite sind möglich
- Keine Verbindung zu fremden Servern, alle Dateien liegen auf der eigenen Seite
- Deutsch und Englisch

## Installieren
1. ZIP aus dem Ordner [`releases`](releases) herunterladen.
2. In Joomla unter **System → Installieren → Erweiterungen** hochladen.
3. Unter **Inhalt → Module → Neu** das Modul „RF Panorama 360“ wählen.
4. Aufnahme hinzufügen, Position und Menüzuweisung einstellen, Status auf „Veröffentlicht“.

## Aufnahmen vorbereiten
- Bilder und Videos müssen **equirektangular im Seitenverhältnis 2:1** vorliegen. Aufnahmen von 360°-Kameras vorher im Programm des Herstellers als 360°-Bild oder 360°-Video exportieren.
- Videos als **MP4 mit H.264** speichern. Sehr große Videos laufen auf vielen Handys nicht flüssig.
- Bei großen Dateien unter „Start“ die Option „Zuerst Vorschaubild, laden nach Klick“ einstellen. Fehlende Vorschaubilder entstehen beim Speichern automatisch (Ordner `images/rf-panorama-360`).

## Rundgang
Beim Hotspot „Zu anderer Aufnahme wechseln“ wählen und die Nummer der Aufnahme eintragen (1 = erste in der Liste). Nach dem Umsortieren die Nummern prüfen.

## Selbst bauen
`./build.sh` (braucht Node.js und zip). Die Quellen der Skripte liegen in `build/`, das Modul in `src/`.

## Support
Für die Eigennutzung entwickelt. Es gibt keinen festen Support, Wünsche sind willkommen, aber ohne Versprechen.

## Lizenz
GPL-2.0 oder später, siehe [LICENSE](LICENSE). © 2026 Ralf Fleischer

Enthalten sind [Photo Sphere Viewer](https://photo-sphere-viewer.js.org/) und [three.js](https://threejs.org/), beide MIT-Lizenz. Die Lizenztexte stehen in `src/media/THIRD-PARTY.txt`.
