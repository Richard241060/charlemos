# Abgleich einrichten: Synology DS223j

Der Speicher läuft als kleines Programm auf der Synology. Er bekommt nur verschlüsselte Daten.
Am Router wird kein Port geöffnet. Am einfachsten geht die Einrichtung am PC.

Voraussetzung: DSM 7.2 oder neuer (Systemsteuerung → Info-Center).

## 1. Code erzeugen (am PC)

1. Charlemos in Chrome öffnen, Zahnrad, „Automatischer Abgleich“ → **Neuen Code erzeugen**.
2. Den **Abgleich-Code** im Passwortmanager speichern. Er kommt später auf Handy und Pad.
3. Den **Zugangswert** (64 Zeichen) in eine Textdatei `zugang.txt` kopieren, sonst steht dort nichts.
   Am PC nicht auf „Verbinden“ tippen, der PC wird nicht gebraucht.

## 2. Synology vorbereiten

1. **Uhr stellen:** Systemsteuerung → Regionale Optionen → Zeit → mit NTP-Server synchronisieren.
   Der Abgleich funktioniert auch mit falscher Uhr, andere Dienste der Synology nicht unbedingt.
2. **Node.js v22** im Paketzentrum installieren oder aktualisieren, mindestens Version 22.23.4-1011
   (ältere haben eine [kritische Sicherheitslücke](https://www.synology.com/en-us/security/advisory/Synology_SA_26_15)),
   und automatische Updates für das Paket einschalten.
3. Einen gemeinsamen Ordner `charlemos` anlegen und dort `server.mjs`, `start.sh` und `zugang.txt` hineinlegen.
   Ordner nur für den eigenen Benutzer freigeben.
4. Systemsteuerung → Aufgabenplaner → Erstellen → Ausgelöste Aufgabe → Benutzerdefiniertes Skript:
   - Name `Charlemos`, Ereignis **Hochfahren**, als Benutzer den eigenen Benutzer wählen (nicht `root`)
   - Befehl: `sh /volume1/charlemos/start.sh` (liegt der Ordner auf einem anderen Volume, die Zahl anpassen)
5. Die Aufgabe markieren und einmal **Ausführen**.
6. In der FRITZ!Box bei der Synology „Diesem Netzwerkgerät immer die gleiche IPv4-Adresse zuweisen“ einschalten.
7. Probe am PC: `http://<IP der Synology>:8377` öffnen. Es erscheint `{"dienst":"charlemos-abgleich","bereit":true}`.
   Wenn nicht: Die Datei `protokoll.txt` im Ordner nennt den Grund.

## 3. Geräte verbinden (zuerst das Handy)

1. Im Heim-WLAN: Zahnrad → Automatischer Abgleich → Adresse `http://<IP der Synology>:8377` und Abgleich-Code eingeben → **Verbinden**.
2. Chrome fragt einmal, ob Charlemos auf Geräte im lokalen Netzwerk zugreifen darf → **Zulassen**.
3. Danach dasselbe auf dem Pad.

Vor dem ersten Abgleich legt die App von selbst eine Sicherung in den Downloads ab.

## 4. Unterwegs (nur bei Bedarf)

Zu Hause gleicht die App im WLAN ab. Unterwegs merkt sie sich alles und holt den Abgleich nach.
Soll er auch unterwegs sofort laufen, braucht jedes Gerät einen eigenen WireGuard-Zugang:

1. FRITZ!Box: Internet → Freigaben → VPN (WireGuard) → Verbindung hinzufügen → Einzelgerät.
2. QR-Code mit der WireGuard-App auf dem Gerät scannen.
3. In der WireGuard-App bei „Erlaubte IPs“ nur `<IP der Synology>/32` eintragen. Sonst läuft das ganze Internet
   des Geräts über den Anschluss zu Hause.

## Gut zu wissen

- Der Ordner `daten` enthält den verschlüsselten Lernstand, `daten/sicherung` die letzten 30 Tagesstände.
- Tagesstand zurückholen: Aufgabe stoppen, die Datei als `daten/stand.json` ablegen, Aufgabe starten. Fortschritte,
  die noch auf den Geräten sind, kommen beim nächsten Abgleich wieder dazu.
- Der Zugriff auf eine http-Adresse im Heimnetz funktioniert in Chrome ab Version 142, nicht in Safari.
- `zugang.txt` und der Abgleich-Code gehören nicht ins Repository.
- Tests: `node abgleich/test.mjs`
