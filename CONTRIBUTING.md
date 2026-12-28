# Contributing to Moi · moidoks

Follow the [community code of conduct](https://github.com/moi-language/.github/blob/main/CODE_OF_CONDUCT.md).
Keep existing copyright and license notices. Submit contributions under the terms in [LICENSE](LICENSE).

Sign every commit with a [verified key](https://docs.github.com/en/authentication/managing-commit-signature-verification/signing-commits). Use `git commit -S` and verify the signature on GitHub before requesting review. A squash merge can still be blocked by unsigned commits.

Open an issue before implementation. Fork the repository, branch from the latest default branch and link your pull request to the issue. Include a regression test for behavioral changes. Run the following commands from the repository root with the tools specified in the [PR workflow](.github/workflows/contributions.yml).

```sh
mkdir -p dist build
echo 'calc 1.0.0' >build/packages.txt
moil build Catalog.moi --wasm -o dist/catalog.wasm
node test.mjs
```

A maintainer reviews the diff, including workflow edits, dependency sources, checksums and generated files. Check the latest revision and resolve discussions before squash merging through GitHub with a verified signature. Never run untrusted contributions with release credentials. Review bot suggestions independently. Never grant bots merge authority.

Report suspected vulnerabilities privately via [Security Advisories](https://github.com/moi-language/moidoks/security/advisories/new). Include the affected revision, impact and minimal reproduction without live credentials. Follow the [security policy](https://github.com/moi-language/.github/blob/main/SECURITY.md).

## Verify behavior before writing

Follow the [editorial rules](AGENTS.md) before drafting an example. Start with a prediction that a wrong implementation would fail. For example, a print job should list both destinations in order. A missing document must produce a usage message and exit with the code from PrintUsageError. Run both from the repository root with the documented SDK.

```sh
node tests/example.mjs examples/C01.moi 0 $'print: menu.pdf, destinations: 2\n-> bar\n-> kitchen' menu.pdf bar kitchen
node tests/example.mjs examples/C01.moi 64 "error: missing document. Usage: C01 document [destinations...]"
```

The arguments are the source, expected exit code, expected standard output and optional program arguments. The helper checks and executes the file in its own directory. It ignores one final newline. Supply literal newlines for multiline output. Never run untrusted examples. This local check cannot determine whether a program actually performs the advertised operation.

Inspect the real side effect before describing it. For example, in a fresh Bash session run the local registry exercise, inspect the selected version and verify offline consumption after withdrawal.

```sh
bash examples/terminal/packages.sh
```

Expect the lock to select 1.10.0, the final search to list only 1.2.0 and 2.0.0, and both offline runs to print `parcel: 750 g` and exit with zero. The script downloads the pinned mpkg source and writes only to a temporary project and registry. Use an absolute MOIL_LIBRARY_ROOT. Never substitute the public registry for this exercise.
