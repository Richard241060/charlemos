#!/bin/sh
# Startet den Charlemos-Speicher auf der Synology und startet ihn nach einem Absturz neu.
# Aufruf in der Aufgabenplanung (Ausgelöste Aufgabe, Ereignis „Hochfahren“): sh /volume1/charlemos/start.sh
cd "$(dirname "$0")" || exit 1
# Nur das Paket aus dem Synology-Paketzentrum. Es wird nichts aus dem Netz nachgeladen.
NODE=/var/packages/Node.js_v22/target/usr/local/bin/node
if [ ! -x "$NODE" ]; then echo "Node.js v22 fehlt oder ist für diesen Benutzer nicht ausführbar: $NODE" > protokoll.txt; exit 1; fi
: > protokoll.txt
while true; do
  nice -n 19 "$NODE" --max-old-space-size=64 server.mjs >> protokoll.txt 2>&1
  [ $? -eq 3 ] && exit 3   # läuft schon oder falsch eingerichtet: nicht wiederholen
  sleep 10
done
