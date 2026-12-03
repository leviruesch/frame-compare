# Frame Compare

Startseite mit drei Teilen: Vergleichen, Training (verzögertes Livebild, Clips) und Handy-Kamera.
Videos bleiben auf dem Gerät (IndexedDB). Es gibt keinen Server.

## Hochladen

1. Zwei Bibliotheken speichern (Link öffnen, Strg+S, Namen genau so lassen):
   - `jsQR.js`: https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js
   - `qrcode.js`: https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js
2. Alle Dateien samt diesen beiden ins Hauptverzeichnis des Repositorys hochladen und „Commit changes“.
3. Die App zweimal neu laden, damit die neue Version aktiv ist.

Die bisherigen Videos bleiben erhalten, solange die Adresse gleich bleibt.

## Vor dem Training (einmal mit Internet)

Am Laptop (Chrome oder Edge) die Startseite öffnen, am Handy „Handy als Kamera“. Beide Male auf „✓ Offline bereit“ auf der Startseite achten.

## USB (Pixel)

Kabel anschliessen, in der USB-Benachrichtigung „Webcam“ wählen, in „Training“ die Kamera wählen und starten.

## Hotspot (iPhone, Samsung, Pixel)

1. Hotspot am Handy einschalten, Laptop damit verbinden, in Windows als „Getaktete Verbindung“ markieren.
2. Training → „Handy per Hotspot“, QR-Code mit dem Handy scannen.
3. „Kamera freigeben“, dann den Antwort-Code vom Handy vor die Laptop-Kamera halten.

Wenn es nicht verbindet: Windows-Firewall-Abfrage für den Browser zulassen, VPN ausschalten.

## Clips

Enter (oder der Knopf) nimmt die letzten Sekunden. Anfang und Ende wählen, speichern. Der Puffer fasst rund 95 Sekunden.
Das Training-Fenster muss sichtbar bleiben, sonst pausiert der Browser die Aufnahme. Clips sind WebM-Dateien; auf dem iPhone sind sie eventuell nicht abspielbar.
