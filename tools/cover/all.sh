#!/bin/sh
# usage: sh tools/cover/all.sh <outdir> [variants]   renders the covers and a contact sheet
O="$1"; shift; V="${@:-A B C D}"
for v in $V; do sh tools/cover/shot.sh $v 1260 1000 "$O/$v.png" "exposure=${EXPO:-1.1}"; done
python tools/cover/sheet.py "$O" $V
