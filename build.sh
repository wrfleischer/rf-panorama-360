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
S=$(sha256sum "$Z" | cut -d' ' -f1)
sed -i "s:<version>.*</version>:<version>$V</version>:; s:mod_rf_panorama360_[0-9.]*\.zip:mod_rf_panorama360_$V.zip:; s:<sha256>.*</sha256>:<sha256>$S</sha256>:" updates.xml
echo "$Z"
