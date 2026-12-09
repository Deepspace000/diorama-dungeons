#!/bin/sh
# usage: sh tools/cover/shot.sh <variant> <width> <height> <out.png> [extra query]
npx electron . "--shot=$4" --page=tools/cover/scene.html --width=$2 --height=$3 "--query=v=$1&$5" --shot-delay=9000 2>&1 | grep -i "error\|fail\|uncaught" | head -8
