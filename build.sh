#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export MOIL_REGISTRY=${MOIL_REGISTRY:-https://moi-registry.tight-dawn-df50.workers.dev/v1}
mkdir -p build dist/{instalacao,sintaxe,recursos,praticas,roadmap,pacotes}
# Fail the build on an unavailable registry. Empty successful output is valid.
mpkg search >build/packages.txt
moil build Catalog.moi --wasm -o dist/catalog.wasm
moil run Site.moi
cp site.css search.mjs browser.mjs mark.svg dist/
node test.mjs
cp build/packages.txt dist/
