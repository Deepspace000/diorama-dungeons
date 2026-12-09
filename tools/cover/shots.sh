#!/bin/sh
# raw game pictures for the cover: dungeons 2 and 7 and 15 (usage: sh tools/cover/shots.sh <outdir>)
O="$1"
for d in 2 7 15; do
  npx electron . "--shot=$O/dun$d.png" --solo "--query=dungeon=$d&mute=1&zoom=1&name=Tester&nosave" --js=tools/cover/hidehud.js --shot-delay=25000
done
