#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

rm -rf www
mkdir -p www

cp index.html site.js acessibilidade.css www/
cp -R assets system producoes calculadora www/

test -s www/index.html
test -s www/system/index.html
test -s www/producoes/index.html
test -s www/calculadora/index.html
printf 'GENIALIDADE web bundle prepared in %s/www\n' "$ROOT"
