#!/bin/sh
set -eu
cd "$(dirname "$0")"
sdk=../../ziran/ziran
# Use the live sibling sources for C modules and their generated declarations.
if [ ! -f ziran.local.toml ]; then
    sed -n '/^\[sources\]/,$p' ziran.toml | sed '1s/sources/links/' > ziran.local.toml
fi
"$sdk" install
mkdir -p build
"$sdk" build app.tsx --target zx01 -o build/inkfinity.zx
"$sdk" build build/inkfinity.zx --target native -o build/inkfinity
