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
moil build generator/Book.moi -o build/book.mlbc
cp reader.mjs reader.css entry.js dist/
moil build projects/Count.moi --wasm -o dist/count.wasm
moil build examples/C77.moi --wasm -o dist/sum.wasm
moil build examples/C78.moi --wasm -o dist/position.wasm
moil build examples/C80.moi --wasm -o dist/progress.wasm
node tests/fundamentals.mjs
node tests/model.mjs
node generator/prepare.mjs
node tests/book.mjs
cp build/packages.txt dist/
