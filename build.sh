#!/bin/sh
# Baut Skripte und das installierbare Joomla-Paket nach releases/
set -e
cd "$(dirname "$0")"
(cd build && npm ci --silent && npm run -s build)
V=$(sed -n 's:.*<version>\(.*\)</version>.*:\1:p' src/mod_rf_panorama360.xml)
Z="$PWD/releases/mod_rf_panorama360_$V.zip"
mkdir -p releases
rm -f "$Z"
(cd src && zip -qr -X "$Z" .)
echo "$Z"
