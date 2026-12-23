# Abgleich einrichten: Synology DS223j

> **Noch nicht ausführen.** Erst nach der unabhängigen Durchsicht des Vorschlags und Richards Freigabe.

Der Speicher läuft als kleines Programm auf der Synology und ist nur im Heimnetz erreichbar: keine Portfreigabe,
kein QuickConnect, kein Reverse-Proxy. Er bekommt nur verschlüsselte Daten. Am einfachsten geht die Einrichtung am PC.

## 1. Code erzeugen (am PC)

1. Charlemos in Chrome öffnen, Zahnrad, „Automatischer Abgleich“ → **Neuen Code erzeugen**.
2. Den **Abgleich-Code** im Passwortmanager speichern. Er kommt später auf Handy und Pad.
3. Den **Zugangswert** (64 Zeichen) in eine Textdatei `zugang.txt` kopieren, sonst steht dort nichts.
   Am PC nicht auf „Verbinden“ tippen, der PC wird nicht gebraucht.

## 2. Synology vorbereiten

1. **Node.js v22** im Paketzentrum: Ist es schon da (manche Synology-Pakete bringen es mit)? Das notieren, es ist für den
   Rückweg wichtig. Sonst installieren. Nötig ist mindestens 22.23.4-1011
   ([Synology-SA-26:15](https://www.synology.com/en-us/security/advisory/Synology_SA_26_15)).
2. **Benutzer** `charlemos` anlegen: Gruppe nur `users`, keine Administratorrechte, zufälliges Kennwort, alle Anwendungen
   auf „Verweigern“, auf alle anderen freigegebenen Ordner „Kein Zugriff“.
3. **Freigegebenen Ordner** `charlemos` anlegen, Papierkorb aus. Lesen/Schreiben nur für `charlemos` und den Verwalter.
   `server.mjs`, `start.sh` und `zugang.txt` hineinlegen. Der Ordner kommt nicht in die Auswahl von Hyper Backup.
4. **Aufgabe:** Systemsteuerung → Aufgabenplaner → Erstellen → Ausgelöste Aufgabe → Benutzerdefiniertes Skript.
   Name `Charlemos`, Ereignis **Hochfahren**, Benutzer **charlemos** (nicht `root`), Befehl
   `sh /volume1/charlemos/start.sh` (bei einem anderen Volume die Zahl anpassen). Einmal **Ausführen**.
5. **Firewall**, nur wenn sie schon eingeschaltet ist: zwei Regeln für TCP-Port 8377, oben „Zulassen“ aus
   192.168.178.0/255.255.255.0, direkt darunter „Verweigern“ für alle. Ist die Firewall aus, sie hierfür nicht nebenbei
   einschalten, denn das wirkt auf alle Dienste der Synology. Das Programm lehnt fremde Netze auch selbst ab.
6. In der FRITZ!Box bei der Synology „Diesem Netzwerkgerät immer die gleiche IPv4-Adresse zuweisen“ einschalten.
7. **Probe** am PC: `http://<IP der Synology>:8377` öffnen. Es erscheint `{"dienst":"charlemos-abgleich","bereit":true}`.
   Wenn nicht, nennt `protokoll.txt` im Ordner den Grund.

## 3. Geräte verbinden (zuerst das Handy)

1. Im Heim-WLAN: Zahnrad → Automatischer Abgleich → Adresse `http://<IP der Synology>:8377` und Abgleich-Code eingeben → **Verbinden**.
2. Chrome fragt einmal, ob Charlemos auf Geräte im lokalen Netzwerk zugreifen darf → **Zulassen**.
3. Danach dasselbe auf dem Pad.

Vor dem ersten Abgleich legt die App von selbst eine Sicherung in den Downloads ab.

## 4. Unterwegs

Unterwegs merkt sich die App alles auf dem Gerät und holt den Abgleich nach, sobald sie im Heim-WLAN geöffnet wird.

## 5. Wieder entfernen

1. Auf Handy und Pad: Zahnrad → Automatischer Abgleich → **Abgleich beenden**. Der Lernstand bleibt auf den Geräten.
2. Aufgabe `Charlemos` im Aufgabenplaner löschen und die Synology neu starten (beendet das Programm sicher).
3. Freigegebenen Ordner `charlemos` löschen. Damit sind alle Daten und Tagesstände weg.
4. Benutzer `charlemos` und die beiden Firewall-Regeln löschen.
5. Node.js v22 nur deinstallieren, wenn es vorher nicht da war und das Paketzentrum keine Abhängigkeit meldet.
6. In der FRITZ!Box die feste Adresse zurücknehmen, wenn sie sonst niemand braucht.

## Gut zu wissen

- Der Ordner `daten` enthält den verschlüsselten Lernstand, `daten/sicherung` die letzten 30 Tagesstände.
- Tagesstand zurückholen: Aufgabe stoppen, die Datei als `daten/stand.json` ablegen, Aufgabe starten. Fortschritte,
  die noch auf den Geräten sind, kommen beim nächsten Abgleich wieder dazu.
- Der Zugriff auf eine http-Adresse im Heimnetz funktioniert in Chrome ab Version 142, nicht in Safari.
- `zugang.txt` und der Abgleich-Code gehören nicht ins Repository.
- Tests: `node abgleich/test.mjs`
