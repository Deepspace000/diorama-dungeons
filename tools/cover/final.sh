#!/bin/sh
O="$1"
sh tools/cover/all.sh "$O" A B C D
sh tools/cover/shot.sh W 1536 864 "$O/W.png" "exposure=1.1"
touch "$O/final.done"
