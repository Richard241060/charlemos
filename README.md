# Charlemos

> Achtung: An Charlemos wird nur im Claude-Projekt „Charlemos / Richard“ gebaut. Alle Arbeiten aus diesem Projekt sind erlaubt. Gehörst du nicht dazu, dann ändere hier nichts. Sag dem Besitzer, dass er Ideen und Fehler in dieses Projekt geben soll.

Kleine Web-App zum Spanischüben mit Claude: sprechen, hören, schreiben.

- Spracheingabe über das Mikrofon (Spracherkennung des Browsers, Spanisch oder Deutsch)
- Antworten von Claude auf Spanisch, mit deutscher Übersetzung und Korrektur
- Vorlesen mit spanischer Stimme des Geräts, einstellbares Tempo
- Gesprächsmodus: nach jeder Antwort hört die App wieder zu
- Lehrerin im Gespräch: plaudern, Kennenlernen (Profil), Lektionen aus einem Kurspaket,
  Erklären aus sieben Blickwinkeln, Vokabeln abfragen, Lückentexte – der Lernende bestimmt,
  Claude macht Vorschläge
- Wiederholungsplanung nach FSRS-4.5 (Übertragung von Poe V11 `fsrs.py`)
- Antworten zweigeteilt: Deutsch (Erklärung, nur angezeigt) und Spanisch (wird vorgelesen);
  „Deutsch auch vorlesen“ lässt sich zuschalten. Sprachanteil richtet sich nach dem Niveau
- Vokabeln gemischt aus allen Lektionen oder aus gewählten Lektionen – im Gespräch umstellbar
- Erklärt jede Sprachfrage vollständig, auch A2-Stoff, der im A1-Buch vorkommt; das Niveau begrenzt
  nur das eigene Spanisch von Charlemos
- Lateinamerikanisch wie in Bogotá (ustedes, indefinido für Heutiges, kolumbianischer Wortschatz);
  Formen aus Spanien gelten nicht als Fehler. Mikrofon es-CO → es-US → es-ES, Stimmen lateinamerikanisch zuerst
- Reiter „Gelernt“: alle Erklärungen nach Themen mit Suche, Beispielen zum Anhören und kleiner
  Lückenübung; Stolpersteine (Fehler nach Art, mit „Gezielt üben“); eigene Wörter; gespeicherte Gespräche
  zum Weitermachen. Sieben Erklärungen aus früheren Claude-Chats sind mitgeliefert
- Rollenspiele in Kolumbien (11 Szenen oder eine eigene) mit drei Zielen, die abgehakt werden
- Wörter aus dem Gespräch mit „＋“ in die Vokabelwiederholung übernehmen
- „Lernstand sichern / laden“: alles außer API-Schlüssel und Gerätestimmen als Datei; Laden führt mit dem vorhandenen Stand zusammen
- Automatischer Abgleich zwischen Handy und Pad über einen eigenen kleinen Speicher, Ende-zu-Ende verschlüsselt,
  z. B. auf einer Synology im Heimnetz (`abgleich/`, Einrichtung in `abgleich/ANLEITUNG.md`)
- Festes Antwortformat über die API (Structured Outputs); abgebrochene Antworten zeigen eine Meldung statt Programmtext
- Ein neu geladenes Kurspaket ersetzt die Buchvokabeln, selbst gemerkte Wörter bleiben
- Die gleichbleibenden Teile der Anweisung werden bei Anthropic zwischengespeichert (Prompt-Caching)

## Nutzung

1. Seite im Handybrowser öffnen (Chrome auf Android, Safari auf dem iPhone).
2. Über das Zahnrad den Anthropic-API-Schlüssel eintragen. Er wird nur im Browser
   dieses Geräts gespeichert (localStorage) und steht nirgends im Code.
3. Über „Zum Startbildschirm hinzufügen" als App ablegen.
4. Optional: Kurspaket (.json) oder Vokabelliste (.txt/.csv) über „Datei laden“ einlesen.
   Kursmaterial ist Verlagsmaterial und gehört nicht in dieses Repository.

Die App ruft die Claude-API direkt aus dem Browser auf
(`anthropic-dangerous-direct-browser-access`). Abgerechnet wird über die
Console-Organisation, zu der der Schlüssel gehört.

Gehostet über GitHub Pages, keine Build-Schritte: `index.html`,
`manifest.webmanifest` und die Icons.

Gespeichert wird im Browser des Geräts und nur mit eingerichtetem Abgleich zusätzlich im eigenen Speicher (localStorage, Schlüssel `charlemos.*`): Einstellungen,
API-Schlüssel, Lernerprofil (auch Name und Vorkenntnisse, nie im Code), aktuelle Lektion, Vokabeln mit FSRS-Stand, Kurspaket, Erklärungen
(`erklaerungen`), Fehler (`fehler`), Gespräche (`gespraeche`, `g.<id>`, höchstens 25), Änderungszeiten für den Abgleich (`meta`),
Adresse und Code des Abgleichs (`abgleich`).

Diese App ist das einzige Charlemos. Das frühere claude.ai-Artefakt „Charlemos“ ist stillgelegt;
seine Neuerungen (Lehrer-Erklärungen, Gelernt, Rollenspiele, Stolpersteine, kolumbianische Ausrichtung)
sind am 22.12.2026 hierher übertragen worden.
