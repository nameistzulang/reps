# REPS – Gym Tracker

Persönlicher Gym-Tracker als Web-App (PWA) fürs iPhone. Läuft komplett im Browser, Daten bleiben auf dem Gerät.

## Installieren
1. Seite in **Safari** öffnen
2. Teilen-Symbol → **„Zum Home-Bildschirm“**
3. REPS vom Homescreen starten – läuft im Vollbild und offline

## Features
- ~880 Übungen mit Bildern (Start-/Endposition als Animation), deutsche Namen für die gängigen Übungen
- Eigene Übungen mit Foto
- Trainingspläne, Live-Training mit Satz-Tracking, Pausentimer, Rekorden
- Progressions-Vorschläge (Double Progression: erst Wiederholungen, dann Gewicht)
- Kraft-Balance: Körperkarte zeigt, welche Muskeln im Verhältnis hinterherhängen
- Trainingsvolumen pro Muskel, Vergleiche (Brust/Rücken, Bizeps/Trizeps, Oberkörper/Beine …)
- Essen: Open-Food-Facts-Suche, Barcode-Scanner, eigene Lebensmittel, Tagesziele mit Rechner
- Fortschrittsfotos, Körpergewicht, Backup-Export/-Import

## Quellen
- Übungen & Bilder: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (Public Domain)
- Lebensmittel: [Open Food Facts](https://world.openfoodfacts.org) (ODbL)
- Barcode: [ZXing](https://github.com/zxing-js/library) (Apache 2.0)

## Update ausrollen
Bei Änderungen in `sw.js` die `VERSION` hochzählen, damit iPhones die neue Version laden.
