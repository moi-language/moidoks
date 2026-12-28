#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export MOIL_REGISTRY=${MOIL_REGISTRY:-https://moi-registry.tight-dawn-df50.workers.dev/v1}
mkdir -p build dist
# Fail the build on an unavailable registry. Empty successful output is valid.
mpkg search >build/packages.txt
moil build Catalog.moi --wasm -o dist/catalog.wasm
moil run Site.moi
cp site.css search.mjs browser.mjs mark.svg dist/
moil build generator/Book.moi -o build/book.mlbc
cp guide.css reader.mjs reader.css entry.js dist/
moil build examples/C77.moi --wasm -o dist/sum.wasm
moil build examples/C78.moi --wasm -o dist/position.wasm
moil build examples/C80.moi --wasm -o dist/progress.wasm
node tests/model.mjs
revision=$(cat guide.revision)
[[ "$revision" =~ ^[0-9a-f]{40}$ ]]
if [[ -z "${MOI_GUIDE_ROOT:-}" ]]; then
  export MOI_GUIDE_ROOT="build/guide-$revision/docs/book"
  mkdir -p "build/guide-$revision"
  curl -fsSL --retry 3 "https://codeload.github.com/moi-language/moil/tar.gz/$revision" |
    tar -xz -C "build/guide-$revision" --strip-components=1 "moil-$revision/docs/book"
fi
npm ci --prefix generator --ignore-scripts --no-audit --no-fund
node generator/guide.mjs
node generator/prepare.mjs
node test.mjs
node tests/book.mjs
cp build/packages.txt dist/
