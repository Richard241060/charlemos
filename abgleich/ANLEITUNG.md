# Abgleich einrichten: Synology DS223j

> Unabhängig durchgesehen und freigegeben am 28.12.2026. Änderungen an der Synology nur mit Zustimmung des Besitzers.

Der Speicher läuft als kleines Programm auf der Synology und ist nur im Heimnetz erreichbar: keine Portfreigabe,
kein Reverse-Proxy. QuickConnect braucht er nicht. Ist es für andere Dienste an, vermittelt es nach unserem Wissen nur
Dienste von DSM, nicht Port 8377 (nachsehen: in DSM unter „Externer Zugriff“ und in der FRITZ!Box unter
„Portfreigaben“ steht für 8377 nichts). Er bekommt nur verschlüsselte Daten. Am einfachsten geht die Einrichtung am PC.

**Vorher:** Das Pad muss ein Android-Gerät mit Chrome ab Version 142 sein; auf einem iPad geht der Abgleich nicht.
Liegt auf einem alten Handy noch Lernstand, der auf dem neuen fehlt, vorher mit „Lernstand sichern“ und
„Lernstand laden …“ übertragen.
Während der nächtlichen Sicherungen müssen mindestens 150 MB Arbeitsspeicher verfügbar bleiben. Gemeint ist nicht nur
„Frei“: Buffer und Zwischenspeicher gibt die Synology bei Bedarf großenteils her. Faustregel: Im Ressourcen-Monitor
steigt die Auslastung des Arbeitsspeichers nachts nicht über 80 %. Sonst nicht einrichten.

## 1. Code erzeugen (am PC)

1. Charlemos in Chrome öffnen, Zahnrad, „Automatischer Abgleich“ → **Neuen Code erzeugen**.
2. Den **Abgleich-Code** im Passwortmanager speichern. Er kommt später auf Handy und Pad.
3. Den **Zugangswert** (64 Zeichen) in eine Textdatei `zugang.txt` kopieren, sonst steht dort nichts.
   Am PC nicht auf „Verbinden“ tippen, der PC wird nicht gebraucht.

## 2. Synology vorbereiten

1. **Node.js v22** im Paketzentrum: Ist es schon da (manche Synology-Pakete bringen es mit)? Das notieren, es ist für den
   Rückweg wichtig. Sonst installieren. Nötig ist mindestens 22.23.4-1011
   ([Synology-SA-26:15](https://www.synology.com/en-us/security/advisory/Synology_SA_26_15)). Gibt es dort schon ein
   Paket mit 22.24.0 oder neuer, das nehmen.
2. **Benutzer** `charlemos` anlegen: Gruppe nur `users`, keine Administratorrechte, zufälliges Kennwort, alle Anwendungen
   auf „Verweigern“, auf alle anderen freigegebenen Ordner „Kein Zugriff“.
3. **Freigegebenen Ordner** `charlemos` anlegen, Papierkorb aus. Lesen/Schreiben nur für `charlemos` und den Verwalter.
   `server.mjs`, `start.sh` und `zugang.txt` hineinlegen. Vorher am PC die Prüfsummen mit
   `certutil -hashfile server.mjs SHA256` (ebenso `start.sh`) mit denen im Vorschlag vergleichen.
   Der Ordner wird mit Hyper Backup gesichert. Ist dort das ganze Volume gewählt, ist er von selbst dabei. Sonst
   anhaken. Am nächsten Morgen nachsehen, ob er in der neuesten Sicherung steht.
4. **Aufgabe:** Systemsteuerung → Aufgabenplaner → Erstellen → Ausgelöste Aufgabe → Benutzerdefiniertes Skript.
   Name `Charlemos`, Ereignis **Hochfahren**, Benutzer **charlemos** (nicht `root`), Befehl
   `sh /volume1/charlemos/start.sh` (bei einem anderen Volume die Zahl anpassen). Einmal **Ausführen**.
   Lässt sich als Benutzer nur `root` oder ein Verwalter wählen: hier aufhören, der Vorschlag geht zurück an Richard.
5. **Firewall**, nur wenn sie schon eingeschaltet ist: zwei Regeln, beide nur für TCP-Port 8377: oben „Zulassen“ aus
   192.168.178.0/255.255.255.0, direkt darunter „Verweigern“ für Port 8377 von allen Adressen, nicht für alle Ports.
   Beide unter „Alle Schnittstellen“ anlegen, denn die gelten vor den Regeln der einzelnen Anschlüsse. Schon
   vorhandene Regeln und die Auswahl „Wenn keine Regel zutrifft“ unverändert lassen.
   Ist die Firewall aus, sie hierfür nicht nebenbei einschalten, denn das wirkt auf alle Dienste der Synology. Das
   Programm lehnt fremde Netze auch selbst ab.
6. In der FRITZ!Box bei der Synology „Diesem Netzwerkgerät immer die gleiche IPv4-Adresse zuweisen“ einschalten.
7. **Probe** am PC: `http://<IP der Synology>:8377` öffnen. Es erscheint `{"dienst":"charlemos-abgleich","bereit":true}`.
   Wenn nicht, nennt `protokoll.txt` im Ordner den Grund. Danach die Synology einmal neu starten und die Probe
   wiederholen: Erst dann ist belegt, dass die Aufgabe beim Hochfahren unter `charlemos` startet.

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
3. Freigegebenen Ordner `charlemos` löschen. Damit sind alle Daten und Tagesstände auf der Synology weg. In älteren Sicherungen von
   Hyper Backup bleiben sie verschlüsselt, bis diese herausfallen.
4. Benutzer `charlemos` und die beiden Firewall-Regeln löschen.
5. Node.js v22 nur deinstallieren, wenn es vorher nicht da war und das Paketzentrum keine Abhängigkeit meldet.
6. In der FRITZ!Box die feste Adresse zurücknehmen, wenn sie sonst niemand braucht.
7. In Chrome auf Handy und Pad: Website-Einstellungen von `richard241060.github.io` → „Lokales Netzwerk“ zurücksetzen.
   Die Sicherung, die die App vor dem ersten Abgleich in die Downloads gelegt hat, ist nicht verschlüsselt.

## Gut zu wissen

- Der Ordner `daten` enthält den verschlüsselten Lernstand, `daten/sicherung` die letzten 30 Tagesstände (je Tag,
  an dem geübt wurde, einer).
- Tagesstand zurückholen: Die Aufgabe im Aufgabenplaner deaktivieren und die Synology neu starten. Solange das Programm
  läuft, schreibt es seinen Stand aus dem Arbeitsspeicher wieder hin. Dann `daten/stand.json` umbenennen, den
  Tagesstand als `daten/stand.json` ablegen, die Aufgabe aktivieren und einmal ausführen. Fortschritte, die noch auf
  den Geräten sind, kommen beim nächsten Abgleich wieder dazu. Darum hilft ein Tagesstand nur, wenn der Stand auf der
  Synology verloren oder beschädigt ist, nicht gegen einen Fehler, der schon auf den Geräten liegt.
- Ist die Synology defekt: den Ordner `charlemos` aus Hyper Backup zurückholen. Lesen lässt sich der Lernstand nur mit
  dem Abgleich-Code, darum gehört er in den Passwortmanager.
- Neuer Abgleich-Code (etwa weil der alte verloren ist): Mit ihm lässt sich der alte Stand nicht lesen, die App meldet
  dann „lehnt den Abgleich-Code ab“. Darum wie beim Zurückholen die Aufgabe deaktivieren und neu starten, den Ordner
  `daten` umbenennen, den neuen Zugangswert in `zugang.txt` eintragen, die Aufgabe aktivieren und ausführen. Danach auf
  beiden Geräten „Abgleich beenden“ und mit dem neuen Code verbinden.
- Nach einem Update von Node.js die Synology neu starten. Bis dahin läuft das Programm mit der alten Fassung weiter.
- Ist `daten/stand.json` unlesbar, startet das Programm nicht und nennt den Grund in `protokoll.txt`.
- Etwa einmal im Monat in File Station nachsehen, ob `daten/stand.json` ein frisches Änderungsdatum hat. Von selbst
  meldet niemand, wenn der Abgleich länger nicht lief; die App zeigt es nur unter Einstellungen („Zuletzt abgeglichen“).
- Der Zugriff auf eine http-Adresse im Heimnetz funktioniert in Chrome ab Version 142, nicht in Safari.
- `zugang.txt` und der Abgleich-Code gehören nicht ins Repository.
- Tests: `node abgleich/test.mjs`
