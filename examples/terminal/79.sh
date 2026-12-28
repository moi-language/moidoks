gh run view 52095519071 -R moi-language/moidoks --json headSha,conclusion,jobs --jq '[.headSha,.conclusion,.jobs[].name]'

work=$(mktemp -d)
cd "$work"
curl -fsSL https://codeload.github.com/moi-language/moidoks/tar.gz/50c1f14b2c112967f5ae9262fc2aac4a80848b22 -o docs.tar.gz
tar xzf docs.tar.gz --strip-components=1
cat .github/workflows/contributions.yml

mkdir -p dist build
echo 'calc 1.0.0' >build/packages.txt
moil build Catalog.moi --wasm -o dist/catalog.wasm
node test.mjs
