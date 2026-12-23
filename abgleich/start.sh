#!/bin/sh
# Startet den Charlemos-Speicher auf der Synology und startet ihn nach einem Absturz neu.
# Aufruf in der Aufgabenplanung (Ausgelöste Aufgabe, Ereignis „Hochfahren“): sh /volume1/charlemos/start.sh
cd "$(dirname "$0")" || exit 1
NODE=""
for v in 24 22 20; do
  p="/var/packages/Node.js_v$v/target/usr/local/bin/node"
  if [ -x "$p" ]; then NODE="$p"; break; fi
done
[ -n "$NODE" ] || NODE="$(command -v node)"
if [ -z "$NODE" ]; then echo "Node.js fehlt. Bitte im Paketzentrum installieren." | tee protokoll.txt; exit 1; fi
: > protokoll.txt
while true; do
  "$NODE" server.mjs >> protokoll.txt 2>&1
  [ $? -eq 3 ] && exit 3   # läuft schon oder falsch eingerichtet: nicht wiederholen
  sleep 10
done
