# AGENTS.md

Japanese: [AGENTS.md](AGENTS.md)

These are the rules that every AI agent and human working in this repository, "Afternoon FPGA", must follow. They apply to Devin, Codex, Claude Code and similar tools.

## 1. main branch

- `main` is protected by a GitHub ruleset. Do not push directly; work on a `<agent>/<short>` branch and create a Pull Request.
- Agents do not merge Pull Requests. They do not change rulesets or repository settings either.
- Before working, check `git branch --show-current` and do not work on `main`.
- If you accidentally commit to `main`, neither push nor reset; move the work to a new branch and report it.
- After a preceding Pull Request is merged, create a new branch from `origin/main`.

## 2. Language and formatting

- Documentation, Issue and Pull Request titles and bodies, commit messages and logs are written in Japanese or English. Web screen wording is Japanese and English. English versions (-EN) exist for AGENTS, README, RESEARCH and SECURITY; the Japanese original is authoritative.
- Code, identifiers, file names and commands stay in English.
- After writing Japanese prose, polish its readability with the proofreading skill "yomiyasu" (see below).
- Characters in tracked text files stay within JIS X 0213:2004. The `agent-docs` CI workflow checks this.
- Characters outside the range may remain only in upstream-derived files and quotations of original text. Quote without rewriting the original, enclose the quote in a code span, code block or quote line (`>`), and write the reason on one line in `.github/jisx0213-allowlist.tsv`. Follow the "jisx0213-text" skill for the procedure.

## 3. Scope

- Only the web version is built. No CLI or native binaries are built.
- The delivery target is Cloudflare Pages. When every build check after a push to main succeeds, CI creates an approval Pull Request that reflects the verified artifacts onto the pages branch. A human checks the real Tang Nano at the preview URL and merges that Pull Request to approve production publication. Agents only prepare publication and create the Pull Request; they do not merge the Pull Request or change Cloudflare settings. Follow the [Pages delivery procedure](docs/research/pages-delivery.md) for setup and initialization.
- GitHub Pages is not used because it cannot set response headers (COOP/COEP).
- Delivery headers are written in `web/_headers` and kept identical to `public_html/serve.py`. Each file stays under 25 MiB (checked by the build).
- In main, `public_html/` tracks only the guidance `index.html`; other generated artifacts are ignored. `scripts/build-web.sh` replaces the guidance with the actual app. Do not commit the generated `public_html/`; to restore the guidance locally, use `git checkout -- public_html`. That operation also reverts uncommitted changes to the guidance, so save necessary changes first. Lint checks the guidance in the commit and rejects mixing in the app.
- Distribution also happens through CI artifacts and Release zips.
- Targets are Sipeed Tang Nano 1K, 4K, 9K and 20K. The selection reason is that the FPGA configuration can be written to internal SRAM. When adding a board, confirm upstream support, IDCODE and flash configuration from official documentation and sources before planning.
- HDL targets VHDL and Verilog from the start. SystemVerilog and Verilator are a future stage.
- openFPGALoader, Yosys + ABC, GHDL, nextpnr-himbaechel, Apicula, NVC, Icarus Verilog and formal verification solvers are used by building upstream sources to WASM. Features are not ported by hand. If an upstream patch is unavoidable, place it in `patches/` and record the reason in RESEARCH.md.
- In T0 the flashing part was ported from the old flashing app. The flashing part uses JSPI, pthread, `-fwasm-exceptions` and COOP/COEP. For synthesis and place-and-route tools, do not use JSPI or pthread unless an experiment shows the need.
- All automated checks are fail closed. If a required tool or file is missing, or the output cannot be parsed, treat it as failure.
- `.cst` is generated from the project's pin assignment and is not edited by hand.
- For tool versions and dependency pins, the files checked by the pin checker are authoritative. Do not keep duplicate fixed values in source code or similar.
- The flashing part (openFPGALoader) is built with Emscripten. The synthesis and place-and-route tools (Yosys, nextpnr) and the decompressors (zstd, xz) are built with the WASI SDK, and the GHDL synthesis part with the AdaWebPack Ada compiler and the WASI SDK. Apicula runs on Pyodide (built with Emscripten). For everything we build ourselves, choose options with stability first and then execution speed. When changing them, compare with the "experiment-record" skill before deciding, and leave the adopted settings and reasons in RESEARCH.md.

## 4. Real hardware and virtual devices

- This has not been tried on real Tang Nano hardware. Anything not confirmed on hardware is written as "not tried in this repository" and not as if confirmed.
- Times measured on the virtual FT2232, GOWIN TAP and NOR flash (`tests/sim/fake-webusb.mjs`) are not treated as real-hardware values.
- When changing the virtual device, follow the "fake-usb" skill, match upstream procedures, and confirm with a negative control that failures can be detected.
- Upstream openFPGALoader may return exit code 0 even on failure. The screen also checks `FAIL` in the log. Do not loosen this judgment.

## 5. External repositories (vendor/, third_party/)

- External code such as the flashing part is managed as shallow submodules in `vendor/`, and files are not edited directly. Keep `shallow = true` in `.gitmodules`.
- External HDL libraries and CPU cores are referenced from `third_party/` as shallow submodules with fixed pins. Sources are not copied into this repository. Record the license of each adopted library and core.
- When adding or updating dependencies, follow the "vendor-update" skill.
- Issues, Pull Requests, pushes and comments upstream are made only after human approval.

## 6. Dependency management

`.github/dependabot.yml` targets weekly updates for the branch-tracking submodule (yomiyasu), GitHub Actions, npm and pip. `libftdi` cannot be reached by Dependabot at its source `developer.intra2net.com`. Therefore the "fixed version update check" workflow checks the branch tip of `vendor/libftdi` and reports differences in an Issue. The same workflow also covers the tag-pinned submodules (openFPGALoader, libusb, zlib, emsdk, Yosys, nextpnr, zstd, xz-embedded, GHDL, Icarus Verilog), the WASI SDK, the Boost and Eigen archives, Apycula, Node.js, actionlint and the runner. AdaWebPack release archives and the GCC libgnat commit are covered by the same workflow too. The Ubuntu packages used to build GHDL (gprbuild and others, plus libxml2) have fixed versions and SHA-256 values and are only verified.

NumPy, msgspec and micropip bundled into Pyodide follow the versions and SHA-256 values in `pyodide-lock.json`, included in the npm `pyodide` package. If Dependabot updates `pyodide`, these three update together. Apicula in `tests/fixtures/requirements.txt` is excluded from Dependabot because `yowasp-nextpnr-himbaechel-gowin` fixes its version.

`requirements-nextpnr.txt` is a Dependabot pip target. When adding a dependency, add it to the monitored targets in the same change.

Every update, including Dependabot PRs, goes through the change-history review and regression tests of the "vendor-update" skill. Humans do the merging.

## 7. Agent skills

- Repository-specific skills live in `.agents/skills/<name>/`. Skills inside vendor are not copied; they are symlinked from `.agents/skills/<name>`.
- Because Claude Code only reads `.claude/skills/`, always create the link `.claude/skills/<name>` → `../../.agents/skills/<name>` as well. When a skill is added, renamed or deleted, fix the links in the same Pull Request. The `agent-docs` CI workflow checks that the links resolve. When cloning on Windows, enable symbolic links (`git config core.symlinks true` plus developer mode or administrator rights).
- Personal settings are not committed (`CLAUDE.local.md`, `.claude/settings.local.json` and `AGENTS.override.md` are gitignored).

| Skill | When to use |
|---|---|
| `yomiyasu` | Proofreading Japanese documents (link to `vendor/yomiyasu`) |
| `jisx0213-text` | Replacing out-of-range characters, exceptions for quotations and upstream files |
| `vendor-update` | Reviewing dependency change history, adoption, licenses and regression tests |
| `experiment-record` | Planning, executing and recording reproducible experiments, measurements and comparisons |
| `fake-usb` | Extending the virtual FT2232, GOWIN TAP and NOR flash, and negative controls |
| `document-structure` | Splitting documents by meaning, keeping indexes, old links and evidence, checking size and exceptions |
| `ai-assist` | Purpose-specific AI instructions, the OpenRouter connection, pre-send checks, applying and reverting change proposals |

## 8. yomiyasu (Japanese proofreading skill)

This is a skill in `vendor/yomiyasu` that makes AI-generated Japanese easier to read. It fixes unnatural metaphors, ambiguous subject-predicate relations and unnecessary decoration while preserving meaning and conditions.

- How to invoke: `/yomiyasu`, `$yomiyasu:yomiyasu` (Codex family), `yomiyasu:yomiyasu` (Claude Code). You can also invoke it by writing 「yomiyasu で」 in the request.
- Because this repository uses symlinks into vendor, the Codex name is `yomiyasu:yomiyasu` even in 3.1.0. It differs from installation methods that copy only the skill.
- The checking tools run on the Python standard library alone and do not communicate externally.
  - `python3 .agents/skills/yomiyasu/scripts/yomiyasu_lint.py <file>`: suggests expressions common in AI writing.
  - `python3 .agents/skills/yomiyasu/scripts/yomiyasu_check.py run --source <original> --final <final draft>`: compares before and after proofreading and verifies that numbers, negations and subject-predicate relations did not change. Records remain in `.yomiyasu/` at the git top level (gitignored).
- Since 3.0.0, the check target is limited to files inside the working folder, and paths containing dot-prefixed parts are rejected. Documents in hidden folders are passed via standard input. Invoking the check scripts themselves from `.agents/skills/` still works.
- Running `verify` on a check record from before an update yields `tool_changed`. Run `run` again after the update. See the [research record](docs/research/yomiyasu.md) for change history and update monitoring.
- The automatic hook `yomiyasu_hook.py` is enabled only in each developer's personal settings and is not committed to the repository.
- The skill applies to Japanese documents. The English twins (`-EN.md`) are not subject to it.

## 9. How to proceed

- For non-trivial work, investigate and make a deep plan before starting. Do not commit plans to the repository; share them in chat.
- Put research results in `RESEARCH.md`, and large topics in `docs/research/<topic>.md` linked from chapter 7 of `RESEARCH.md`. Leave experiments, measurements and comparisons in `docs/experiments/` following the "experiment-record" skill. Do not write results only in the Pull Request body.
- Split documents by meaning: purpose, reader, topic, procedure, evidence. Keep indexes and old links, conditions, failure records, licenses and originals. Do not cut by line count or subdivide only to avoid a limit. Follow the "document-structure" skill for the procedure.
- For tracked Markdown in UTF-8, consider splitting above 20,000 bytes; above 40,000 bytes, splitting or a reasoned exception is mandatory. Exceptions, limited to upstream originals, legal documents, generated evidence and records that must stay integral, are recorded with exact path, kind, limit and reason in `.github/document-size-allowlist.tsv`, and removed when no longer needed.
- Do not use VM or personal-environment paths as document evidence. Show files in the repository, upstream files and line numbers, CI artifacts or public URLs.
- If the screen changed, take screenshots of the 4 boards, check them by eye, and write the confirmed scope in the Pull Request body.
- Keep changes small and grouped by topic.
- Verify in the same state as the commit being pushed. Success with local-only changes is not verification of the pushed commit.

## 10. Verification commands

```sh
git submodule update --init --depth 1    # fetch submodules
git -C vendor/emsdk fetch --depth=1 --tags origin  # fetch the emsdk tags needed by build-wasm.sh; same as CI build.yml
git submodule update --init --depth 1 -- vendor/yosys
git -C vendor/yosys submodule update --init --depth 1 -- abc libs/cxxopts libs/fmt libs/tomlplusplus libs/boost_regex libs/symfpu
git submodule update --init --depth 1 -- vendor/nextpnr
npm ci                                   # fetch Pyodide, Playwright, esbuild and others
npx playwright install --with-deps chromium
scripts/build-wasm.sh                    # build openFPGALoader to WASM (build/jspi-pthread/)
scripts/build-synth-wasm.sh              # build Yosys with the WASI SDK
scripts/build-synth-wasm.sh --native     # build the native reference Yosys
node --test tests/synth/*.test.mjs       # compare WASM and native synthesis results
scripts/build-pnr-wasm.sh                # build nextpnr and the Gowin chipdb with the WASI SDK
scripts/build-pnr-wasm.sh --native       # build the native reference nextpnr
scripts/build-decoders.sh                # build the zstd and xz decoders with the WASI SDK
sh scripts/prepare-compressed-assets.sh public_html # create compression benchmark assets in public_html/bench/
node scripts/bench-decompress.mjs --base-url http://127.0.0.1:8000 --repeats 5 --out build/S4B.csv # measure decompression time of compressed assets in Chromium
node --test tests/synth/nextpnr.test.mjs # verify nextpnr WASI/native results and negative controls
node --test tests/synth/wasi-p1.test.mjs # verify the WASI Preview 1 shim and nextpnr/Yosys agreement
scripts/build-pack-assets.sh             # verify Pyodide, Apicula, NumPy and msgspec and place them in build/pack/
node --test tests/synth/gowin-pack.test.mjs # compare Pyodide and native .fs output
scripts/build-web.sh                     # assemble the screen, WASM and Pyodide assets into public_html/
tests/fixtures/build-fs.sh               # build .fs files for the 4 boards (build/fixtures/)
node --test tests/web/*.test.mjs         # unit tests for the screen components
WASM_BUILD_ROOT=build node --test --test-concurrency=1 tests/sim/*.test.mjs  # detection and flashing on virtual USB
npx playwright test                      # screen E2E (default 8000; use PLAYWRIGHT_PORT=8123 if busy)
scripts/package-release.sh v0.1.0        # verify the distribution and license texts
python3 public_html/serve.py --port 8000        # serve locally with COOP/COEP
shellcheck scripts/*.sh tests/fixtures/*.sh tests/check-*/run.sh
python3 .github/scripts/check-jisx0213.py
python3 .github/scripts/check-links.py
actionlint .github/workflows/*.yml
python3 .github/scripts/check-pins.py consistency
sh tests/check-pins/run.sh
sh tests/check-jisx0213/run.sh
sh tests/check-links/run.sh
python3 .github/scripts/check-document-size.py
sh tests/check-document-size/run.sh
python3 -m venv "$HOME/.cache/gogo-fpga-zizmor"
"$HOME/.cache/gogo-fpga-zizmor/bin/pip" install --require-hashes -r .github/zizmor-requirements.txt
"$HOME/.cache/gogo-fpga-zizmor/bin/zizmor" --offline --format=github .github/workflows/
python3 .agents/skills/yomiyasu/scripts/yomiyasu_lint.py <file>
git diff --check
```

Building requires Autotools (autoconf, automake, libtool). `scripts/build-wasm.sh` stops when it finds unusable Autotools.
